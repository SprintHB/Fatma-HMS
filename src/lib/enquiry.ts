"use client";

import { useRef, useState } from "react";
import { useSite } from "./site-context";

export function useEnquiry() {
  const { HOSPITAL_CONFIG } = useSite();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const idempotencyKey = useRef(crypto.randomUUID());
  const lastSubmission = useRef("");

  async function enquire(source: string, data: FormData): Promise<string> {
    if (pending) return "";
    const phone = String(data.get("phone") || data.get("mobile") || "").trim();
    if (!String(data.get("name") || "").trim()) {
      setError("Please enter your name.");
      return "";
    }
    if (!/^\+?[0-9 ()-]{7,20}$/.test(phone) || phone.replace(/\D/g, "").length < 7) {
      setError("Please enter a valid phone number including the area code if needed.");
      return "";
    }
    data.set("source", source);
    const fingerprint = JSON.stringify(Array.from(data.entries()));
    if (lastSubmission.current && lastSubmission.current !== fingerprint)
      idempotencyKey.current = crypto.randomUUID();
    lastSubmission.current = fingerprint;
    data.set("idempotency_key", idempotencyKey.current);
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/enquiry", { method: "POST", body: data });
      if (res.status === 201) {
        const data = (await res.json()) as { id?: string; reference_code?: string };
        const reference = data.reference_code || data.id;
        if (typeof reference === "string" && reference.startsWith("FH-")) {
          idempotencyKey.current = crypto.randomUUID();
          lastSubmission.current = "";
          return reference;
        }
      }
    } catch {
      // A lost response cannot confirm whether the request was saved.
    } finally {
      setPending(false);
    }
    setError(`We couldn’t confirm your request. Please call the hospital on ${HOSPITAL_CONFIG.helplineDisplay} for help.`);
    return "";
  }

  return { pending, error, setError, enquire };
}
