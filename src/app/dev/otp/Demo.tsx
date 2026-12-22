"use client";
import { useState, useEffect } from "react";
import { mobile } from "@/lib/requests";
export default function Demo() {
  const [hi, change] = useState(false),
    [number, setNumber] = useState(""),
    [code, setCode] = useState(""),
    [input, setInput] = useState(""),
    [count, tick] = useState(0),
    [status, set] = useState("");
  const t = (a: string, b: string) => (hi ? b : a);
  useEffect(() => {
    if (count) {
      const timer = setTimeout(() => tick(count - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [count]);
  function request() {
    if (!mobile(number)) {
      set("phone");
      return;
    }
    setCode(String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)));
    setInput("");
    tick(30);
    set("");
  }
  return (
    <main
      className="mx-auto my-16 max-w-md space-y-5 rounded-2xl border bg-white p-6"
      lang={hi ? "hi" : "en"}
    >
      <button onClick={() => change(!hi)}>English / हिन्दी</button>
      <h1 className="text-2xl font-bold">{t("Local OTP demo", "स्थानीय ओटीपी डेमो")}</h1>
      <p>
        {t(
          "Use a synthetic number. No message, login or patient access.",
          "काल्पनिक नंबर डालें। कोई संदेश, लॉगिन या मरीज़ रिकॉर्ड उपलब्ध नहीं है।",
        )}
      </p>
      <label className="block">
        {t("Mobile number", "मोबाइल नंबर")}
        <input
          className="form-control"
          type="tel"
          value={number}
          onChange={(e) => {
            setNumber(e.target.value);
            setCode("");
            set("");
            setInput("");
          }}
        />
      </label>
      <button className="btn-primary" disabled={count > 0} onClick={request}>
        {count ? t("Resend in ", "फिर भेजें ") + count + " s" : t("Request OTP", "ओटीपी माँगें")}
      </button>
      {code && (
        <>
          <p>
            {t("Simulated code", "डेमो कोड")} {code}
          </p>
          <label className="block">
            {t("Enter OTP", "ओटीपी भरें")}
            <input
              className="form-control"
              autoComplete="off"
              inputMode="numeric"
              maxLength={6}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
          <button
            className="btn-primary"
            onClick={() => {
              if (input === code) {
                set("ok");
                setCode("");
                setInput("");
              } else set("bad");
            }}
          >
            {t("Verify", "सत्यापित करें")}
          </button>
        </>
      )}
      <p role="status">
        {status === "ok"
          ? t("Demo verified. No session created.", "डेमो सफल। कोई सत्र नहीं बना।")
          : status === "bad"
            ? t("Incorrect code", "गलत कोड")
            : status === "phone"
              ? t("Enter a valid Indian mobile number", "सही भारतीय मोबाइल नंबर भरें")
              : ""}
      </p>
    </main>
  );
}
