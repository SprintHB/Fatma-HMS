"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useHindi } from "@/lib/useHindi";
import { CircleCheck, Phone, Siren } from "lucide-react";
import { emergencyDummy, emergencyFields, emergencyService } from "@/lib/emergency";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "./HmsModals";

const emergencyStyle =
  "items-center justify-center bg-red-600 font-bold text-white transition-colors hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700";
const red = emergencyStyle +
  " inline-flex min-h-12 gap-2 rounded-xl px-4 py-3 text-center active:scale-[0.98] disabled:opacity-60";
const compactRed = emergencyStyle +
  " inline-flex min-h-11 gap-1.5 rounded-xl px-2 py-2 text-xs min-[1440px]:px-3 min-[1440px]:text-base";
const circleRed = emergencyStyle +
  " emergency-glow group relative flex shrink-0 rounded-full";
export function EmergencyButton({
  className = "",
  compact = false,
  circle = false,
  onOpen,
}: {
  className?: string;
  compact?: boolean;
  circle?: boolean;
  onOpen?: () => void;
}) {
  const [hi] = useHindi();
  const { openModal } = useHmsModals();
  const label = hi
    ? "आपातकालीन बुकिंग"
    : "Emergency Booking";
  const iconOnly = circle;
  return (
    <button
      type="button"
      className={`${circle ? circleRed : compact ? compactRed : red} ${className}`}
      lang={hi ? "hi" : "en"}
      aria-haspopup="dialog"
      aria-label={compact || circle ? label : undefined}
      title={circle ? label : undefined}
      onClick={() => {
        openModal("emergency");
        onOpen?.();
      }}
    >
      <Siren className="shrink-0" size={iconOnly ? 21 : compact ? 16 : 19} aria-hidden />
      {!iconOnly && label}
      {circle && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-14 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {label}
        </span>
      )}
    </button>
  );
}

export function EmergencyForm({ onClose, adminTest = false }: { onClose: () => void; adminTest?: boolean }) {
  const { HOSPITAL_CONFIG, SPECIALITIES } = useSite();
  const section = SPECIALITIES.find(({ id }) => id === emergencyService);
  const phone = HOSPITAL_CONFIG.emergencyPhone;
  const callable = /^\+?[0-9]{8,15}$/.test(phone || "");
  const [hi, setHi] = useHindi();
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const [busy, setBusy] = useState(false);
  const [reference, save] = useState("");
  const [possibleDuplicate, setPossibleDuplicate] = useState(false);
  const [error, fail] = useState("");
  const retry = useRef<{ key: string; payload: string } | null>(null);
  const [openedKey] = useState(() => crypto.randomUUID());
  const pending = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [attempt, increment] = useState(0);
  const [allowed, allow] = useState(false);
  const [testing, test] = useState(adminTest);
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !["localhost","127.0.0.1"].includes(location.hostname)) return;
    void fetch("/api/admin/emergency/alerts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "capability" }),
    }).then(r => r.ok ? r.json() : null).then(r => allow(r?.enabled === true)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!attempt) return;
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (invalid ?? feedback.current)?.focus();
  }, [attempt]);
  const messages: Record<string, string> = {
    name: t("Enter the patient’s name using letters.", "मरीज का नाम अक्षरों में लिखें।"),
    age: t("Enter completed years from 0 to 120.", "पूरे हुए वर्ष 0 से 120 के बीच लिखें।"),
    phone: t("Enter a valid Indian mobile number.", "सही भारतीय मोबाइल नंबर लिखें।"),
    problem: t("Briefly describe the condition.", "मरीज की स्थिति संक्षेप में लिखें।"),
    failed: t(
      "We could not confirm your request. Your details remain here if you want to retry.",
      "आपके अनुरोध की पुष्टि नहीं हो सकी। फिर से प्रयास करने के लिए आपके विवरण यहाँ सुरक्षित हैं।",
    ),
    preview: t("Preview only. No request was recorded.", "यह केवल पूर्वावलोकन है। अनुरोध दर्ज नहीं हुआ।"),
  };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending.current) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const { invalid, data } = emergencyFields(body);
    if (invalid) {
      fail(invalid);
      increment((i) => i + 1);
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      const payload = JSON.stringify({ ...data, testing });
      if (retry.current?.payload !== payload)
        retry.current = { payload, key: retry.current ? crypto.randomUUID() : openedKey };
      const response = await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...body,
          idempotency_key: retry.current.key,
          key: retry.current.key,
          alertTest: testing || undefined,
        }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      if (result.simulated) fail("preview");
      else if (response.ok && result.success === true && /^EMG-[A-F0-9]{32}$/.test(result.referenceNumber)) {
        fail("");
        setPossibleDuplicate(result.possibleDuplicate === true);
        save(result.referenceNumber);
      } else fail("failed");
    } catch {
      fail("failed");
    } finally {
      pending.current = false;
      setBusy(false);
      increment((i) => i + 1);
    }
  }
  const callLabel = t("Call Emergency Department", "आपातकालीन विभाग को कॉल करें");
  return (
    <div className="space-y-3 text-sm" lang={hi ? "hi" : "en"}>
      <div className="flex flex-wrap items-center gap-2 pr-9">
        {!reference && (
          <h2 id="modal-heading" className="flex items-center gap-2 text-lg font-extrabold leading-tight text-red-800">
            <Siren size={22} aria-hidden className="shrink-0" />
            {t("Emergency Booking", "आपातकालीन बुकिंग")}
          </h2>
        )}
        <div className="flex rounded-full bg-slate-100 p-0.5 sm:ml-auto">
          {["English", "हिन्दी"].map((label, i) => (
            <button key={label} type="button" aria-pressed={hi === !!i} onClick={() => setHi(!!i)}
              className="min-h-9 rounded-full px-3 text-xs font-bold aria-pressed:bg-teal-800 aria-pressed:text-white">
              {label}
            </button>
          ))}
        </div>
      </div>
      {reference ? (
        <div ref={feedback} tabIndex={-1} role="status" className="space-y-3 text-center outline-none">
          <CircleCheck size={44} aria-hidden className="mx-auto text-emerald-600" />
          <h2 id="modal-heading" className="text-xl font-extrabold text-slate-900">
            {t("Request Sent Successfully!", "अनुरोध सफलतापूर्वक भेजा गया!")}
          </h2>
          <p>{t("Your emergency request has been sent successfully.", "आपका आपातकालीन अनुरोध सफलतापूर्वक भेजा गया है।")}</p>
          <p className="break-all text-xs text-slate-600">{t("Reference", "अनुरोध संख्या")} · {reference}</p>
          <p className="font-medium">{t("For urgent help, call now. Don’t wait for an online response.", "तुरंत मदद के लिए अभी कॉल करें। ऑनलाइन जवाब का इंतज़ार न करें।")}</p>
          {possibleDuplicate && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 font-bold text-amber-950" role="alert">
              {t(
                "A similar recent request was also received. For urgent assistance, call 9297933313 immediately.",
                "ऐसा ही एक अनुरोध हाल ही में मिला है। तत्काल सहायता के लिए 9297933313 पर तुरंत कॉल करें।",
              )}
            </p>
          )}
          {callable ? (
            <>
              <p className="text-2xl font-extrabold text-red-700">{phone}</p>
              <a className={red + " w-full"} href={"tel:" + phone}>
                <Phone size={18} aria-hidden />{callLabel}
              </a>
            </>
          ) : <p>{t("Hospital number unavailable. Seek urgent help locally.", "अस्पताल का नंबर उपलब्ध नहीं है। तुरंत स्थानीय आपातकालीन सहायता लें।")}</p>}
          {section && (
            <a href={"/specialities#" + section.id} onClick={onClose}
              className="flex min-h-11 items-center justify-center rounded-xl border border-red-600 font-bold text-red-700 hover:bg-red-50">
              {t("Visit Emergency Section", "आपातकालीन विभाग देखें")}
            </a>
          )}
          <button type="button" onClick={onClose} className="min-h-11 px-5 font-bold text-slate-700">
            {t("Close", "बंद करें")}
          </button>
        </div>
      ) : (
        <form ref={form} noValidate autoComplete="off" onSubmit={submit} className="space-y-3">
          {adminTest && <p className="rounded-xl bg-amber-50 p-3 font-semibold text-amber-950">
            Training only. Submitting creates a desk entry, triggers the siren and requests a custom WhatsApp alert. Check Review → WhatsApp notifications for the result.
          </p>}
          {allowed && !adminTest && <label className="flex gap-2 rounded-xl bg-amber-50 p-3 font-semibold text-amber-950">
            <input type="checkbox" checked={testing} disabled={busy} onChange={e => test(e.target.checked)} />
            Admin test · Save a dummy booking, trigger desk alerts and send the custom WhatsApp alert to the verified contact.
          </label>}
          {error && (
            <div ref={feedback} tabIndex={-1} id="emergency-error" role="alert" className="font-medium text-red-800">
              {messages[error]}{" "}
              {callable && (error === "failed" || error === "preview") && (
                <a className="font-bold underline" href={"tel:" + phone}>{callLabel}</a>
              )}
            </div>
          )}
          <fieldset hidden={testing} disabled={busy || testing} className={testing ? "hidden" : "grid min-w-0 grid-cols-[minmax(0,3fr)_minmax(0,7fr)] gap-3"}>
            {[
              ["name", t("Name", "नाम")],
              ["age", t("Age", "उम्र")],
              ["phone", t("Mobile Number", "मोबाइल नंबर")],
              ["problem", t("Problem Description", "समस्या का विवरण")],
            ].map(([name, label]) => {
              const props = {
                name,
                required: true,
                autoComplete: "off",
                className: "form-control !mt-1 !min-h-11 !py-2",
                "aria-invalid": error === name,
                "aria-describedby": error === name ? "emergency-error" : undefined,
              };
              return (
                <label key={name} className={"form-label min-w-0 " + (name === "name" || name === "problem" ? "col-span-2" : "")}>
                  {label}
                  {name === "problem" ? (
                    <textarea {...props} rows={2} maxLength={1000} />
                  ) : (
                    <input {...props} type={name === "phone" ? "tel" : "text"}
                      inputMode={name === "age" ? "numeric" : undefined}
                      maxLength={name === "name" ? 100 : name === "age" ? 3 : 22} />
                  )}
                </label>
              );
            })}
          </fieldset>
          {testing && <div className="rounded-xl border p-3">
            {Object.entries(emergencyDummy).map(([key,value]) => <p key={key}>
              <input type="hidden" name={key} value={value} />{value}
            </p>)}
          </div>}
          <p className="text-xs text-slate-600">
            {t("By submitting, you allow authorized hospital staff to use these details to contact you.", "भेजने पर आप अस्पताल के अधिकृत कर्मचारियों को इन विवरणों से आपसे संपर्क करने की अनुमति देते हैं।")}
          </p>
          <button disabled={busy} className={red + " w-full"}>
            {testing ? (busy ? "Submitting…" : "Submit dummy booking") : <>
            {busy ? t("Submitting…", "भेज रहे हैं…") : t("Submit Emergency Request", "आपातकालीन अनुरोध भेजें")}
            </>}
          </button>
        </form>
      )}
    </div>
  );
}
