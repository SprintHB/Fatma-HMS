"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, GraduationCap, Loader2, Send } from "lucide-react";
import {
  validatePartnerEnquiryInput,
  type PartnerFieldKey,
} from "@/lib/partnerEnquiries";

export default function PartnerEnquiryModal({ onClose }: { onClose: () => void }) {
  const [instituteName, setInstituteName] = useState("");
  const [contactPersonName, setContactPersonName] = useState("");
  const [contactDesignation, setContactDesignation] = useState("");
  const [officialPhone, setOfficialPhone] = useState("");
  const [officialEmail, setOfficialEmail] = useState("");
  const [instituteAddress, setInstituteAddress] = useState("");
  const [officialWebsite, setOfficialWebsite] = useState("");
  const [placementCellPhone, setPlacementCellPhone] = useState("");
  const [tpoName, setTpoName] = useState("");
  const [dpdpConsent, setDpdpConsent] = useState(false);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PartnerFieldKey, string>>>({});
  const [submittedRef, setSubmittedRef] = useState("");
  const [submittedInstitute, setSubmittedInstitute] = useState("");

  function clearFieldError(key: PartnerFieldKey) {
    if (fieldErrors[key]) {
      setFieldErrors(prev => ({ ...prev, [key]: undefined }));
    }
    if (error) setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const payload = {
      institute_name: instituteName,
      contact_person_name: contactPersonName,
      contact_designation: contactDesignation,
      official_phone: officialPhone,
      official_email: officialEmail,
      institute_address: instituteAddress,
      official_website: officialWebsite,
      placement_cell_phone: placementCellPhone,
      tpo_name: tpoName,
      dpdp_consent: dpdpConsent,
    };

    const validation = validatePartnerEnquiryInput(payload);
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setError(validation.error);
      return;
    }

    setPending(true);
    setError("");
    setFieldErrors({});

    try {
      const response = await fetch("/api/partner-enquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const result = (await response.json().catch(() => ({}))) as {
        reference_code?: string;
        error?: string;
        fieldErrors?: Partial<Record<PartnerFieldKey, string>>;
      };

      if (!response.ok) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        throw new Error(result.error || "Could not submit your partnership request.");
      }

      if (!result.reference_code) {
        throw new Error("Could not confirm your partnership reference. Please try again.");
      }

      setSubmittedRef(result.reference_code);
      setSubmittedInstitute(validation.data.institute_name);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We could not submit your partnership request. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  if (submittedRef) {
    return (
      <div className="space-y-5 p-6 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 size={24} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F766E]">
              PARTNERSHIP REQUEST RECEIVED
            </p>
            <h2 id="modal-heading" className="mt-1 font-display text-xl font-extrabold text-[#0F172A]">
              Thank you for reaching out
            </h2>
          </div>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-[#F8FAFC] p-4 text-sm text-[#0F172A]">
          <p className="text-slate-600">
            Your placement partnership enquiry for{" "}
            <strong className="text-[#0F172A]">{submittedInstitute}</strong> has been logged with
            our HR &amp; Academic Coordination team.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Reference ID
            </span>
            <span className="font-mono text-sm font-extrabold text-[#0F766E]">{submittedRef}</span>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0F766E] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59]"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-7">
      <div className="pr-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F766E]">
          <GraduationCap size={13} aria-hidden="true" />
          Campus Placement Partnership
        </span>
        <h2 id="modal-heading" className="mt-2.5 font-display text-2xl font-extrabold text-[#0F172A]">
          Partner With Fatma Hospital
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          For colleges and institutes interested in campus placement drives.
        </p>
      </div>

      <form noValidate onSubmit={e => void handleSubmit(e)} className="mt-5 space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-[#DC2626]"
          >
            {error}
          </p>
        )}

        <fieldset disabled={pending} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="ptr-institute-name" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Institute Name *
            </label>
            <input
              id="ptr-institute-name"
              type="text"
              required
              maxLength={200}
              value={instituteName}
              onChange={e => {
                setInstituteName(e.target.value);
                clearFieldError("institute_name");
              }}
              placeholder="e.g., Purnea Institute of Nursing & Paramedical Sciences"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.institute_name && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.institute_name}</p>
            )}
          </div>

          <div>
            <label htmlFor="ptr-contact-name" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Your Full Name *
            </label>
            <input
              id="ptr-contact-name"
              type="text"
              required
              maxLength={120}
              value={contactPersonName}
              onChange={e => {
                setContactPersonName(e.target.value);
                clearFieldError("contact_person_name");
              }}
              placeholder="Full name"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.contact_person_name && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.contact_person_name}</p>
            )}
          </div>

          <div>
            <label htmlFor="ptr-designation" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Your Designation *
            </label>
            <input
              id="ptr-designation"
              type="text"
              required
              maxLength={120}
              value={contactDesignation}
              onChange={e => {
                setContactDesignation(e.target.value);
                clearFieldError("contact_designation");
              }}
              placeholder="e.g., Principal, HOD, Coordinator"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.contact_designation && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.contact_designation}</p>
            )}
          </div>

          <div>
            <label htmlFor="ptr-official-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Official Contact No. *
            </label>
            <input
              id="ptr-official-phone"
              type="tel"
              inputMode="tel"
              required
              maxLength={20}
              value={officialPhone}
              onChange={e => {
                setOfficialPhone(e.target.value);
                clearFieldError("official_phone");
              }}
              placeholder="10-digit mobile or STD landline"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.official_phone && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.official_phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="ptr-official-email" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Official Email *
            </label>
            <input
              id="ptr-official-email"
              type="email"
              required
              maxLength={160}
              value={officialEmail}
              onChange={e => {
                setOfficialEmail(e.target.value);
                clearFieldError("official_email");
              }}
              placeholder="placement@institute.edu.in"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.official_email && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.official_email}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ptr-address" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Official Institute Address *
            </label>
            <textarea
              id="ptr-address"
              rows={2}
              required
              maxLength={400}
              value={instituteAddress}
              onChange={e => {
                setInstituteAddress(e.target.value);
                clearFieldError("institute_address");
              }}
              placeholder="Campus street address, city, state, and PIN code"
              className="mt-1 block w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.institute_address && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.institute_address}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ptr-website" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Official Website (Optional)
            </label>
            <input
              id="ptr-website"
              type="url"
              maxLength={300}
              value={officialWebsite}
              onChange={e => {
                setOfficialWebsite(e.target.value);
                clearFieldError("official_website");
              }}
              placeholder="https://www.yourinstitute.edu.in"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.official_website && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.official_website}</p>
            )}
          </div>

          <div>
            <label htmlFor="ptr-placement-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Placement Cell Contact No. *
            </label>
            <input
              id="ptr-placement-phone"
              type="tel"
              inputMode="tel"
              required
              maxLength={20}
              value={placementCellPhone}
              onChange={e => {
                setPlacementCellPhone(e.target.value);
                clearFieldError("placement_cell_phone");
              }}
              placeholder="10-digit mobile or STD landline"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.placement_cell_phone && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.placement_cell_phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="ptr-tpo-name" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              TPO Name *
            </label>
            <input
              id="ptr-tpo-name"
              type="text"
              required
              maxLength={120}
              value={tpoName}
              onChange={e => {
                setTpoName(e.target.value);
                clearFieldError("tpo_name");
              }}
              placeholder="Training & Placement Officer"
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {fieldErrors.tpo_name && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.tpo_name}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs leading-5 text-slate-700">
              <input
                type="checkbox"
                checked={dpdpConsent}
                onChange={e => {
                  setDpdpConsent(e.target.checked);
                  clearFieldError("dpdp_consent");
                }}
                className="mt-0.5 size-4 shrink-0 accent-[#0F766E]"
              />
              <span>
                I consent to Fatma Hospital contacting our institute regarding placement drive
                partnerships.
              </span>
            </label>
            {fieldErrors.dpdp_consent && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{fieldErrors.dpdp_consent}</p>
            )}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59] disabled:opacity-65"
          >
            {pending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Submitting...
              </>
            ) : (
              <>
                <Send size={15} aria-hidden="true" />
                Submit Partnership Request
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
