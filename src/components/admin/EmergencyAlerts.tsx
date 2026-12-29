"use client";
import { windowHelp } from "@/lib/emergencyText";
import { useHmsModals } from "@/components/modals/HmsModals";
import { useCallback, useEffect, useRef, useState } from "react";

type Result = { status: string; error_code?: string };
type Contact = {
  id: string;
  name: string;
  phone: string;
  designation: string;
  enabled: boolean;
  consent_at: string | null;
  revision: number;
  matched: boolean;
  last?: Result;
};
type List = { mode: string; automatic: boolean; receiptsConfigured: boolean; items: Contact[]; issues: string[] };
type Job = Result & {
  id: string;
  recipient_name: string;
  phone_suffix: string;
  updated_at: string;
  retry_count: number;
};
const button =
  "min-h-10 rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 disabled:opacity-50";
const primary =
  "min-h-11 rounded-xl bg-teal-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const field = "block mt-1 w-full rounded-xl border border-slate-300 p-2.5";
function status(job?: Result) {
  if (!job) return "No notifications";
  const labels: Record<string, string> = {
    pending: "Pending",
    processing: "Pending · sending",
    accepted: "Accepted by Meta",
    delivered: "Delivered",
    failed: "Failed",
  };
  return (
    (labels[job.status] || job.status) +
    (job.error_code
      ? " · " + job.error_code.replaceAll("_", " ").toLowerCase()
      : "")
  );
}
async function api<T>(action: string, params: object = {}): Promise<T> {
  const r = await fetch("/api/admin/emergency/alerts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!r.ok)
    throw Error(
      (
        {
          400: "Check the number, country code and consent.",
          401: "Sign in again.",
          403: "Access denied or contact ineligible.",
          409: "Duplicate number or changed record. Refresh before retrying.",
          429: "Please wait before another test.",
        } as Record<number, string>
      )[r.status] || "Alerts unavailable. Check the Supabase migrations.",
    );
  return r.json();
}
function useAction() {
  const [busy, set] = useState(false),
    [notice, tell] = useState("");
  const run = useCallback(async (fn: () => Promise<string>) => {
    set(true);
    tell("");
    try {
      tell(await fn());
    } catch (e) {
      tell(e instanceof Error ? e.message : "Could not complete request.");
    } finally {
      set(false);
    }
  }, []);
  return { busy, notice, run };
}
export function AlertContacts() {
  const { openModal } = useHmsModals();
  const dialog = useRef<HTMLDialogElement>(null);
  const [list, load] = useState<List>(),
    [edit, choose] = useState<Contact | null>(),
    [consent, confirmConsent] = useState(false);
  const { busy, notice, run } = useAction();
  async function refresh() {
    load(await api<List>("contacts"));
    return "";
  }
  function start(c: Contact | null) {
    choose(c);
    confirmConsent(!!c?.consent_at);
  }
  return (
    <>
      <button
        className={primary}
        onClick={() => {
          choose(undefined);
          load(undefined);
          dialog.current?.showModal();
          void run(refresh);
        }}
      >
        Manage Alert Contacts
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="alert-title"
        className="m-auto max-h-[90dvh] w-[94vw] max-w-2xl overflow-y-auto rounded-2xl p-5 text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/50"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="alert-title" className="text-xl font-bold">
            Manage Alert Contacts
          </h2>
          <button className={button} onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <p role="status" className="my-3 font-semibold">
          {busy ? "Working…" : notice}
        </p>
        {list && (
          <>
            <div className="mb-4 rounded-xl bg-teal-50 p-3">
              <strong>WhatsApp for real emergency bookings · {list.issues.length ? "Setup incomplete" : "Configured"}</strong>
              {list.issues.length > 0 && <ul className="mt-2 list-disc pl-5">
                {list.issues.map(issue => <li key={issue}>{issue}</li>)}
              </ul>}
              {list.mode === "test" && <p className="mt-2">Individual tests send hello_world to the verified test number.{list.automatic && " Local form submissions also send hello_world. Admin dummy bookings use custom text."}</p>}
            </div>
            {!list.receiptsConfigured && (
              <p className="mb-3 text-amber-900">Delivery receipts are not configured. Check WhatsApp on the recipient phone after Meta accepts a message.</p>
            )}
            {edit !== undefined ? (
              <form
                className="grid gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  void run(async () => {
                    await api(edit ? "edit" : "add", {
                      id: edit?.id,
                      revision: edit?.revision,
                      name: data.get("name"),
                      phone: data.get("phone"),
                      designation: data.get("designation"),
                      enabled: data.has("enabled"),
                      consent,
                    });
                    choose(undefined);
                    await refresh();
                    return "Contact saved.";
                  });
                }}
              >
                <label>
                  Contact name
                  <input
                    name="name"
                    required
                    maxLength={100}
                    className={field}
                    defaultValue={edit?.name}
                  />
                </label>
                <label>
                  WhatsApp number with country code
                  <input
                    type="tel"
                    name="phone"
                    required
                    placeholder="+91 …"
                    maxLength={30}
                    className={field}
                    defaultValue={edit ? "+" + edit.phone : ""}
                    onChange={() => confirmConsent(false)}
                  />
                </label>
                <label>
                  Designation (optional)
                  <input
                    name="designation"
                    maxLength={100}
                    className={field}
                    defaultValue={edit?.designation}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => confirmConsent(e.target.checked)}
                  />{" "}
                  This contact agreed to receive emergency WhatsApp alerts at
                  this number.
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="enabled"
                    defaultChecked={edit?.enabled}
                    disabled={!consent}
                  />{" "}
                  Enable notifications
                </label>
                <div className="flex gap-2">
                  <button className={primary} disabled={busy}>
                    Save contact
                  </button>
                  <button
                    type="button"
                    className={button}
                    onClick={() => choose(undefined)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex gap-2">
                  <button
                    className={primary}
                    disabled={busy}
                    onClick={() => start(null)}
                  >
                    Add contact
                  </button>
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() => run(refresh)}
                  >
                    Refresh
                  </button>
                </div>
                {!list.items.length && (
                  <p className="mt-4">No contacts configured.</p>
                )}
                {list.items.map((c) => (
                  <article
                    key={c.id}
                    className="mt-4 space-y-2 rounded-xl border p-4"
                  >
                    <h3 className="break-words font-bold">
                      {c.name} {c.designation && " · " + c.designation}
                    </h3>
                    <p>
                      +{c.phone} · {c.enabled ? "Enabled" : "Disabled"} ·{" "}
                      {c.consent_at ? "Consent recorded" : "No consent"}
                    </p>
                    <p>
                      {status(c.last)}{" "}
                      {list.mode === "test" &&
                        (c.matched
                          ? " · Matches test number"
                          : " · Outside test list")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {list.automatic && c.matched && c.enabled && c.consent_at && (
                        <button type="button" className={primary} disabled={busy} onClick={() => {
                          dialog.current?.close();
                          openModal("emergency", undefined, undefined, "admin-test");
                        }}>Open dummy booking</button>
                      )}
                      <button
                        className={button}
                        disabled={busy}
                        onClick={() => start(c)}
                      >
                        Edit
                      </button>
                      <button
                        className={button}
                        disabled={busy || !c.enabled || !c.matched}
                        onClick={() =>
                          run(async () => {
                            const r = await api<{ accepted: boolean }>("test", {
                              id: c.id,
                              revision: c.revision,
                              key: crypto.randomUUID(),
                            });
                            await refresh();
                            return r.accepted
                              ? "Meta accepted hello_world. Delivery is unconfirmed."
                              : "Check notification status before retrying.";
                          })
                        }
                      >
                        Send test message
                      </button>
                      <button
                        className={button + " text-red-700"}
                        disabled={busy}
                        onClick={() => {
                          if (confirm("Remove this contact and stop alerts?"))
                            void run(async () => {
                              await api("delete", {
                                id: c.id,
                                revision: c.revision,
                              });
                              await refresh();
                              return "Contact removed.";
                            });
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
export function AlertHistory({ id, manage }: { id: string; manage: boolean }) {
  const [jobs, load] = useState<Job[]>([]);
  const [configured, setConfigured] = useState<boolean>();
  const { busy, notice, run } = useAction();
  const refresh = useCallback(async () => {
    const result = await api<{ items: Job[]; liveConfigured: boolean }>("history", { id });
    load(result.items);
    setConfigured(result.liveConfigured);
    return "";
  }, [id]);
  useEffect(() => {
    void run(refresh);
  }, [refresh, run]);
  return (
    <section className="space-y-2 rounded-xl border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">WhatsApp notifications</h3>
        <button
          type="button"
          className={button}
          disabled={busy}
          onClick={() => run(refresh)}
        >
          Refresh alerts
        </button>
      </div>
      <p role="status">
        {busy
          ? "Checking…"
          : notice || (!jobs.length ? "No alerts queued." : "")}
      </p>
      {!busy && !notice && jobs.length === 0 && configured === false && (
        <p className="text-amber-900">This server is not configured for real booking alerts. Continue the emergency desk workflow without waiting for WhatsApp.</p>
      )}
      {jobs.map((j) => (
        <div key={j.id} className="break-words border-t py-2">
          <strong>
            {j.recipient_name} · ••••{j.phone_suffix}
          </strong>
          <p>
            {new Date(j.updated_at).toLocaleString()} · {status(j)}
          </p>
          {j.error_code === "WINDOW_CLOSED" && <p className="text-amber-900">{windowHelp}</p>}
          {j.error_code === "OUTCOME_UNKNOWN" ? (
            <p>Check Meta before any further send.</p>
          ) : (
            manage &&
            ["failed", "pending"].includes(j.status) &&
            j.retry_count < 5 && (
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await api("retry", { id: j.id });
                    return refresh();
                  })
                }
              >
                Retry
              </button>
            )
          )}
        </div>
      ))}
    </section>
  );
}
