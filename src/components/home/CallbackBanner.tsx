"use client";
import EnquiryFallback from "@/components/ui/EnquiryFallback";
import { useEnquiry } from "@/lib/enquiry";

import { FormEvent, useState } from "react";
import { CheckCircle2, PhoneCall } from "lucide-react";
import { useSite } from "@/lib/site-context";

export default function CallbackBanner() {
  const { departments, publicOnly } = useSite();
  const [submitted, setSubmitted] = useState(false);
  const { pending, error, setError, enquire } = useEnquiry();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const phone = String(formData.get("phone") ?? "").trim();
    if (!/^[+0-9 ()-]{7,20}$/.test(phone)) {
      setError("Enter a valid phone number so our team can reach you.");
      return;
    }
    setError("");
    const form=event.currentTarget;
    if (!(await enquire("Callback", formData))) return;
    setSubmitted(true);
    form.reset();
  }

  return (
    <section className="bg-brand-700 section-space">
      <div className="section-wrap">
        <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:gap-12">
          <div className="text-white">
            <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10"><PhoneCall size={21} /></span>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-100">We’re happy to help</p>
            <h2 className="font-display mt-2 text-2xl font-bold leading-tight sm:text-3xl">Request a callback or second opinion</h2>
            {!publicOnly && <p className="mt-3 max-w-md text-sm leading-6 text-teal-50/90">Choose a department and tell us when it’s convenient to call.</p>}
          </div>
          {publicOnly ? <EnquiryFallback /> : submitted ? (
            <div className="flex items-start gap-3 rounded-xl bg-white p-5 text-slate-800 shadow-sm" role="status">
              <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-brand-700" />
              <div><p className="font-bold">Thank you — your request is noted.</p><p className="mt-1 text-sm text-slate-600">Your preferred time has been recorded.</p><button type="button" className="mt-3 text-sm font-bold text-brand-700" onClick={() => setSubmitted(false)}>Send another request</button></div>
            </div>
          ) : (
            <form onSubmit={submit} className="grid grid-cols-1 gap-3.5 rounded-2xl bg-white p-4 shadow-md sm:grid-cols-2 sm:p-5">
              <label className="form-label">Your name<input className="form-control" name="name" autoComplete="name" placeholder="Full name" required /></label>
              <label className="form-label">Phone number<input className="form-control" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 000 000 0000" required aria-describedby={error ? "callback-error" : undefined} /></label>
              <label className="form-label">Department<select className="form-control" name="department" required defaultValue=""><option value="" disabled>Select department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
              <label className="form-label">Preferred time<select className="form-control" name="time" required defaultValue=""><option value="" disabled>Choose a slot</option><option>Morning · 9 am – 12 pm</option><option>Afternoon · 12 pm – 4 pm</option><option>Evening · 4 pm – 8 pm</option></select></label>
              <div className="sm:col-span-2">
                {error && <p id="callback-error" role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
                <button className="btn-primary w-full sm:w-auto" type="submit" disabled={pending} aria-busy={pending}>{pending ? "Sending…" : "Request a callback"} <span aria-hidden="true">→</span></button>
                <p className="mt-2 text-xs text-slate-500">Requests go to the hospital enquiries inbox. Do not include clinical details.</p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
