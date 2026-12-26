"use client";
import { useEffect, useRef, useState } from "react";
import { launchWhatsApp } from "@/lib/whatsappPopup";
import { today } from "@/lib/requests";
import { requestApi } from "./requestApi";
import WhatsAppSettings from "./WhatsAppSettings";
import { canTest } from "@/lib/whatsappTests";
import {
  labels,
  closings,
  message,
  type HistoryItem,
  type Preview,
  type Template,
  type Language,
} from "@/lib/communication";
export const canMessage = (permissions: string[], queue: string) =>
  permissions.includes(queue + ".update") &&
  ["view", "assigned"].some((p) => permissions.includes(queue + "." + p));
const stateLabel: Record<string, string> = {
  draft: "Draft",
  opened: "WhatsApp launch attempted",
  manually_sent: "Manually confirmed sent",
  cancelled: "Cancelled",
  simulated: "Simulated",
};
const button = "rounded-lg border px-3 py-2 font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50";
export function Compose({
  queue,
  id,
  refresh,
  onScheduled,
}: {
  queue: string;
  id: string;
  refresh?: () => void;
  onScheduled?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [preview, set] = useState<Preview>(),
    [template, pick] = useState<Template>("general"),
    [lang, switchTo] = useState<Language>("en"),
    [personal, greet] = useState(false),
    [closing, sign] = useState({ en: closings.en[0], hi: closings.hi[0] });
  const safeClosing = !closing[lang] || closings[lang].includes(closing[lang]);
  const [notice, tell] = useState(""),
    [busy, wait] = useState(false),
    [draft, save] = useState<{ id: string; status: string }>();
  const [askSent, setAskSent] = useState(false);
  const scheduled = useRef(false);
  const [date, setDate] = useState(""),
    [time, setTime] = useState(""),
    [scheduleNotice, report] = useState("");
  const schedule = preview?.schedule;
  const changed = !!schedule && (date !== schedule.date || time !== schedule.time);
  const text = preview ? message(preview, template, lang, personal, closing[lang]) : "";
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    tell("");
    try {
      await fn();
    } catch {
      tell("Action failed. Check consent, permissions and request status. Refresh before retrying.");
    } finally {
      wait(false);
    }
  }
  async function start() {
    scheduled.current = false;
    setAskSent(false);
    report("");
    save(undefined);
    set(undefined);
    greet(false);
    sign({ en: closings.en[0], hi: closings.hi[0] });
    ref.current?.showModal();
    const p = await requestApi<Preview>(queue, "messagePreview", { id });
    loadPreview(p);
    switchTo(p.language);
  }
  function loadPreview(p: Preview) {
    set(p);
    pick(p.options[0]);
    setDate(p.schedule?.date || "");
    setTime(p.schedule?.time || "");
  }
  async function scheduleVisit() {
    if (!preview || !schedule || !changed || draft) return;
    report("");
    try {
      await requestApi(queue, "update", {
        id,
        revision: preview.revision,
        status: schedule.action,
        date,
        time,
      });
    } catch (error) {
      report(error instanceof Error ? error.message : "Unable to save appointment.");
      return;
    }
    scheduled.current = true;
    set(undefined);
    try {
      const fresh = await requestApi<Preview>(queue, "messagePreview", { id });
      loadPreview(fresh);
      report("Schedule saved. Review the message below before sending.");
    } catch {
      tell("Schedule saved. Close and reopen the preview to load the updated message.");
    }
  }
  async function update(status: string) {
    const result = await requestApi<{ id: string; status: string }>(queue, "messageStatus", {
      id,
      messageId: draft?.id,
      status,
    });
    save(result);
  }
  async function prepare() {
    if (!preview || changed || !safeClosing) return;
    const result = await requestApi<{ id: string; status: string }>(queue, "messageDraft", {
      id,
      template,
      language: lang,
      provider: preview.provider,
      revision: preview.revision,
    });
    if (!result.id) throw Error();
    save(result);
  }
  async function authorize() {
    const fresh = await requestApi<Preview>(queue, "messagePreview", { id });
    if (
      !preview || !fresh.enabled || fresh.provider !== "click-to-chat" ||
      fresh.phone !== preview.phone || fresh.revision !== preview.revision ||
      !fresh.options.includes(template) ||
      message(fresh, template, lang, personal, closing[lang]) !== text
    ) throw Error();
    return { phone: fresh.phone, text };
  }
  async function open(newTab: boolean) {
    const attempted = await launchWhatsApp(newTab, authorize);
    if (!attempted) {
      tell("WhatsApp did not open? Allow popups for this website or open WhatsApp in a new tab.");
      return;
    }
    if (draft?.status === "draft") await update("opened");
    setAskSent(true);
  }
  async function copy() {
    await authorize();
    try {
      await navigator.clipboard.writeText(text);
      tell("Message copied.");
    } catch {
      tell("Clipboard unavailable. Select and copy the message from the preview.");
    }
  }
  return (
    <>
      <button type="button" className={button} disabled={busy} onClick={() => run(start)}>
        Send WhatsApp
      </button>
      <dialog
        ref={ref}
        aria-label="WhatsApp preview"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          if (scheduled.current) onScheduled?.();
          refresh?.();
        }}
        className="m-auto max-h-[90dvh] w-[94vw] max-w-lg space-y-4 overflow-y-auto rounded-2xl p-6 text-sm font-normal text-slate-800 backdrop:bg-slate-950/60"
      >
        <button
          type="button"
          disabled={busy}
          className="float-right p-1"
          onClick={() => ref.current?.close()}
        >
          Close ×
        </button>
        <h2 className="text-xl font-bold">WhatsApp preview</h2>
        {preview && (
          <>
            <p className="font-semibold text-teal-800">{preview.mode}</p>
            <p>
              To +{preview.phone} · {preview.reference}
            </p>
            {schedule && !draft && (
              <fieldset
                disabled={busy}
                className="rounded-xl border border-teal-200 bg-teal-50 p-3 space-y-2"
              >
                <legend className="font-bold text-teal-900">Appointment schedule (IST)</legend>
                {schedule.preferred && <p className="text-xs">Patient preference · {schedule.preferred}</p>}
                {preview.slot && <p>Current appointment · {preview.slot}</p>}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label>
                    Appointment date
                    <input
                      type="date"
                      className="form-control"
                      min={today()}
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        report("");
                      }}
                    />
                  </label>
                  <label>
                    Appointment time
                    <input
                      type="time"
                      className="form-control"
                      value={time}
                      onChange={(e) => {
                        setTime(e.target.value);
                        report("");
                      }}
                    />
                  </label>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    className="btn-primary disabled:opacity-50"
                    disabled={!date || !time || !changed}
                    onClick={() => run(scheduleVisit)}
                  >
                    {schedule.action === "confirmed" ? "Confirm appointment" : "Reschedule appointment"}
                  </button>
                  {changed && (
                    <button
                      type="button"
                      className={button}
                      onClick={() => {
                        setDate(schedule.date);
                        setTime(schedule.time);
                        report("");
                      }}
                    >
                      Discard changes
                    </button>
                  )}
                </div>
                <p className="text-xs">
                  Saving updates the booking and selects the matching message. Sending is a separate step.
                </p>
                {scheduleNotice && (
                  <p role="status" className="font-semibold">
                    {scheduleNotice}
                  </p>
                )}
              </fieldset>
            )}
            {changed && <p role="status">Save or discard your schedule changes before drafting a message.</p>}
            <fieldset disabled={!!draft || busy || changed} className="space-y-3">
              <label>
                Message template
                <select
                  className="form-control"
                  value={template}
                  onChange={(e) => pick(e.target.value as Template)}
                >
                  {preview.options.map((k) => (
                    <option key={k} value={k}>
                      {labels[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Language
                <select
                  className="form-control"
                  value={lang}
                  onChange={(e) => switchTo(e.target.value as Language)}
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </label>
              <div className="flex flex-wrap gap-4">
                <label>
                  <input type="checkbox" checked={personal} onChange={(e) => greet(e.target.checked)} />{" "}
                  Include name
                </label>
                <label className="w-full">
                  Closing line (optional)
                  <input
                    className="form-control"
                    maxLength={60}
                    list={"closing-" + id}
                    value={closing[lang]}
                    onChange={(e) => sign({ ...closing, [lang]: e.target.value })}
                  />
                  <datalist id={"closing-" + id}>
                    {closings[lang].map((line) => (
                      <option value={line} key={line} />
                    ))}
                  </datalist>
                  <span className="block text-xs">
                    Choose a listed closing or clear it. Keep medical details out of chat.
                  </span>
                  {!safeClosing && (
                    <span role="alert" className="text-red-800">
                      Select a listed phrase before saving.
                    </span>
                  )}
                </label>
              </div>
            </fieldset>
            <p lang={lang} className="whitespace-pre-wrap break-words rounded-xl bg-teal-50 p-4">
              {text}
            </p>
            <p>
              Check the number and wording. Opening a chat only prepares the message. Send it yourself in
              WhatsApp.
            </p>
            {draft && <strong role="status">{stateLabel[draft.status]}</strong>}
            <div className="flex flex-wrap gap-2">
              {preview.enabled && !draft && (
                <button
                  type="button"
                  className={button}
                  disabled={busy || changed || !safeClosing}
                  onClick={() => run(prepare)}
                >
                  {preview.provider === "mock" ? "Simulate" : "Save draft"}
                </button>
              )}
              {draft && ["draft", "opened"].includes(draft.status) && (
                <>
                  <button type="button" className="btn-primary" disabled={busy} onClick={() => run(() => open(false))}>
                    {draft.status === "opened" ? "Open WhatsApp Again" : "Open WhatsApp"}
                  </button>
                  <button type="button" className={button} disabled={busy} onClick={() => run(() => open(true))}>
                    Open in New Tab
                  </button>
                  <button type="button" className={button} disabled={busy} onClick={() => run(copy)}>
                    Copy Message
                  </button>
                  <button type="button" className={button} disabled={busy} onClick={() => run(() => update("cancelled"))}>
                    Cancel message
                  </button>
                </>
              )}
            </div>
            {draft?.status === "opened" && (
              <section aria-label="Manual send confirmation" className="space-y-3 rounded-xl bg-slate-50 p-4">
                <p>WhatsApp did not open? Allow popups or use Open in New Tab.</p>
                {askSent ? (
                  <>
                    <p className="font-semibold">Have you sent this message in WhatsApp?</p>
                    <p>Confirm only after sending it yourself. Delivery cannot be verified here.</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={button} disabled={busy} onClick={() => setAskSent(false)}>
                        Not Yet
                      </button>
                      <button type="button" className="btn-primary" disabled={busy}
                        onClick={() => run(() => update("manually_sent"))}>
                        Confirm Message Sent
                      </button>
                    </div>
                  </>
                ) : (
                  <button type="button" className={button} disabled={busy} onClick={() => setAskSent(true)}>
                    Review send status
                  </button>
                )}
              </section>
            )}
          </>
        )}
        {busy && <p>Working…</p>}
        {notice && <p role="alert">{notice}</p>}
      </dialog>
    </>
  );
}
type Feed = { mode: string; items: HistoryItem[] };
export default function Communication({ permissions }: { permissions: string[] }) {
  const [settings, openSettings] = useState(false);
  const queues = ["bookings", "labs"].filter((q) => canMessage(permissions, q));
  const [queue, choose] = useState(queues[0]),
    [feed, set] = useState<Feed>(),
    [version, refresh] = useState(0),
    [error, fail] = useState(false);
  useEffect(() => {
    let live = true;
    set(undefined);
    fail(false);
    requestApi<Feed>(queue, "messageHistory")
      .then((data) => {
        if (live) set(data);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [queue, version]);
  const reload = () => refresh((v) => v + 1);
  return (
    <section className="space-y-5 rounded-2xl bg-white p-5 text-sm text-slate-800">
      {process.env.NODE_ENV === "development" && canTest(permissions) && (
        <div className="flex flex-wrap gap-2">
          <button className={button} aria-pressed={!settings} onClick={() => openSettings(false)}>Manual messaging</button>
          <button className={button} aria-pressed={settings} onClick={() => openSettings(true)}>WhatsApp Settings</button>
        </div>
      )}
      {settings ? <WhatsAppSettings /> : <>
      <h2 className="text-xl font-bold">{feed?.mode || "WhatsApp communication"}</h2>
      <p>
        Automated messaging unavailable. No status change sends a message. Contact consent is required.
        Confirmations use the confirmed schedule. Report updates contain no attachments.
      </p>
      <details>
        <summary className="cursor-pointer font-semibold text-teal-800">
          Message templates · English / हिन्दी
        </summary>
        <ul className="list-inside list-disc p-3">
          {Object.values(labels).map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </details>
      <div className="flex flex-wrap gap-3">
        {queues.map((q) => (
          <button key={q} className={button} aria-pressed={queue === q} onClick={() => choose(q)}>
            {q === "labs" ? "Lab reports" : "Bookings"} {queue === q ? "✓" : ""}
          </button>
        ))}
        <button className={button} onClick={reload}>
          Refresh
        </button>
        <a className="btn-primary" href={queue === "labs" ? "?tab=lab-reports" : "?tab=bookings"}>
          Select request to message
        </a>
      </div>
      <h3 className="font-bold">Recent messages · latest 100</h3>
      {error
        ? "History unavailable. Check the communication migration and permissions."
        : !feed
          ? "Loading…"
          : !feed.items.length
            ? "No messages yet."
            : feed.items.map((r) => (
                <article
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-t py-3"
                >
                  <div>
                    <strong>
                      {r.recipient_ref} · {labels[r.template]} · {r.language}
                    </strong>
                    <p>
                      {stateLabel[r.status] || r.status} · {r.provider} ·{" "}
                      {new Date(r.created_at).toLocaleString("en-IN")}
                    </p>
                    <small className="break-all">
                      Ref {r.id} · Staff {r.initiated_by}
                    </small>
                  </div>
                  <Compose
                    queue={r.lab_id ? "labs" : "bookings"}
                    id={(r.lab_id || r.booking_id)!}
                    refresh={reload}
                  />
                </article>
              ))}
      </>}
    </section>
  );
}
