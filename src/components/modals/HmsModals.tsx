"use client";

import {
  createContext,
  FormEvent,
  ReactNode,
  useCallback,
  useRef,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CheckCircle2, FileText, X } from "lucide-react";
import { departments, DOCTORS, HOSPITAL_CONFIG } from "@/data/hospitalData";

type ModalType = "appointment" | "reports" | "admission" | "staff" | null;
type ModalContextValue = {
  openModal: (type: Exclude<ModalType, null>, doctorId?: string) => void;
};

const ModalContext = createContext<ModalContextValue | null>(null);

export function useHmsModals(): ModalContextValue {
  const context = useContext(ModalContext);
  if (!context) throw new Error("useHmsModals must be used inside HmsModals");
  return context;
}

type HmsModalsProps = { children: ReactNode };

export default function HmsModals({ children }: HmsModalsProps) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const closeTimer = useRef<number | null>(null);
  const openModal = (type: Exclude<ModalType, null>, doctorId?: string) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setIsClosing(false);
    setSelectedDoctor(doctorId ?? "");
    setActiveModal(type);
  };
  const closeModal = useCallback(() => {
    if (!activeModal || closeTimer.current) return;
    setIsClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setActiveModal(null);
      setIsClosing(false);
      closeTimer.current = null;
    }, 200);
  }, [activeModal]);

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    if (!activeModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeModal, closeModal]);

  return (
    <ModalContext.Provider value={{ openModal }}>
      {children}
      {activeModal && (
        <ModalShell onClose={closeModal} isOpen={!isClosing}>
          {activeModal === "appointment" && (
            <AppointmentForm initialDoctor={selectedDoctor} onClose={closeModal} />
          )}
          {activeModal === "reports" && <ReportsForm />}
          {activeModal === "admission" && <AdmissionForm />}
          {activeModal === "staff" && <StaffForm />}
        </ModalShell>
      )}
    </ModalContext.Provider>
  );
}

function ModalShell({ children, onClose, isOpen }: { children: ReactNode; onClose: () => void; isOpen: boolean }) {
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const firstFocusable = dialog?.querySelector<HTMLElement>("button, input, select, textarea, a[href]");
    firstFocusable?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => document.removeEventListener("keydown", trapFocus);
  }, []);

  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px] transition-opacity duration-200 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-heading"
        className={`dialog-panel relative w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl transition-[opacity,transform] duration-200 ease-out ${isOpen ? "animate-modalIn scale-100 opacity-100" : "scale-95 opacity-0"}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
        >
          <X size={20} />
        </button>
        {children}
      </section>
    </div>
  );
}

function ModalHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="mb-6 pr-8">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-700">{eyebrow}</p>
      <h2 id="modal-heading" className="text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

const inputClass =
  "form-control";

function AppointmentForm({ initialDoctor, onClose }: { initialDoctor: string; onClose: () => void }) {
  const initialDepartment = DOCTORS.find((doctor) => doctor.id === initialDoctor)?.departmentId ?? "";
  const [department, setDepartment] = useState(initialDepartment);
  const [doctor, setDoctor] = useState(initialDoctor);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const filteredDoctors = useMemo(
    () => DOCTORS.filter((item) => !department || item.departmentId === department),
    [department],
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (!formData.get("doctor")) {
      setError("Please choose a doctor to continue.");
      return;
    }
    setError("");
    setToken(`FH-OPD-${Math.floor(1000 + Math.random() * 9000)}`);
  }

  if (token) {
    const selected = DOCTORS.find((item) => item.id === doctor);
    return (
      <div className="py-5 text-center">
        <CheckCircle2 className="mx-auto mb-4 text-brand-700" size={48} />
        <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-700">Request received</p>
        <h2 id="modal-heading" className="text-2xl font-bold text-slate-900">Your appointment request is in</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">Our team will call to confirm your preferred time.</p>
        <div className="my-6 rounded-xl bg-slate-50 p-4 text-left text-sm">
          <p className="flex flex-wrap justify-between gap-x-3"><span className="text-slate-500">Reference token</span><strong className="text-brand-700">{token}</strong></p>
          <p className="mt-3 flex flex-wrap justify-between gap-x-3"><span className="text-slate-500">Doctor</span><strong>{selected?.name}</strong></p>
          <p className="mt-3 flex flex-wrap justify-between gap-x-3"><span className="text-slate-500">Hospital</span><strong>{HOSPITAL_CONFIG.name}</strong></p>
        </div>
        <button type="button" className="btn-primary w-full" onClick={onClose}>Done</button>
      </div>
    );
  }

  return (
    <>
      <ModalHeading eyebrow="Outpatient care" title="Book an appointment" description="Share a few details and our appointment desk will confirm your visit." />
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="form-label">Department
            <select className={inputClass} value={department} onChange={(event) => { setDepartment(event.target.value); setDoctor(""); }} required>
              <option value="">Select department</option>
              {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="form-label">Doctor
            <select className={inputClass} name="doctor" value={doctor} onChange={(event) => setDoctor(event.target.value)} required>
              <option value="">Select doctor</option>
              {filteredDoctors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="form-label">Preferred date<input className={inputClass} name="date" type="date" min={new Date().toISOString().slice(0, 10)} required /></label>
          <label className="form-label">Preferred time
            <select className={inputClass} name="time" required><option value="">Choose a slot</option><option>Morning · 9 am – 12 pm</option><option>Afternoon · 12 pm – 4 pm</option><option>Evening · 4 pm – 8 pm</option></select>
          </label>
        </div>
        <label className="form-label">Patient name<input className={inputClass} name="name" autoComplete="name" placeholder="Full name" required /></label>
        <label className="form-label">Mobile number<input className={inputClass} name="phone" type="tel" inputMode="tel" autoComplete="tel" pattern="[+0-9 ()-]{7,20}" placeholder="+91 00000 00000" required /></label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full" type="submit">Request appointment</button>
        <p className="text-center text-xs text-slate-500">This demo creates a local reference token; no booking is sent to the hospital.</p>
      </form>
    </>
  );
}

function ReportsForm() {
  const [searched, setSearched] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearched(true);
  }

  function downloadReport(title: string) {
    const safeTitle = title.replace(/[^A-Za-z0-9 -]/g, "");
    const stream = `BT /F1 16 Tf 50 750 Td (Fatma Hospital) Tj 0 -28 Td /F1 11 Tf (${safeTitle}) Tj 0 -22 Td (Mock report - not a patient record) Tj ET`;
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ];
    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach((offset) => {
      pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
    });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <ModalHeading eyebrow="Patient services" title="Online lab reports" description="Look up completed reports using your hospital ID or registered mobile number." />
      <form className="space-y-4" onSubmit={submit}>
        <label className="form-label">UHID or registered mobile<input className={inputClass} name="identifier" placeholder="e.g. FH-102048 or 00000 00000" required /></label>
        <button className="btn-primary w-full" type="submit">Search reports</button>
      </form>
      {searched && (
        <div className="mt-5 space-y-3" aria-live="polite">
          <p className="text-sm font-semibold text-slate-800">Sample completed reports</p>
          {["Complete Blood Picture · Pathology", "Chest X-Ray · Radiology"].map((report) => (
            <div key={report} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-3"><FileText size={18} className="text-brand-700" /><span className="text-sm text-slate-700">{report}</span></div>
              <button type="button" onClick={() => downloadReport(report)} className="text-sm font-semibold text-brand-700 hover:text-brand-800">Download PDF</button>
            </div>
          ))}
          <p className="text-xs leading-5 text-slate-500">Demo data only. This lookup is not connected to patient records.</p>
        </div>
      )}
    </>
  );
}

function AdmissionForm() {
  const [submitted, setSubmitted] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }
  if (submitted) return <SuccessMessage title="Enquiry received" detail={`Our admissions team will contact you shortly. For urgent help, call ${HOSPITAL_CONFIG.emergencyDisplay}.`} />;
  return (
    <>
      <ModalHeading eyebrow="Admissions" title="How can we help?" description="Request a call from our admissions team for planned or urgent hospital care." />
      <form className="space-y-4" onSubmit={submit}>
        <label className="form-label">Patient or attendant name<input className={inputClass} name="name" autoComplete="name" required /></label>
        <label className="form-label">Contact number<input className={inputClass} name="phone" type="tel" inputMode="tel" pattern="[+0-9 ()-]{7,20}" required /></label>
        <label className="form-label">Enquiry type<select className={inputClass} name="type" required><option value="">Choose one</option><option>Planned admission</option><option>Emergency admission</option><option>General enquiry</option></select></label>
        <button className="btn-primary w-full" type="submit">Request a call</button>
        <a className="block text-center text-sm font-semibold text-red-600" href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}>For emergencies, call {HOSPITAL_CONFIG.emergencyDisplay}</a>
        <p className="text-center text-xs text-slate-500">Demo form only; for immediate assistance call our emergency line.</p>
      </form>
    </>
  );
}

function StaffForm() {
  const [submitted, setSubmitted] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }
  if (submitted) return <SuccessMessage title="Staff portal preview" detail="Authentication is not connected in this demo. Please use your organisation's approved staff portal." />;
  return (
    <>
      <ModalHeading eyebrow="Team access" title="HMS staff login" description="Sign in to your authorised Fatma Hospital workspace." />
      <form className="space-y-4" onSubmit={submit}>
        <label className="form-label">Role<select className={inputClass} name="role" required><option value="">Choose your role</option><option>Doctor</option><option>Reception</option><option>Laboratory</option><option>Pharmacy</option></select></label>
        <label className="form-label">Staff ID<input className={inputClass} name="staffId" autoComplete="username" required /></label>
        <label className="form-label">Password<input className={inputClass} type="password" name="password" autoComplete="current-password" required /></label>
        <button className="btn-primary w-full" type="submit">Continue to portal</button>
        <p className="text-center text-xs text-slate-500">Demo interface only. Do not enter real credentials.</p>
      </form>
    </>
  );
}

function SuccessMessage({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="py-5 text-center">
      <CheckCircle2 className="mx-auto mb-4 text-brand-700" size={48} />
      <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-700">Thank you</p>
      <h2 id="modal-heading" className="text-2xl font-bold text-slate-900">{title}</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">{detail}</p>
    </div>
  );
}
