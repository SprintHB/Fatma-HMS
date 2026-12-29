"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEmergencySound } from "./useEmergencySound";
import { AlertContacts, AlertHistory } from "./EmergencyAlerts";
import { Bell, Phone, Siren } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { emergencyDummy, emergencyStatuses, type EmergencyStatus } from "@/lib/emergency";
import PatientHistory from "./PatientHistory";
import type { PatientRequestHistory } from "@/types/adminSchema";

type Summary = {
  fresh: number;
  ack: number;
  progress: number;
  resolved: number;
  latest: string | null;
  oldest: string | null;
  version: number;
  minutes: number | null;
};
type Row = {
  id: string;
  patient_id: string | null;
  phone_normalized: string | null;
  is_possible_duplicate: boolean;
  duplicate_of_id: string | null;
  repeat_count: number;
  reference_number: string;
  patient_name: string;
  age: number;
  mobile_number: string;
  problem_description: string;
  status: EmergencyStatus;
  assigned_to: string | null;
  created_at: string;
};
type Staff = { id: string; full_name: string };
type Page = { items: Row[]; total: number; staff: Staff[]; settings: Record<string, string> | null };
type Detail = {
  record: Row & { revision: number; acknowledged_at: string | null; acknowledged_by: string | null };
  logs: {
    id: string;
    action: string;
    created_at: string;
    performed_by: string | null;
    assigned_to: string | null;
    remarks: string;
  }[];
};
type Props = {
  active: boolean;
  permissions: string[];
  user: string;
  onCount: (count: number) => void;
  showDesk: () => void;
};
const control = "min-h-11 min-w-0 max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";
const primary = "min-h-11 rounded-xl bg-teal-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const colors: Record<EmergencyStatus, string> = {
  new: "bg-red-100 text-red-900",
  acknowledged: "bg-orange-100 text-orange-900",
  contact_attempted: "bg-amber-100 text-amber-900",
  contacted: "bg-blue-100 text-blue-900",
  awaiting_arrival: "bg-purple-100 text-purple-900",
  arrived: "bg-teal-100 text-teal-900",
  resolved: "bg-green-100 text-green-900",
  cancelled: "bg-slate-100 text-slate-700",
};
const next: Record<EmergencyStatus, EmergencyStatus[]> = {
  new: ["acknowledged"],
  acknowledged: ["contact_attempted", "contacted", "awaiting_arrival", "arrived"],
  contact_attempted: ["contact_attempted", "contacted", "awaiting_arrival", "arrived"],
  contacted: ["awaiting_arrival", "arrived"],
  awaiting_arrival: ["arrived"],
  arrived: [],
  resolved: [],
  cancelled: [],
};
const label = (value: string) => value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
const time = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " IST";
const elapsed = (value: string) => Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 60000));
function Status({ value }: { value: EmergencyStatus }) {
  return (
    <span className={"inline-block rounded-full px-3 py-1 text-xs font-bold " + colors[value]}>
      {label(value)}
    </span>
  );
}
async function request<T>(action: string, params: object = {}): Promise<T> {
  const res = await fetch("/api/admin/emergency", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...params, action }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw res.status;
  return res.json();
}
const denied = (error: unknown) => error === 401 || error === 403;

export default function EmergencyDesk({ active, permissions, user, onCount, showDesk }: Props) {
  const [summary, setSummary] = useState<Summary>();
  const [offline, setOffline] = useState(false);
  const [live, setLive] = useState(false);
  const [toast, notify] = useState(false);
  const [revoked, stop] = useState(false);
  const [arrival, setArrival] = useState<string | null>(null);
  const { prefs, update, unlock, ready } = useEmergencySound(user, arrival, revoked);
  const soundStatus = ready ? "Enabled" : "Browser activation required";
  const revoke = useCallback(() => {
    stop(true);
    onCount(0);
    setSummary(undefined);
  }, [onCount]);
  const refresh = useRef<() => void>(() => {});
  useEffect(() => {
    if (revoked) return;
    let disposed = false,
      loading = false,
      queued = false,
      version = -1,
      latest: string | null | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let unsubscribe = () => {};
    const sync = async () => {
      if (disposed) return;
      if (loading) {
        queued = true;
        return;
      }
      loading = true;
      try {
        const data = await request<Summary>("summary");
        if (disposed || data.version < version) return;
        version = data.version;
        if (latest !== undefined && data.latest && (!latest || data.latest > latest)) {
          notify(true);
          clearTimeout(timer);
          timer = setTimeout(() => notify(false), 6500);
        }
        if (data.latest && (!latest || data.latest > latest)) latest = data.latest;
        else if (latest === undefined) latest = null;
        if (!data.fresh) {
          notify(false);
          clearTimeout(timer);
        }
        setArrival(data.fresh ? latest : null);
        setSummary(data);
        onCount(data.fresh);
        setOffline(false);
      } catch (e) {
        if (!disposed) {
          setOffline(true);
          if (denied(e)) revoke();
        }
      } finally {
        loading = false;
        if (queued) {
          queued = false;
          void sync();
        }
      }
    };
    refresh.current = sync;
    void sync();
    const interval = setInterval(sync, 15000);
    const visible = () => { if (!document.hidden) void sync(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("focus", sync);
    window.addEventListener("online", sync);
    try {
      const db = createSupabaseBrowserClient();
      const channel = db
        .channel("emergency-desk-" + user, { config: { postgres_changes_options: { wait: true } } })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "emergency_signal" }, sync)
        .subscribe((status) => {
          if (!disposed) {
            setLive(status === "SUBSCRIBED");
            if (status === "SUBSCRIBED") void sync();
          }
        });
      const auth = db.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT" && !disposed) revoke();
      });
      unsubscribe = () => {
        auth.data.subscription.unsubscribe();
        void db.removeChannel(channel);
      };
    } catch {
      setLive(false);
    }
    return () => {
      disposed = true;
      clearInterval(interval);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("focus", sync);
      window.removeEventListener("online", sync);
      unsubscribe();
    };
  }, [onCount, revoke, revoked, user]);
  if (revoked)
    return <p role="alert">Emergency access ended. Sign in again or contact your administrator.</p>;
  const overdue = summary?.minutes && summary.oldest && elapsed(summary.oldest) >= summary.minutes;
  return (
    <>
      {toast && (
        <div
          role="alert"
          className="fixed right-3 top-20 z-50 max-w-[90vw] rounded-xl bg-red-800 px-5 py-4 text-sm text-white shadow-lg"
        >
          New emergency request received. Review Emergency Bookings.
        </div>
      )}
      {!!summary?.fresh && (
        <button
          type="button"
          onClick={showDesk}
          className="mb-4 flex w-full flex-wrap items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-left font-bold text-red-900"
        >
          <Siren aria-hidden /> {overdue ? "Reminder · " : ""}
          {summary.fresh} unacknowledged · Oldest {elapsed(summary.oldest!)} min · Review Emergency Bookings
        </button>
      )}
      {!ready && (active || !!summary?.fresh) && (
        <button type="button" className={control + " mb-3 inline-flex items-center gap-2"} onClick={() => void unlock()}>
          <Bell size={16} aria-hidden /> Allow emergency sound in this tab
        </button>
      )}
      {offline && (
        <p role="alert" className="mb-4 text-red-800">
          Emergency updates unavailable. Counts may be stale. Retrying automatically.
        </p>
      )}
      {active && (
        <div className="space-y-4 text-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold">Emergency Bookings</h1>
              <p>Monitor and manage incoming emergency assistance requests.</p>
              <p role="status" className="text-sm text-slate-600">
                {live ? "Realtime connected" : "Realtime unavailable · polling every 15 seconds"}
              </p>
            </div>
            {permissions.includes("emergency.settings") && <AlertContacts />}
          </div>
          <details className="rounded-xl border bg-white p-4">
            <summary className="cursor-pointer font-semibold">Emergency sound &middot; {soundStatus}</summary>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
              <label className="grid gap-1">Volume {prefs.volume}%
                <input type="range" min="1" max="100" value={prefs.volume}
                  onChange={e => update({ volume: Number(e.target.value) })} />
              </label>
              <label className="grid gap-1">Repeat notification
                <select className={control} value={prefs.repeat} onChange={e => update({ repeat: Number(e.target.value) })}>
                  {[15, 30, 60].map(seconds => <option key={seconds} value={seconds}>
                    Every {seconds} seconds
                  </option>)}
                </select>
              </label>
              <button type="button" className={control}
                onClick={() => void unlock(true)}>Test Emergency Sound</button>
            </div>
          </details>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {["New Requests", "Acknowledged", "In Progress", "Resolved"].map((name, i) => (
              <div
                key={name}
                className={
                  "rounded-xl border p-4 " + (i ? "bg-white" : "border-red-200 bg-red-50 text-red-900")
                }
              >
                {name}
                <strong className="block text-2xl">
                  {summary ? [summary.fresh, summary.ack, summary.progress, summary.resolved][i] : "—"}
                </strong>
              </div>
            ))}
          </div>
          <Queue
            permissions={permissions}
            version={summary?.version}
            refresh={() => refresh.current()}
            revoke={revoke}
          />
        </div>
      )}
    </>
  );
}

function Queue({
  permissions,
  version,
  refresh,
  revoke,
}: {
  permissions: string[];
  version?: number;
  refresh: () => void;
  revoke: () => void;
}) {
  const [page, setPage] = useState(0);
  const [filters, filter] = useState<Record<string, string>>({});
  const [data, load] = useState<Page>();
  const [detail, review] = useState<Detail>();
  const [busy, wait] = useState(false);
  const [error, tell] = useState("");
  const [sync, bump] = useState(0);
  const [notice, alert] = useState("");
  const [patientHistory, setPatientHistory] = useState<PatientRequestHistory>();
  const [patientHistoryLoading, setPatientHistoryLoading] = useState(false);
  const [patientHistoryError, setPatientHistoryError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const staff = (id: string | null) =>
    !id ? "Unassigned" : data?.staff.find((s) => s.id === id)?.full_name || "Former staff";
  const options = data?.staff.map((s) => (
    <option key={s.id} value={s.id}>
      {s.full_name}
    </option>
  ));
  const row = detail?.record;
  const canEdit =
    permissions.includes("emergency.manage") && row && !["cancelled", "resolved"].includes(row.status);
  useEffect(() => {
    let current = true;
    request<Page>("list", { ...filters, page })
      .then((result) => {
        if (current) {
          load(result);
          tell("");
        }
      })
      .catch((e) => {
        if (current) {
          if (denied(e)) revoke();
          else tell("List unavailable. Refresh to retry.");
        }
      });
    return () => {
      current = false;
    };
  }, [page, filters, version, sync, revoke]);
  useEffect(() => {
    if (detail && !dialog.current?.open) dialog.current?.showModal();
  }, [detail]);
  useEffect(() => {
    if (!row?.patient_id) {
      setPatientHistory(undefined);
      setPatientHistoryLoading(false);
      return;
    }
    setPatientHistory(undefined);
    setPatientHistoryLoading(true);
    setPatientHistoryError("");
    request<PatientRequestHistory>("patient-history", { id: row.id })
      .then(setPatientHistory)
      .catch(() => setPatientHistoryError("Patient history unavailable."))
      .finally(() => setPatientHistoryLoading(false));
  }, [row?.id, row?.patient_id]);
  async function run(task: () => Promise<void>) {
    if (busy) return;
    wait(true);
    alert("");
    try {
      await task();
    } catch (e) {
      if (denied(e)) revoke();
      else
        alert(
          e === 409
            ? "This request changed. Reload details before acting."
            : "Action unavailable. Check the details and retry.",
        );
    } finally {
      wait(false);
    }
  }
  async function inspect(id: string) {
    review(await request<Detail>("review", { id }));
  }
  function change(operation: string, form: HTMLFormElement) {
    if (!row) return;
    const fields = Object.fromEntries(new FormData(form));
    if (["resolved", "cancelled"].includes(operation) && !String(fields.note).trim()) {
      alert("Add remarks before resolving or cancelling.");
      return;
    }
    if (operation === "assign" && !fields.assignee) {
      alert("Choose a staff member.");
      return;
    }
    void run(async () => {
      await request("change", { id: row.id, revision: row.revision, operation, ...fields });
      refresh();
      bump((n) => n + 1);
      await inspect(row.id);
    });
  }
  return (
    <>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          filter(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>);
          setPage(0);
        }}
      >
        <input
          name="search"
          aria-label="Reference, patient or mobile"
          placeholder="Search requests"
          maxLength={100}
          className={control}
        />
        <select name="status" aria-label="Status" className={control}>
          <option value="">All statuses</option>
          {emergencyStatuses.map((s) => (
            <option value={s} key={s}>
              {label(s)}
            </option>
          ))}
        </select>
        <select name="view" aria-label="View" className={control} defaultValue="all">
          <option value="all">All Requests</option>
          <option value="unique">Unique Patients (Latest)</option>
          <option value="duplicates">Possible Duplicates</option>
          <option value="returning">Returning Patients</option>
        </select>
        <select name="assigned" aria-label="Assigned staff" className={control}>
          <option value="">All staff</option>
          {options}
        </select>
        {["from", "to"].map((k) => (
          <label key={k} className="text-sm capitalize">
            {k} <input className={control} type="date" name={k} />
          </label>
        ))}
        <button className={primary}>Search</button>
        <button
          type="button"
          className={control}
          onClick={() => {
            bump((n) => n + 1);
            refresh();
          }}
        >
          Refresh
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!detail && notice && <p role="alert">{notice}</p>}
      {!data && !error && <p>Loading requests…</p>}
      {data && (
        <>
          <p className="text-sm text-slate-600">
            {data.total} results · Oldest unacknowledged first · Times in IST
          </p>
          {data.items.map((r) => (
            <article
              key={r.id}
              className={
                "grid min-w-0 gap-3 rounded-xl border bg-white p-4 lg:grid-cols-[1fr_1fr_auto] " +
                (r.status === "new" ? "border-l-4 border-l-red-600" : "")
              }
            >
              <div className="min-w-0">
                <strong className="break-all">
                  {r.patient_name} · {r.age} yr
                </strong>
                <p>{r.mobile_number}</p>
                <p className="break-all text-xs">{r.reference_number}</p>
              </div>
              <div className="min-w-0">
                <Status value={r.status} /> · {staff(r.assigned_to)}
                {r.is_possible_duplicate ? (
                  <span className="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    Possible Duplicate
                  </span>
                ) : r.repeat_count > 1 ? (
                  <span className="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    Repeat · {r.repeat_count}
                  </span>
                ) : null}
                <p className="line-clamp-2 break-all">{r.problem_description}</p>
                <small>
                  {time(r.created_at)} · {elapsed(r.created_at)} min ago
                </small>
              </div>
              <button
                className={primary + " self-center"}
                disabled={busy}
                onClick={() => run(() => inspect(r.id))}
              >
                Review
              </button>
            </article>
          ))}
          <div className="flex items-center gap-3">
            <button className={control} disabled={!page} onClick={() => setPage(page - 1)}>
              Previous
            </button>{" "}
            {page + 1}{" "}
            <button
              className={control}
              disabled={(page + 1) * 20 >= data.total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
          {data.settings && permissions.includes("emergency.settings") && (
            <details className="rounded-xl border bg-white p-4">
              <summary className="cursor-pointer font-bold">Notification settings</summary>
              <p>Use Manage Alert Contacts for WhatsApp. Staff assignments below are separate.</p>
              <form
                className="mt-4 grid gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const values = Object.fromEntries(new FormData(e.currentTarget));
                  void run(async () => {
                    await request("settings", values);
                    refresh();
                    bump((n) => n + 1);
                    alert("Settings saved.");
                  });
                }}
              >
                {["management", "desk", "backup"].map((k) => (
                  <label key={k} className="capitalize">
                    {k}{" "}
                    <select className={control} name={k} defaultValue={data.settings?.[k] || ""}>
                      <option value="">None</option>
                      {options}
                    </select>
                  </label>
                ))}
                <label>
                  Future template name{" "}
                  <input
                    className={control}
                    name="template_name"
                    pattern="[a-z0-9_]+"
                    maxLength={100}
                    defaultValue={data.settings.template_name || ""}
                  />
                </label>
                <label>
                  Reminder after minutes (blank to disable){" "}
                  <input
                    className={control}
                    name="reminder_minutes"
                    type="number"
                    min="1"
                    max="1440"
                    defaultValue={data.settings.reminder_minutes || ""}
                  />
                </label>
                <button disabled={busy} className={primary}>
                  Save settings
                </button>
              </form>
            </details>
          )}
        </>
      )}
      {detail && row && (
        <dialog
          ref={dialog}
          aria-label="Emergency review"
          onClose={() => {
            review(undefined);
            alert("");
          }}
          onCancel={(e) => {
            if (busy) e.preventDefault();
          }}
          className="m-auto max-h-[90dvh] w-[94vw] max-w-xl space-y-4 overflow-y-auto rounded-2xl p-5 text-sm backdrop:bg-slate-900/50"
        >
          <button
            className={control + " float-right"}
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
          <h2 className="text-xl font-bold">Emergency review</h2>
          <p className="break-all">{row.reference_number}</p>
          <Status value={row.status} />{" "}
          <small>
            {time(row.created_at)} · {elapsed(row.created_at)} min ago
          </small>
          <div className="space-y-2 rounded-xl bg-red-50 p-4">
            <strong className="break-all">
              {row.patient_name} · {row.age} yr
            </strong>
            {row.patient_name === emergencyDummy.name && row.mobile_number === emergencyDummy.phone &&
              row.problem_description === emergencyDummy.problem ? <p>Training request · Do not call</p> : <a
              className="flex min-h-11 items-center gap-2 font-bold text-teal-900 underline"
              href={"tel:+91" + row.mobile_number}
            >
              <Phone size={16} />
              Call Patient · {row.mobile_number}
            </a>}
            <p className="whitespace-pre-wrap break-words">{row.problem_description}</p>
          </div>
          <PatientHistory
            history={patientHistory}
            loading={patientHistoryLoading}
            error={patientHistoryError}
          />
          <p>{row.assigned_to ? "Assigned to " + staff(row.assigned_to) : "Unassigned"}</p>
          <AlertHistory key={row.id} id={row.id} manage={permissions.includes("emergency.settings")} />
          <p>
            {row.acknowledged_at
              ? "Acknowledged by " + staff(row.acknowledged_by) + " · " + time(row.acknowledged_at)
              : "Awaiting acknowledgement"}
          </p>
          <button
            type="button"
            className={control}
            disabled={busy}
            onClick={() => run(() => inspect(row.id))}
          >
            Reload details
          </button>
          {notice && (
            <p role="alert" className="text-red-800">
              {notice}
            </p>
          )}
          {canEdit && (
            <form key={row.revision} className="space-y-3" onSubmit={(e) => e.preventDefault()}>
              <label className="block">
                Operational remarks (required to resolve or cancel)
                <textarea className={control + " block w-full"} name="note" maxLength={500} />
              </label>
              <div className="flex flex-wrap gap-2">
                <select
                  className={control}
                  aria-label="Choose staff"
                  name="assignee"
                  defaultValue={row.assigned_to || ""}
                >
                  <option value="">Choose staff</option>
                  {options}
                </select>
                <button
                  type="button"
                  className={control}
                  disabled={busy}
                  onClick={(e) => change("assign", e.currentTarget.form!)}
                >
                  Assign Staff
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {[...next[row.status], ...(row.status === "new" ? [] : ["resolved", "cancelled"])].map(
                  (s) => (
                    <button
                      type="button"
                      key={s}
                      disabled={busy}
                      className={s === "cancelled" ? control + " text-red-800" : primary}
                      onClick={(e) => change(s, e.currentTarget.form!)}
                    >
                      {s === "acknowledged"
                        ? "Acknowledge Request"
                        : s === "resolved"
                          ? "Resolve Request"
                          : s === "cancelled"
                            ? "Cancel Request"
                            : s === "arrived"
                              ? "Mark Patient Arrived"
                              : s === "contacted"
                                ? "Mark Patient Contacted"
                                : s === "contact_attempted"
                                  ? "Mark Contact Attempted"
                                  : "Mark Awaiting Arrival"}
                    </button>
                  ),
                )}
              </div>
            </form>
          )}
          <h3 className="font-bold">
            Activity history · Contact attempts{" "}
            {detail.logs.filter((l) => l.action === "contact_attempted").length}
          </h3>
          <ol>
            {detail.logs.map((l) => (
              <li className="border-t py-2" key={l.id}>
                {label(l.action)} {l.action === "assign" && staff(l.assigned_to)} ·{" "}
                {l.performed_by ? staff(l.performed_by) : "Website"} · {time(l.created_at)}
                <p className="break-words">{l.remarks}</p>
              </li>
            ))}
          </ol>
        </dialog>
      )}
    </>
  );
}
