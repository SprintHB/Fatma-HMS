"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  defaultEmergencyText,
  placeholders,
  renderEmergencyText,
  wordingError,
} from "@/lib/emergencyText";
import { previews, type Snapshot, type Attempt } from "@/lib/whatsappTests";
const button =
  "rounded-lg border px-3 py-2 font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50";
async function request(path: string, event?: string) {
  const r = await fetch(
    "/api/admin/whatsapp/" + path,
    event === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event, key: crypto.randomUUID() }),
        },
  );
  const data = await r.json();
  if (!r.ok)
    throw Error(
      data.error || "WhatsApp testing unavailable. Check local access.",
    );
  return data;
}
export default function WhatsAppSettings() {
  const [state, set] = useState<Snapshot>(),
    [history, show] = useState<Attempt[]>(),
    [busy, start] = useState(false),
    [notice, tell] = useState(""),
    [event, choose] = useState<keyof typeof previews>("Appointment booking");
  const run = useCallback(async (action = "status", event?: string) => {
    start(true);
    tell("");
    try {
      if (action === "history") show(await request("history"));
      else if (action === "test") {
        show(undefined);
        const data = await request(action, event);
        tell(
          event
            ? "Message accepted by Meta · " +
                data.id +
                " · Delivery unconfirmed"
            : "Connection successful",
        );
      }
    } catch (e) {
      tell(e instanceof Error ? e.message : "Request failed.");
    } finally {
      try {
        set(await request("status"));
      } catch {
        tell("Status unavailable. Check your local admin session.");
      }
      start(false);
    }
  }, []);
  useEffect(() => {
    void run();
  }, [run]);
  const disabled = busy || !state || !!state.issue;
  return (
    <div className="space-y-4 break-words">
      <h2 className="text-xl font-bold">
        Meta WhatsApp Cloud API{" "}
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs text-teal-800">
          Development mode
        </span>
      </h2>
      {state && (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            {Object.entries({
              Connection: state.connection,
              "Webhook configuration": state.webhook,
              "Last webhook received": typeof state.lastWebhook === "string"
                ? state.lastWebhook
                : state.lastWebhook
                  ? new Date(state.lastWebhook.received_at).toLocaleString() + " (" + state.lastWebhook.kind + ")"
                  : "No events yet",
              "Last updated emergency alert": state.delivery,
              "Access token": state.token,
              "Sender number": state.sender,
              "Phone Number ID": state.phone,
              "WhatsApp Business Account ID": state.business,
              "Test recipient (verify in Meta)": state.recipient,
              "General automatic notifications": "Disabled",
              "Last successful API request": state.lastSuccess || "None",
              "Last error": state.lastError || "None",
            }).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-slate-50 p-3">
                <dt className="font-semibold">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-red-700">{state.issue}</p>
        </>
      )}
      <p>
        Send Test Message uses hello_world (en_US) for the verified recipient.
        Test Connection reads the sender number without sending a message.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className={button}
          disabled={disabled}
          onClick={() => run("test", "")}
        >
          Test Connection
        </button>
        <button
          className="btn-primary disabled:opacity-50"
          disabled={disabled}
          onClick={() => run("test", "Test message")}
        >
          Send Test Message
        </button>
        <button className={button} disabled={busy} onClick={() => run()}>
          Refresh Status
        </button>
        <button
          className={button}
          disabled={busy}
          onClick={() => run("history")}
        >
          View Message History
        </button>
      </div>
      <p role="status" className="break-all font-semibold">
        {busy ? "Checking…" : notice}
      </p>
      {history && (
        <div>
          <h3 className="font-bold">
            Recent tests · current server session only
          </h3>
          {!history.length && "No tests yet."}
          {history.map((h) => (
            <p key={h.time} className="break-all border-b py-2">
              {h.time} · {h.event} · {h.status} {h.id || h.error}
            </p>
          ))}
        </div>
      )}
      <EmergencyTextEditor />
      <h3 className="text-lg font-bold">Development Testing</h3>
      <select
        aria-label="Notification simulation"
        className="max-w-full rounded-lg border p-2"
        value={event}
        onChange={(e) => choose(e.target.value as keyof typeof previews)}
      >
        {Object.keys(previews).map((k) => (
          <option key={k} value={k}>
            Test {k.toLowerCase()}
          </option>
        ))}
      </select>
      <blockquote className="rounded-xl bg-teal-50 p-4">
        {previews[event]}
      </blockquote>
      <p>
        This synthetic preview stays here. Sending a simulation sends only the
        generic hello_world template.
      </p>
      <button
        className={button}
        disabled={disabled}
        onClick={() => run("test", event)}
      >
        Send simulation (hello_world)
      </button>
    </div>
  );
}

function EmergencyTextEditor() {
  const [draft, set] = useState(defaultEmergencyText);
  const [loaded, ready] = useState(false);
  const [busy, start] = useState(false);
  const [notice, tell] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    let active = true;
    request("wording")
      .then((data) => {
        if (active) {
          set(data.wording);
          ready(true);
        }
      })
      .catch(() => {
        if (active)
          tell(
            "Saving is unavailable. Check the emergency text migration and reload.",
          );
      });
    return () => {
      active = false;
    };
  }, []);
  const issue = wordingError(draft);
  function insert(value: string) {
    const el = field.current;
    if (!el) return;
    const pos = el.selectionStart;
    set(draft.slice(0, pos) + value + draft.slice(el.selectionEnd));
    tell("");
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(pos + value.length, pos + value.length);
    });
  }
  async function save() {
    start(true);
    tell("");
    try {
      const r = await fetch("/api/admin/whatsapp/wording", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wording: draft }),
      });
      if (!r.ok) throw Error();
      tell("Saved for automatic dummy bookings. No message sent.");
    } catch {
      tell(
        "Could not save. Check your session and the emergency text migration.",
      );
    } finally {
      start(false);
    }
  }
  return (
    <section className="space-y-3 border-y py-5">
      <h3 className="text-lg font-bold">Emergency booking text</h3>
      <p>
        Automatic Admin test bookings use this wording. Include no patient
        details, credentials or personal contact information.
      </p>
      <p className="rounded-xl bg-amber-50 p-3 text-amber-950">
        Before testing, send a WhatsApp message from the verified recipient to
        the Meta sender. Free-form text requires a reply window within 24 hours
        of the recipient’s last message. Sending hello_world alone does not open
        the window.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="emergency-wording" className="font-semibold">
            Notification wording
          </label>
          <textarea
            ref={field}
            id="emergency-wording"
            rows={12}
            maxLength={2000}
            disabled={!loaded || busy}
            className="w-full rounded-xl border border-slate-300 p-3"
            value={draft}
            onChange={(e) => {
              set(e.target.value);
              tell("");
            }}
          />
          <div className="flex flex-wrap gap-2">
            {placeholders.map((k) => (
              <button
                type="button"
                key={k}
                disabled={!loaded || busy}
                className={button}
                onClick={() => insert("{" + k + "}")}
              >
                {"{" + k + "}"}
              </button>
            ))}
          </div>
        </div>
        <div className="min-w-0 rounded-xl bg-teal-50 p-4">
          <h4 className="mb-3 font-bold text-teal-900">
            Preview · sample booking · IST
          </h4>
          <p className="whitespace-pre-wrap break-words rounded-xl bg-white p-3">
            {renderEmergencyText(
              draft,
              "EMG-1234567890ABCDEF1234567890ABCDEF",
              "2026-12-26T15:05:00Z",
            )
              .split(/(\*[^*\n]+\*)/g)
              .map((part, i) =>
                i % 2 ? <strong key={i}>{part.slice(1, -1)}</strong> : part,
              )}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-primary disabled:opacity-50"
          disabled={!loaded || busy || !!issue}
          onClick={save}
        >
          {busy ? "Saving…" : "Save wording"}
        </button>
        <button
          type="button"
          className={button}
          disabled={!loaded || busy}
          onClick={() => {
            set(defaultEmergencyText);
            tell("Default restored in the editor. Save to apply.");
          }}
        >
          Restore default
        </button>
      </div>
      <p role="status">
        {issue || notice || (!loaded ? "Loading wording…" : "")}
      </p>
    </section>
  );
}
