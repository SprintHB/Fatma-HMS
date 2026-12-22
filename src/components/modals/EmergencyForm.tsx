"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Phone, Siren } from "lucide-react";
import { emergencyFields } from "@/lib/emergency";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "./HmsModals";

const red =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-center font-bold text-white transition hover:bg-red-700 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60";
const compactRed =
  "inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2 py-2 text-[10px] font-bold text-red-800 shadow-sm transition hover:bg-red-100 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700";
const circleRed =
  "group relative flex size-12 shrink-0 items-center justify-center rounded-full border border-red-700 bg-red-600 text-white shadow-lg transition hover:bg-red-700 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700";
function useHindi() {
  const [hi, set] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        set(localStorage.getItem("fh-language") === "hi");
      } catch {}
    };
    read();
    window.addEventListener("fh-language", read);
    return () => window.removeEventListener("fh-language", read);
  }, []);
  return [
    hi,
    (value: boolean) => {
      set(value);
      try {
        localStorage.setItem("fh-language", value ? "hi" : "en");
        window.dispatchEvent(new Event("fh-language"));
      } catch {}
    },
  ] as const;
}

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
      <Siren size={iconOnly ? 20 : compact ? 16 : 19} aria-hidden />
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

export function EmergencyForm() {
  const { HOSPITAL_CONFIG } = useSite();
  const phone = HOSPITAL_CONFIG.emergencyPhone;
  const callable = /^\+?[0-9]{8,15}$/.test(phone || "");
  const [hi, setHi] = useHindi();
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const [busy, setBusy] = useState(false);
  const [reference, save] = useState("");
  const [error, fail] = useState("");
  const [length, count] = useState(0);
  const retry = useRef<{ key: string; payload: string } | null>(null);
  const pending = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [attempt, increment] = useState(0);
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
      const payload = JSON.stringify(data);
      if (retry.current?.payload !== payload) retry.current = { payload, key: crypto.randomUUID() };
      const response = await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, key: retry.current.key }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      if (result.simulated) fail("preview");
      else if (response.ok && result.success === true && /^EMG-[A-F0-9]{32}$/.test(result.referenceNumber)) {
        fail("");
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
  const call = callable ? (
    <a className={red + " w-full"} href={"tel:" + phone}>
      <Phone size={18} aria-hidden />
      {t("Call Emergency Now", "अभी आपातकालीन विभाग को कॉल करें")}
    </a>
  ) : (
    <p>
      {t(
        "Hospital number unavailable. Seek urgent help locally.",
        "अस्पताल का नंबर उपलब्ध नहीं है। तुरंत स्थानीय आपातकालीन सहायता लें।",
      )}
    </p>
  );
  const showCallout = !!reference || error === "failed" || error === "preview";
  return (
    <div className="space-y-4 text-sm" lang={hi ? "hi" : "en"}>
      <div className="flex gap-2">
        {["English", "हिन्दी"].map((label, i) => (
          <button
            key={label}
            type="button"
            aria-pressed={hi === !!i}
            onClick={() => setHi(!!i)}
            className="min-h-10 rounded-full border px-4 font-bold aria-pressed:bg-teal-800 aria-pressed:text-white"
          >
            {label}
          </button>
        ))}
      </div>
      <div ref={feedback} tabIndex={-1} className="space-y-3 outline-none">
        <h2 id="modal-heading" className="flex items-center gap-2 text-xl font-extrabold text-red-800">
          <Siren className="shrink-0" aria-hidden />
          {reference
            ? t("Emergency Request Submitted", "आपातकालीन अनुरोध भेज दिया गया है")
            : t("Emergency Booking", "आपातकालीन बुकिंग")}
        </h2>
        {reference ? (
          <div role="status">
            {t(
              "Your emergency request has been recorded for hospital staff review.",
              "अस्पताल के कर्मचारियों की समीक्षा के लिए आपका अनुरोध दर्ज हो गया है।",
            )}
            <p className="mt-2 break-all font-bold">
              {t("Reference", "अनुरोध संख्या")} · {reference}
            </p>
          </div>
        ) : (
          <p>{t("Submit an emergency assistance request.", "आपातकालीन सहायता का अनुरोध भेजें।")}</p>
        )}
        {error && (
          <p id="emergency-error" role="alert" className="font-bold text-red-800">
            {messages[error]}
          </p>
        )}
        {showCallout && (
          <section className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
            <h3 className="text-lg font-bold">{t("Need immediate help?", "तुरंत मदद चाहिए?")}</h3>
            <p>{t(
              reference
                ? "This request does not dispatch an ambulance. Call the emergency department for urgent help."
                : "Call the emergency department for urgent help. Do not wait for a callback.",
              reference
                ? "इस अनुरोध से एम्बुलेंस नहीं भेजी जाती। तुरंत मदद के लिए आपातकालीन विभाग को कॉल करें।"
                : "तुरंत मदद के लिए आपातकालीन विभाग को कॉल करें। वापस कॉल आने का इंतज़ार न करें।",
            )}</p>
            {callable && <strong className="block break-all text-2xl">{phone}</strong>}
            {call}
          </section>
        )}
      </div>
      {reference ? null : (
        <form ref={form} noValidate autoComplete="off" onSubmit={submit} className="space-y-3">
          {!showCallout && <p className="rounded-xl bg-red-50 p-3 font-medium text-red-900">
            {t(
              "Do not delay urgent care to complete this form. For immediate help, ",
              "फ़ॉर्म भरने के लिए इलाज में देरी न करें। तुरंत मदद के लिए ",
            )}
            {callable ? (
              <a className="font-bold underline" href={"tel:" + phone}>
                {t("call the emergency department.", "आपातकालीन विभाग को कॉल करें।")}
              </a>
            ) : (
              t("seek local emergency assistance.", "स्थानीय आपातकालीन सहायता लें।")
            )}
          </p>}
          <fieldset disabled={busy} className="min-w-0 space-y-3">
            {[
              ["name", t("Patient Name", "मरीज का नाम"), t("Enter patient name", "मरीज का नाम लिखें")],
              [
                "age",
                t(
                  "Age in completed years (0 for infants under one)",
                  "उम्र पूरे वर्षों में (एक साल से कम के लिए 0)",
                ),
                t("Enter age", "उम्र लिखें"),
              ],
              [
                "phone",
                t("Mobile Number (+91) · Patient or attendant", "मोबाइल नंबर (+91) · मरीज या परिजन"),
                t("Enter mobile number", "मोबाइल नंबर लिखें"),
              ],
              [
                "problem",
                t("Problem Description", "समस्या का विवरण"),
                t("Briefly describe the patient's condition...", "मरीज की स्थिति संक्षेप में लिखें…"),
              ],
            ].map(([name, label, placeholder]) => {
              const props = {
                name,
                required: true,
                placeholder,
                autoComplete: "off",
                className: "form-control",
                "aria-invalid": error === name,
                "aria-describedby": error === name ? "emergency-error" : undefined,
              };
              return (
                <label key={name} className="form-label">
                  {label}
                  {name === "problem" ? (
                    <>
                      <textarea
                        {...props}
                        rows={3}
                        maxLength={1000}
                        onChange={(e) => count(e.target.value.length)}
                      />
                      <span className="block text-right text-xs">{length}/1000</span>
                    </>
                  ) : (
                    <input
                      {...props}
                      type={name === "phone" ? "tel" : "text"}
                      inputMode={name === "age" ? "numeric" : undefined}
                      maxLength={name === "name" ? 100 : name === "age" ? 3 : 22}
                    />
                  )}
                </label>
              );
            })}
          </fieldset>
          <p className="text-xs text-slate-600">
            {t(
              "By submitting, you agree to share these details securely with authorized hospital staff so they can contact you about this request.",
              "भेजने पर आप सहमति देते हैं कि ये विवरण अस्पताल के अधिकृत कर्मचारियों के साथ सुरक्षित रूप से साझा किए जाएँ ताकि वे इस अनुरोध के बारे में आपसे संपर्क कर सकें।",
            )}
          </p>
          <button disabled={busy} className={red + " w-full"}>
            {busy
              ? t("Submitting…", "भेज रहे हैं…")
              : t("Submit Emergency Request", "आपातकालीन अनुरोध भेजें")}
          </button>
        </form>
      )}
    </div>
  );
}
