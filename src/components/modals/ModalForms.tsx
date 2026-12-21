"use client";
import EnquiryFallback from "@/components/ui/EnquiryFallback";

import { useEnquiry } from "@/lib/enquiry";
import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { useSite } from "@/lib/site-context";
function ModalHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 pr-8">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-700">
        {eyebrow}
      </p>
      <h2
        id="modal-heading"
        className="text-2xl font-bold tracking-tight text-slate-900"
      >
        {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

const inputClass = "form-control";

export function AdmissionForm() {
  const { HOSPITAL_CONFIG, publicOnly } = useSite();
  const { pending, error, enquire } = useEnquiry();
  const [submitted, setSubmitted] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(await enquire("Admission", new FormData(event.currentTarget))))
      return;
    setSubmitted(true);
  }
  if (publicOnly) return <EnquiryFallback title="Admission enquiry" />;
  if (submitted)
    return (
      <SuccessMessage
        title="Enquiry received"
        detail={`Your enquiry has been saved. For urgent help, call ${HOSPITAL_CONFIG.emergencyDisplay}.`}
      />
    );
  return (
    <>
      <ModalHeading
        eyebrow="Admissions"
        title="How can we help?"
        description="Request a call from our admissions team for planned care. For emergencies, call the hospital directly."
      />
      <form className="space-y-4" onSubmit={submit}>
        <label className="form-label">
          Patient or attendant name
          <input
            className={inputClass}
            name="name"
            autoComplete="name"
            required
          />
        </label>
        <label className="form-label">
          Contact number
          <input
            className={inputClass}
            name="phone"
            type="tel"
            inputMode="tel"
            maxLength={20}
            required
          />
        </label>
        <label className="form-label">
          Enquiry type
          <select className={inputClass} name="type" required>
            <option value="">Choose one</option>
            <option>Planned admission</option>
            <option>Emergency admission</option>
            <option>General enquiry</option>
          </select>
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? "Sending…" : "Request a call"}
        </button>
        <a
          className="block text-center text-sm font-semibold text-red-600"
          href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}
        >
          For emergencies, call {HOSPITAL_CONFIG.emergencyDisplay}
        </a>
        <p className="text-center text-xs text-slate-500">
          Requests go to the hospital enquiries inbox. Do not include clinical
          details.
        </p>
      </form>
    </>
  );
}

function SuccessMessage({ title, detail }: { title: string; detail: string }) {
  return (
    <div role="status" className="py-5 text-center">
      <CheckCircle2 className="mx-auto mb-4 text-brand-700" size={48} />
      <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-700">
        Thank you
      </p>
      <h2 id="modal-heading" className="text-2xl font-bold text-slate-900">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">{detail}</p>
    </div>
  );
}

export function FertilityForm({ preview }: { preview: boolean }) {
  const { pending, error, enquire } = useEnquiry();
  const [reference, setReference] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview || pending) return;
    setReference(await enquire("IVFConsultation", new FormData(event.currentTarget)));
  }
  if (reference) return <div role="status">
    <ModalHeading eyebrow="IVF & Fertility Care" title="Consultation request received"
      description="The hospital will contact you to arrange a visit. Please wait for confirmation before visiting." />
    <p>Reference <strong>{reference}</strong></p>
  </div>;
  return <>
    <ModalHeading eyebrow="IVF & Fertility Care" title="Request a consultation"
      description="Leave your contact details so Fatma Hospital can call you to arrange a consultation. Please do not enter medical details." />
    <form className="space-y-4" onSubmit={submit}>
      <label className="form-label">Name<input className={inputClass} name="name" autoComplete="name" maxLength={120} required /></label>
      <label className="form-label">Mobile number<input className={inputClass} name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required /></label>
      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input type="checkbox" name="consent" className="mt-1" required />
        I agree to Fatma Hospital using my details to contact me about this consultation.
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {preview && <p className="text-sm text-teal-800">Private preview. Requests cannot be sent here.</p>}
      <button className="btn-primary w-full" disabled={pending || preview}>{pending ? "Sending…" : "Request a call"}</button>
    </form>
  </>;
}
