"use client";
import { Compose } from "./Communication";
import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  mobile,
  permissionFor,
  statuses,
  today,
  transitions,
  type RequestCatalog,
  type Option,
} from "@/lib/requests";
type Row = {
  id: string;
  patient_id: string | null;
  phone_normalized: string | null;
  is_possible_duplicate: boolean;
  duplicate_of_id: string | null;
  repeat_count: number;
  updated_revision: number;
  patient_name: string;
  patient_phone: string;
  booking_ref: string;
  service_name: string;
  department_id: string;
  doctor_id: string;
  requested_doctor_id: string;
  preferred_date: string;
  preferred_slot: string;
  confirmed_date: string;
  confirmed_slot: string;
  patient_notes: string;
  booking_source: string;
  source_section: string;
  source_page: string;
  preferred_language: string;
  consent_at: string;
  dpdp_consent?: boolean;
  assigned_to_staff_id: string;
  created_at: string;
  status: string;
  test_date: string;
  other_test: string;
  verified_at: string;
  delivered_at: string;
  patient_reference: string;
  staff_remarks: string;
};
type Data = {
  hidden: string[];
  items: Row[];
  total: number;
  staff: { id: string; full_name: string }[];
  options: Option[];
  doctors: RequestCatalog["doctors"];
};
type Metrics = Record<string, number>;
const stamp = (s: string) => (s ? new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "—");
const label = (s: string) => s.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
import { requestApi } from "./requestApi";
import PatientHistory from "./PatientHistory";
import type { PatientRequestHistory } from "@/types/adminSchema";
export { requestApi } from "./requestApi";
export default function RequestQueue({
  lab,
  permissions,
  refresh,
  metrics,
  onSaved,
  initialSearch,
}: {
  lab: boolean;
  permissions: string[];
  refresh: number;
  metrics: Metrics;
  onSaved: () => void;
  initialSearch: string;
}) {
  const queue = lab ? "labs" : "bookings";
  const metricKey = JSON.stringify(metrics);
  const [data, setData] = useState<Data>(),
    [row, select] = useState<Row>(),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [search, setSearch] = useState(initialSearch),
    [status, setStatus] = useState(""),
    [doctorFilter, setDoctorFilter] = useState(""),
    [view, setView] = useState("all"),
    [service, setService] = useState(""),
    [date, setDate] = useState(""),
    [page, setPage] = useState(1);
  useEffect(() => {
    const key = new URLSearchParams(location.search).get("status") || "";
    setStatus([...statuses(lab), lab ? "unresolved" : "today"].includes(key) ? key : "");
  }, [lab]);
  useEffect(() => {
    setSearch(initialSearch);
    setPage(1);
  }, [initialSearch]);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      requestApi<Data>(queue, "list", { search, status, service, doctor: doctorFilter, date, page, view })
        .then(list => { if (live) setData(list); })
        .catch(e => { if (live) setError(e.message); })
        .finally(() => { if (live) setLoading(false); });
    }, 220);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [queue, page, status, service, doctorFilter, search, date, view, refresh, metricKey]);
  const options = statuses(lab);
  function filter(v: string) {
    setPage(1);
    setStatus(v);
  }
  return (
    <section className="min-w-0 space-y-4">
      {lab && data && permissions.includes("labs.catalog") && (
        <details className="rounded-xl border bg-white p-4">
          <summary className="cursor-pointer font-bold text-teal-800">Diagnostic suggestions</summary>
          <p className="my-3 text-sm">Choose which published tests appear on both public request forms.</p>
          {data.options
            .filter((o) => o.category === "test")
            .map((o) => (
              <label key={o.id} className="block py-2 text-sm">
                <input
                  type="checkbox"
                  checked={!data.hidden.includes(o.id)}
                  disabled={savingCatalog || loading}
                  onChange={async (e) => {
                    setSavingCatalog(true);
                    try {
                      await requestApi(queue, "catalog", { service: o.id, visible: e.target.checked });
                      onSaved();
                    } catch {
                      setError("Unable to update diagnostic suggestions.");
                    } finally {
                      setSavingCatalog(false);
                    }
                  }}
                />{" "}
                {o.name} · {o.hi}
              </label>
            ))}
        </details>
      )}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {Object.entries(metrics).map(([k, v]) => (
          <button
            key={k}
            onClick={() => filter(k === "total" ? "" : k)}
            className="rounded-2xl border bg-white p-4 text-left text-xs font-bold text-slate-600 hover:border-teal-600"
          >
            <span className="block text-2xl text-teal-800">{v}</span>
            {k === "today" ? "Confirmed today" : label(k)}
          </button>
        ))}
      </div>
      <div className="grid gap-2 rounded-2xl bg-white p-4 sm:grid-cols-2 xl:grid-cols-5">
        <input
          className="form-control"
          placeholder="Name, phone, ref or service"
          aria-label="Search requests"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="form-control"
          aria-label="Status"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All statuses</option>
          {[...options, lab ? "unresolved" : "today"].map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
        {!lab && (
          <select
            className="form-control"
            aria-label="View"
            value={view}
            onChange={(e) => {
              setView(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Requests</option>
            <option value="unique">Unique Patients (Latest)</option>
            <option value="duplicates">Possible Duplicates</option>
            <option value="returning">Returning Patients</option>
          </select>
        )}
        <select
          aria-label="Service"
          className="form-control"
          value={service}
          onChange={(e) => {
            setService(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{lab ? "All tests" : "All services"}</option>
          {data?.options.map((o) => (
            <option key={o.id} value={o.id}>
              {lab && o.id === "other" ? "Custom tests" : o.name}
            </option>
          ))}
        </select>
        {!lab && (
          <select
            className="form-control"
            aria-label="Doctor"
            value={doctorFilter}
            onChange={(e) => {
              setDoctorFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All doctors</option>
            {data?.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
        <label className="text-xs">
          {lab ? "Test date" : "Preferred date"}
          <input
            className="form-control"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button className="btn-secondary" onClick={onSaved}>
          Refresh
        </button>
      </div>
      {loading ? (
        <p role="status">Loading requests…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : !data?.items.length ? (
        <div className="rounded-xl bg-white p-5">
          <p>{lab && !permissions.includes("labs.view") ? "No matching requests assigned to you." : "No matching requests."}</p>
          {(search || status || service || doctorFilter || date || view !== "all" || page > 1) && (
            <button className="mt-2 font-semibold text-teal-800" onClick={() => {
              setSearch(""); setService(""); setDoctorFilter(""); setDate(""); setView("all"); filter("");
            }}>Clear filters and show all requests</button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900 text-white">
              <tr>
                {[
                  "Patient / reference",
                  "Contact",
                  lab ? "Test / date" : "Service / problem",
                  lab ? "Verification" : "Schedule (IST)",
                  "Received / assigned",
                  "Status",
                  "Action",
                ].map((h) => (
                  <th className="p-4" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr className="border-b align-top [&>td]:min-w-32 [&>td]:p-4" key={r.id}>
                  <td>
                    <strong>{r.patient_name}</strong>
                    {r.is_possible_duplicate ? (
                      <span className="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        Possible Duplicate
                      </span>
                    ) : r.repeat_count > 1 ? (
                      <span className="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        Repeat · {r.repeat_count}
                      </span>
                    ) : null}
                    <br />
                    {r.booking_ref}
                  </td>
                  <td>{r.patient_phone}</td>
                  <td>
                    {r.other_test ? "Custom · " + r.other_test : r.service_name || r.department_id}
                    <br />
                    {lab ? (
                      r.test_date
                    ) : (
                      <>
                        {data.doctors.find((d) => d.id === r.doctor_id)?.name || r.doctor_id}
                        <p className="line-clamp-2 break-all text-xs">{r.patient_notes?.slice(0, 90)}</p>
                      </>
                    )}
                  </td>
                  <td>
                    {lab ? (
                      r.verified_at ? (
                        "Verified"
                      ) : (
                        "Unverified"
                      )
                    ) : (
                      <>
                        <p>
                          Preferred {r.preferred_date || "—"} {r.preferred_slot}
                        </p>
                        Confirmed {r.confirmed_date || "—"} {r.confirmed_slot}
                      </>
                    )}
                  </td>
                  <td>
                    {stamp(r.created_at)} {r.booking_source}
                    <br />
                    {data.staff.find((s) => s.id === r.assigned_to_staff_id)?.full_name || "Unassigned"}
                  </td>
                  <td>{label(r.status)}</td>
                  <td>
                    <button className="font-bold text-teal-800" onClick={() => select(r)}>
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center gap-4 text-sm">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        Page {page} · {data?.total ?? 0} requests
        <button disabled={page * 15 >= (data?.total || 0)} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
      {row && data && (
        <Review
          row={row}
          data={data}
          queue={queue}
          permissions={permissions}
          close={() => select(undefined)}
          saved={() => {
            select(undefined);
            onSaved();
          }}
        />
      )}
    </section>
  );
}
function Review({
  row: r,
  data,
  queue,
  permissions,
  close,
  saved,
}: {
  row: Row;
  data: Data;
  queue: string;
  permissions: string[];
  close: () => void;
  saved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    lab = queue === "labs",
    can = (key: string) => permissions.includes(queue + "." + key);
  const [status, setStatus] = useState(r.status),
    [history, setHistory] = useState<string[]>([]),
    [patientHistory, setPatientHistory] = useState<PatientRequestHistory>(),
    [patientHistoryLoading, setPatientHistoryLoading] = useState(!!r.patient_id),
    [patientHistoryError, setPatientHistoryError] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
    setPatientHistory(undefined);
    setPatientHistoryError("");
    setPatientHistoryLoading(!!r.patient_id);
    requestApi<{ action: string; created_at: string; actor_id: string }[]>(queue, "history", { id: r.id })
      .then((h) => setHistory(h.map((e) => stamp(e.created_at) + " · " + e.action + " · " + e.actor_id)))
      .catch(() => setHistory(["History unavailable"]));
    if (r.patient_id) {
      requestApi<PatientRequestHistory>(queue, "patientHistory", { id: r.id })
        .then(setPatientHistory)
        .catch(() => setPatientHistoryError("Patient history unavailable."))
        .finally(() => setPatientHistoryLoading(false));
    }
  }, [r.id, r.patient_id, queue]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await requestApi(queue, "update", {
        id: r.id,
        revision: r.updated_revision,
        status,
        ...Object.fromEntries(f),
        verify: f.has("verify"),
        delivered: f.has("delivered"),
      });
      saved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const phone = mobile(r.patient_phone);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      aria-label="Request details"
      className="m-auto max-h-[90dvh] w-[94vw] max-w-xl overflow-y-auto rounded-2xl p-5 text-sm text-slate-800 backdrop:bg-slate-950/50"
    >
      <form onSubmit={save} className="space-y-4">
        <button className="float-right font-bold" type="button" onClick={close}>
          Close ×
        </button>
        <h2 className="text-xl font-bold">{r.patient_name}</h2>
        <p>
          {r.booking_ref} · {r.preferred_language} · {stamp(r.created_at)} IST
        </p>
        <div className="rounded-xl bg-teal-50 p-4">
          <strong>{r.other_test ? "Custom · " + r.other_test : r.service_name || r.department_id}</strong>
          {lab ? (
            <>
              <p>
                Test {r.test_date} · Patient reference {r.patient_reference || "—"}
              </p>
              <p>
                Verified {stamp(r.verified_at)} · Delivered {stamp(r.delivered_at)}
              </p>
            </>
          ) : (
            <>
              <p>
                {r.booking_source} {r.source_page} {r.source_section} · Requested doctor{" "}
                {r.requested_doctor_id || "—"} · Current {r.doctor_id || "—"}
              </p>
              <p>
                Preferred {r.preferred_date || "—"} {r.preferred_slot}
              </p>
              <p>
                Confirmed {r.confirmed_date || "—"} {r.confirmed_slot}
              </p>
            </>
          )}
          {r.patient_notes && <p className="mt-2 whitespace-pre-wrap break-words">{r.patient_notes}</p>}
          <p>Consent {stamp(r.consent_at)}</p>
        </div>
        <PatientHistory
          history={patientHistory}
          loading={patientHistoryLoading}
          error={patientHistoryError}
        />
        {phone && (
          <div className="flex flex-wrap gap-4 font-bold text-teal-800">
            <a href={"tel:+91" + phone}>Call {phone}</a>
            {can("update") &&
              (r.consent_at && (lab || r.dpdp_consent) ? (
                <Compose queue={queue} id={r.id} onScheduled={saved} />
              ) : (
                <span className="text-slate-500">No contact consent recorded</span>
              ))}
          </div>
        )}
        {can("assign") && (
          <>
            <label className="form-label">
              Assigned staff
              <select name="staff" className="form-control" defaultValue={r.assigned_to_staff_id || ""}>
                <option value="">Unassigned</option>
                {data.staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
            </label>
            {!lab && (
              <label className="form-label">
                Doctor
                <select name="doctor" className="form-control" defaultValue={r.doctor_id || ""}>
                  <option value="">Keep current assignment</option>
                  {data.doctors
                    .filter((d) => !r.department_id || d.departmentId === r.department_id)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </>
        )}
        <label className="form-label">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="form-control">
            {Array.from(
              new Set([
                r.status,
                ...transitions[r.status].filter(
                  (s) => (s !== "delivered" || r.verified_at) && permissions.includes(permissionFor(s, lab)),
                ),
              ]),
            ).map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        {!lab &&
          can("confirm") &&
          (status === "rescheduled" || (status === "confirmed" && r.status !== "confirmed")) && (
            <div className="grid grid-cols-2 gap-3">
              <label>
                Confirmed date
                <input
                  className="form-control"
                  type="date"
                  name="date"
                  min={status !== r.status ? today() : undefined}
                  required
                  defaultValue={r.confirmed_date || ""}
                />
              </label>
              <label>
                Time (IST)
                <input
                  className="form-control"
                  type="time"
                  name="time"
                  required
                  defaultValue={r.confirmed_slot || ""}
                />
              </label>
            </div>
          )}
        {lab &&
          !r.verified_at &&
          can("verify") &&
          ["under_verification", "not_ready", "ready"].includes(r.status) && (
            <label className="block">
              <input type="checkbox" name="verify" /> I verified patient identity and report ownership. Save
              verification before delivery.
            </label>
          )}
        {status === "delivered" && r.status !== status && (
          <label className="block">
            <input type="checkbox" name="delivered" required /> I confirm actual delivery to the verified
            recipient.
          </label>
        )}
        <label className="form-label">
          Internal notes
          <textarea
            className="form-control"
            name="notes"
            readOnly={!can("update")}
            maxLength={2000}
            defaultValue={r.staff_remarks}
          />
        </label>
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        {["update", "verify", "release", "assign", "confirm", "cancel"].some(can) && (
          <button disabled={busy} className="btn-primary">
            {busy ? "Saving…" : "Save changes"}
          </button>
        )}
        <details>
          <summary>Change history</summary>
          {history.map((h, i) => (
            <p key={i} className="break-words py-1 text-xs">
              {h}
            </p>
          ))}
        </details>
      </form>
    </dialog>
  );
}
