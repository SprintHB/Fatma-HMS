"use client";
import EnquiryFallback from "@/components/ui/EnquiryFallback";
import { selectChatTopic } from "@/lib/useWhatsApp";
import { useEnquiry } from "@/lib/enquiry";
import { useState, useMemo, type FormEvent } from "react";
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

export function AppointmentForm({
  packageName,
  initialDoctor,
  onClose,
}: {
  packageName: string;
  initialDoctor: string;
  onClose: () => void;
}) {
  const { departments, DOCTORS: profiles, HOSPITAL_CONFIG, publicOnly } = useSite();
  const DOCTORS = useMemo(() => profiles.filter(d => d.onlineBooking), [profiles]);
  const initialDepartment =
    DOCTORS.find((doctor) => doctor.id === initialDoctor)?.departmentId ?? "";
  const [department, setDepartment] = useState(initialDepartment);
  const [doctor, setDoctor] = useState(initialDoctor);
  const [token, setToken] = useState("");
  const { pending, error, setError, enquire } = useEnquiry();
  const filteredDoctors = useMemo(
    () =>
      DOCTORS.filter((item) => !department || item.departmentId === department),
    [department, DOCTORS],
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (!formData.get("doctor")) {
      setError("Please choose a doctor to continue.");
      return;
    }
    setError("");
    const id = await enquire("Appointment", formData);
    if (!id) return;
    setToken(id);
  }

  if (publicOnly || !DOCTORS.length) return <EnquiryFallback title="Book an appointment" />;
  if (token) {
    const selected = DOCTORS.find((item) => item.id === doctor);
    return (
      <div role="status" className="py-5 text-center">
        <CheckCircle2 className="mx-auto mb-4 text-brand-700" size={48} />
        <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-700">
          Request received
        </p>
        <h2 id="modal-heading" className="text-2xl font-bold text-slate-900">
          Your appointment request is in
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Please wait for hospital confirmation before visiting.
        </p>
        <div className="my-6 rounded-xl bg-slate-50 p-4 text-left text-sm">
          <p className="flex flex-wrap justify-between gap-x-3">
            <span className="text-slate-500">Reference token</span>
            <strong className="text-brand-700">{token}</strong>
          </p>
          <p className="mt-3 flex flex-wrap justify-between gap-x-3">
            <span className="text-slate-500">Doctor</span>
            <strong>{selected?.name}</strong>
          </p>
          <p className="mt-3 flex flex-wrap justify-between gap-x-3">
            <span className="text-slate-500">Hospital</span>
            <strong>{HOSPITAL_CONFIG.name}</strong>
          </p>
        </div>
        <button type="button" className="btn-primary w-full" onClick={onClose}>
          Done
        </button>
      </div>
    );
  }

  return (
    <>
      <ModalHeading
        eyebrow={packageName || "Outpatient care"}
        title="Book an appointment"
        description="Request your preferred time. Please wait for confirmation before visiting."
      />
      <form className="space-y-4" onSubmit={submit}>
        {packageName && <input type="hidden" name="package" value={packageName} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="form-label">
            Department
            <select
              className={inputClass}
              name="department"
              value={department}
              onChange={(event) => {
                setDepartment(event.target.value);
                setDoctor("");
                selectChatTopic("opd");
              }}
              required
            >
              <option value="">Select department</option>
              {departments.filter(item => DOCTORS.some(d => d.departmentId === item.id)).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Doctor
            <select
              className={inputClass}
              name="doctor"
              value={doctor}
              onChange={(event) => {
                const doctorId = event.target.value;
                setDoctor(doctorId);
                selectChatTopic(doctorId ? { doctorId } : "opd");
              }}
              required
            >
              <option value="">Select doctor</option>
              {filteredDoctors.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="form-label">
            Preferred date
            <input
              className={inputClass}
              name="date"
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              required
            />
          </label>
          <label className="form-label">
            Preferred time
            <select className={inputClass} name="time" required>
              <option value="">Choose a slot</option>
              <option>Morning · 9 am – 12 pm</option>
              <option>Afternoon · 12 pm – 4 pm</option>
              <option>Evening · 4 pm – 8 pm</option>
            </select>
          </label>
        </div>
        <label className="form-label">
          Patient name
          <input
            className={inputClass}
            name="name"
            autoComplete="name"
            placeholder="Full name"
            required
          />
        </label>
        <label className="form-label">
          Mobile number
          <input
            className={inputClass}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            placeholder="+91 00000 00000"
            required
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? "Sending…" : "Request appointment"}
        </button>
        <p className="text-center text-xs text-slate-500">
          Requests go to the hospital enquiries inbox. Do not include clinical
          details.
        </p>
      </form>
    </>
  );
}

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
