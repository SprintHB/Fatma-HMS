"use client";
import { enquire } from "@/lib/enquiry";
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
  initialDoctor,
  onClose,
}: {
  initialDoctor: string;
  onClose: () => void;
}) {
  const { departments, DOCTORS, HOSPITAL_CONFIG } = useSite();
  const initialDepartment =
    DOCTORS.find((doctor) => doctor.id === initialDoctor)?.departmentId ?? "";
  const [department, setDepartment] = useState(initialDepartment);
  const [doctor, setDoctor] = useState(initialDoctor);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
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
    if (!id) return setError("Unable to submit request.");
    setToken(id);
  }

  if (token) {
    const selected = DOCTORS.find((item) => item.id === doctor);
    return (
      <div className="py-5 text-center">
        <CheckCircle2 className="mx-auto mb-4 text-brand-700" size={48} />
        <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-700">
          Request received
        </p>
        <h2 id="modal-heading" className="text-2xl font-bold text-slate-900">
          Your appointment request is in
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Our team will call to confirm your preferred time.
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
        eyebrow="Outpatient care"
        title="Book an appointment"
        description="Share a few details and our appointment desk will confirm your visit."
      />
      <form className="space-y-4" onSubmit={submit}>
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
              }}
              required
            >
              <option value="">Select department</option>
              {departments.map((item) => (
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
              onChange={(event) => setDoctor(event.target.value)}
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
            pattern="[+0-9 ()-]{7,20}"
            placeholder="+91 00000 00000"
            required
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" type="submit">
          Request appointment
        </button>
        <p className="text-center text-xs text-slate-500">
          Requests go to the hospital enquiries inbox. Do not include clinical
          details.
        </p>
      </form>
    </>
  );
}

export function ReportsForm() {
  return (
    <>
      <ModalHeading
        eyebrow="Patient access"
        title="Lab reports"
        description="Sign in to view your reports and appointments."
      />
      <a className="btn-primary w-full" href="/patient">
        Patient sign in
      </a>
    </>
  );
}

export function AdmissionForm() {
  const { HOSPITAL_CONFIG } = useSite();
  const [submitted, setSubmitted] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(await enquire("Admission", new FormData(event.currentTarget))))
      return alert("Unable to send enquiry.");
    setSubmitted(true);
  }
  if (submitted)
    return (
      <SuccessMessage
        title="Enquiry received"
        detail={`Our admissions team will contact you shortly. For urgent help, call ${HOSPITAL_CONFIG.emergencyDisplay}.`}
      />
    );
  return (
    <>
      <ModalHeading
        eyebrow="Admissions"
        title="How can we help?"
        description="Request a call from our admissions team for planned or urgent hospital care."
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
            pattern="[+0-9 ()-]{7,20}"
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
        <button className="btn-primary w-full" type="submit">
          Request a call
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

export function StaffForm() {
  return (
    <>
      <ModalHeading
        eyebrow="Team access"
        title="Hospital portals"
        description="Sign in with your assigned account."
      />
      <a className="btn-primary w-full" href="/staff">
        Staff sign in
      </a>
      <a className="btn-primary mt-3 w-full" href="/admin">
        Administrator sign in
      </a>
    </>
  );
}

function SuccessMessage({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="py-5 text-center">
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
