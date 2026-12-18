"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  BriefcaseBusiness,
  Building2,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import { type CareerOpening } from "@/data/hospitalData";
import { useSite } from "@/lib/site-context";
import { Reveal } from "@/components/ui/MotionPrimitives";

const categories = [
  "All Openings",
  "Medical & Doctors",
  "Nursing & ICU",
  "Diagnostics & Lab",
  "Hospital Operations & TPA",
] as const;

type ApplicationDetails = {
  fullName: string;
  mobile: string;
  email: string;
  qualification: string;
  experience: string;
  resume: string;
};

function ApplyModal({
  opening,
  onClose,
}: {
  opening: CareerOpening;
  onClose: () => void;
}) {
  const { HOSPITAL_CONFIG } = useSite();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [details, setDetails] = useState<ApplicationDetails>({
    fullName: "",
    mobile: "",
    email: "",
    qualification: "",
    experience: "",
    resume: "",
  });
  const [reference, setReference] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameInputRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const updateField =
    (field: keyof ApplicationDetails) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDetails((current) => ({ ...current, [field]: event.target.value }));
    };

  const submitApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError("");
    setReference("");
    const form = new FormData();
    form.set("source", "CareerApplication");
    form.set("opening", opening.id);
    form.set("name", details.fullName);
    form.set("phone", details.mobile);
    form.set("email", details.email);
    form.set("qualification", details.qualification);
    form.set("experience", details.experience);
    form.set("resume", details.resume);
    try {
      const response = await fetch("/api/enquiry", { method: "POST", body: form });
      if (response.ok) {
        const result = await response.json() as { id: string };
        setReference(result.id);
      } else {
        const result = await response.json() as { error?: string };
        setSubmitError(result.error || "We couldn't submit your application. Please try again.");
      }
    } catch { setSubmitError("We couldn't reach the hospital. Please try again."); }
  };

  const mailtoUrl = useMemo(() => {
    if (!reference) return "";
    const subject = `Application ${reference} - ${opening.title}`;
    const body = [
      `Reference: ${reference}`,
      `Position: ${opening.title}`,
      `Full Name: ${details.fullName}`,
      `Mobile Number: ${details.mobile}`,
      `Email: ${details.email}`,
      `Qualification: ${details.qualification}`,
      `Experience: ${details.experience}`,
      `Resume / Drive Link / Brief Note: ${details.resume}`,
    ].join("\n");
    return `mailto:${HOSPITAL_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [HOSPITAL_CONFIG.email, details, opening.title, reference]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="presentation">
      <button
        type="button"
        aria-label="Close application modal"
        className="absolute inset-0 bg-slate-950/50"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-heading"
        className="dialog-panel relative w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-700">Apply for Position</p>
            <h2 id="apply-modal-heading" className="mt-1 text-lg font-bold text-[#0F172A] sm:text-xl">{opening.title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
            <X size={20} />
          </button>
        </div>

        {reference ? (
          <div className="py-7 text-center" aria-live="polite">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-teal-100 bg-teal-50 text-teal-700">
              <ShieldCheck size={28} />
            </span>
            <h3 className="mt-4 text-xl font-bold text-[#0F172A]">Application prepared</h3>
            <p className="mt-2 text-sm text-slate-600">Your reference code is</p>
            <p className="mt-1 text-lg font-bold text-[#0F766E]">{reference}</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
              Send your application by email so the HR team receives your details and resume link.
            </p>
            <a href={mailtoUrl} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white hover:bg-teal-800">
              <Mail size={17} /> Send Application by Email
            </a>
            <button type="button" onClick={onClose} className="mt-3 block w-full text-sm font-semibold text-slate-600 hover:text-teal-700">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submitApplication} className="mt-5 grid gap-4 sm:grid-cols-2">
            {submitError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{submitError}</p>}
            <label className="form-label sm:col-span-2">
              Position
              <input className="form-control" value={opening.title} readOnly />
            </label>
            <label className="form-label">
              Full Name
              <input ref={nameInputRef} className="form-control" value={details.fullName} onChange={updateField("fullName")} required />
            </label>
            <label className="form-label">
              Mobile Number
              <input className="form-control" type="tel" value={details.mobile} onChange={updateField("mobile")} required />
            </label>
            <label className="form-label">
              Email
              <input className="form-control" type="email" value={details.email} onChange={updateField("email")} required />
            </label>
            <label className="form-label">
              Qualification
              <input className="form-control" value={details.qualification} onChange={updateField("qualification")} required />
            </label>
            <label className="form-label sm:col-span-2">
              Experience
              <input className="form-control" value={details.experience} onChange={updateField("experience")} required />
            </label>
            <label className="form-label sm:col-span-2">
              Resume Drive/Link or Brief Note
              <textarea className="form-control min-h-24 resize-y" value={details.resume} onChange={updateField("resume")} required />
            </label>
            <button type="submit" className="btn-primary sm:col-span-2">
              Generate Application Reference
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

type TalentPoolDetails = {
  fullName: string;
  mobile: string;
  track: string;
  qualification: string;
  experience: string;
  availability: string;
  cvLink: string;
  summary: string;
};

const professionalTracks = [
  "Consultant / Visiting Specialist",
  "Resident Medical Officer (RMO)",
  "Nursing & Critical Care (ICU / NICU / OT)",
  "Diagnostics & Paramedical (Lab / Radiology / Pharmacy)",
  "Hospital Operations / TPA & Billing",
  "Front Office & Patient Care",
] as const;

function TalentPoolModal({ onClose }: { onClose: () => void }) {
  const { HOSPITAL_CONFIG } = useSite();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [details, setDetails] = useState<TalentPoolDetails>({
    fullName: "",
    mobile: "",
    track: professionalTracks[0],
    qualification: "",
    experience: "Fresher",
    availability: "",
    cvLink: "",
    summary: "",
  });
  const [trackingId, setTrackingId] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameInputRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const updateField =
    (field: keyof TalentPoolDetails) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setDetails((current) => ({ ...current, [field]: event.target.value }));
    };

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError("");
    setTrackingId("");
    const form = new FormData();
    form.set("source", "TalentPool");
    form.set("name", details.fullName);
    form.set("phone", details.mobile);
    form.set("track", details.track);
    form.set("qualification", details.qualification);
    form.set("experience", details.experience);
    form.set("cvLink", details.cvLink);
    form.set("summary", details.summary);
    try {
      const response = await fetch("/api/enquiry", { method: "POST", body: form });
      if (response.ok) {
        const result = await response.json() as { id: string };
        setTrackingId(result.id);
      } else {
        const result = await response.json() as { error?: string };
        setSubmitError(result.error || "We couldn't submit your profile. Please try again.");
      }
    } catch { setSubmitError("We couldn't reach the hospital. Please try again."); }
  };

  const emailUrl = useMemo(() => {
    if (!trackingId) return "";
    const subject = `Talent Pool Profile ${trackingId} - ${details.fullName}`;
    const body = [
      `Tracking ID: ${trackingId}`,
      `Full Name: ${details.fullName}`,
      `Mobile / WhatsApp: ${details.mobile}`,
      `Professional Track: ${details.track}`,
      `Qualification & Council Reg. No.: ${details.qualification}`,
      `Total Experience: ${details.experience}`,
      `Current Hospital / Availability: ${details.availability}`,
      `CV / Google Drive Link: ${details.cvLink || "Not provided"}`,
      `Clinical / Experience Summary: ${details.summary || "Not provided"}`,
    ].join("\n");
    return `mailto:${HOSPITAL_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [HOSPITAL_CONFIG.email, details, trackingId]);

  const whatsappUrl = useMemo(() => {
    if (!trackingId) return "";
    const message = [
      `Tracking ID: ${trackingId}`,
      `Talent Pool Registration - Fatma Hospital`,
      `Name: ${details.fullName}`,
      `Mobile: ${details.mobile}`,
      `Professional Track: ${details.track}`,
      `Qualification & Reg. No.: ${details.qualification}`,
      `Experience: ${details.experience}`,
      `Availability: ${details.availability || "Not provided"}`,
      `CV / Drive Link: ${details.cvLink || "Not provided"}`,
      `Summary: ${details.summary || "Not provided"}`,
    ].join("\n");
    return `https://wa.me/${HOSPITAL_CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;
  }, [HOSPITAL_CONFIG.whatsapp, details, trackingId]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="presentation">
      <button
        type="button"
        aria-label="Close talent pool modal"
        className="absolute inset-0 bg-slate-950/50"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="talent-pool-heading"
        className="dialog-panel relative w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-700">Spontaneous CV Registration</p>
            <h2 id="talent-pool-heading" className="mt-1 text-lg font-bold text-[#0F172A] sm:text-xl">
              Clinical &amp; Healthcare Talent Pool
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Submit your qualifications and callback number. Our HR &amp; Medical Administration desk reviews profiles continuously and calls matching candidates directly.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
            <X size={20} />
          </button>
        </div>

        {trackingId ? (
          <div className="py-7 text-center" aria-live="polite">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-teal-100 bg-teal-50 text-teal-700">
              <ShieldCheck size={28} />
            </span>
            <h3 className="mt-4 text-xl font-bold text-[#0F172A]">Profile registered</h3>
            <p className="mt-2 text-sm text-slate-600">Your tracking ID is</p>
            <p className="mt-1 text-lg font-bold text-[#0F766E]">{trackingId}</p>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
              HR will call you on <strong className="text-slate-800">{details.mobile}</strong> if your profile matches an opportunity.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              <a href={emailUrl} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white hover:bg-teal-800">
                <Mail size={17} /> Send CV via Email
              </a>
              {HOSPITAL_CONFIG.whatsapp && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-5 py-3 text-sm font-bold text-teal-800 hover:border-teal-700">
                <MessageCircle size={17} /> Share Profile via WhatsApp
              </a>}
            </div>
            <button type="button" onClick={onClose} className="mt-4 text-sm font-semibold text-slate-600 hover:text-teal-700">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submitProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
            {submitError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{submitError}</p>}
            <label className="form-label">
              Full Name
              <input ref={nameInputRef} className="form-control" value={details.fullName} onChange={updateField("fullName")} required />
            </label>
            <label className="form-label">
              Mobile / WhatsApp Number
              <input className="form-control" type="tel" value={details.mobile} onChange={updateField("mobile")} required />
            </label>
            <label className="form-label sm:col-span-2">
              Professional Track
              <select className="form-control" value={details.track} onChange={updateField("track")}>
                {professionalTracks.map((track) => (
                  <option key={track} value={track}>{track}</option>
                ))}
              </select>
            </label>
            <label className="form-label sm:col-span-2">
              Qualification &amp; Council Reg. No.
              <input
                className="form-control"
                value={details.qualification}
                onChange={updateField("qualification")}
                placeholder="MBBS / MS / GNM / DMLT + Reg. No."
                required
              />
            </label>
            <label className="form-label">
              Total Experience
              <select className="form-control" value={details.experience} onChange={updateField("experience")}>
                <option>Fresher</option>
                <option>1–2 Years</option>
                <option>3–5 Years</option>
                <option>5+ Years</option>
              </select>
            </label>
            <label className="form-label">
              Current Hospital / Availability
              <input
                className="form-control"
                value={details.availability}
                onChange={updateField("availability")}
                placeholder="Immediate / 15 Days Notice"
              />
            </label>
            <label className="form-label sm:col-span-2">
              CV / Google Drive Link
              <input className="form-control" type="url" value={details.cvLink} onChange={updateField("cvLink")} placeholder="https://" />
            </label>
            <label className="form-label sm:col-span-2">
              Clinical / Experience Summary
              <textarea className="form-control min-h-24 resize-y" value={details.summary} onChange={updateField("summary")} />
            </label>
            <p className="text-xs leading-5 text-slate-500 sm:col-span-2">
              Reviewed confidentially by HR &amp; Medical Administration · Direct callback for shortlisted profiles.
            </p>
            <button type="submit" className="btn-primary sm:col-span-2">
              Register in Talent Pool
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default function CareersPageClient() {
  const { CAREER_OPENINGS, HOSPITAL_CONFIG } = useSite();
  const [activeCategory, setActiveCategory] = useState<(typeof categories)[number]>("All Openings");
  const [search, setSearch] = useState("");
  const [selectedOpening, setSelectedOpening] = useState<CareerOpening | null>(null);
  const [isTalentPoolOpen, setIsTalentPoolOpen] = useState(false);

  useEffect(() => {
    const openTalentPool = () => {
      setSelectedOpening(null);
      setIsTalentPoolOpen(true);
    };
    window.addEventListener("open-talent-pool-modal", openTalentPool);
    return () => window.removeEventListener("open-talent-pool-modal", openTalentPool);
  }, []);

  const filteredOpenings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return CAREER_OPENINGS.filter((opening) => {
      const categoryMatches = activeCategory === "All Openings" || opening.category === activeCategory;
      const searchMatches =
        !query ||
        opening.title.toLowerCase().includes(query) ||
        opening.department.toLowerCase().includes(query) ||
        opening.qualification.toLowerCase().includes(query);
      return categoryMatches && searchMatches;
    });
  }, [CAREER_OPENINGS, activeCategory, search]);

  const whyWorkCards = [
    { title: "150-Bed Multispeciality Exposure", text: "Grow across emergency, critical care, surgery and specialist inpatient services.", icon: Building2 },
    { title: "NABH Quality & Safety Protocols", text: "Work in a culture aligned with structured safety, quality and clinical processes.", icon: ShieldCheck },
    { title: "Structured Growth & Team Support", text: "Build skills through multidisciplinary teams, mentoring and operational handovers.", icon: UsersRound },
  ];

  return (
    <main className="bg-white">
      <section className="section-wrap section-compact" aria-labelledby="why-work-heading">
        <div className="max-w-2xl">
          <p className="eyebrow">Why work with us</p>
          <h2 id="why-work-heading" className="section-title">A purposeful place to build your career</h2>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {whyWorkCards.map(({ title, text, icon: Icon }) => (
            <article key={title} className="clinical-card p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 text-teal-700">
                <Icon size={21} />
              </span>
              <h3 className="mt-4 text-base font-bold text-[#0F172A]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-[#F8FAFC] section-compact" aria-labelledby="openings-heading">
        <div className="section-wrap">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Current opportunities</p>
              <h2 id="openings-heading" className="section-title">Open Positions</h2>
            </div>
            <span className="w-fit rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800" aria-live="polite">
              {filteredOpenings.length} of {CAREER_OPENINGS.length} openings
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1" aria-label="Filter openings by category">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={activeCategory === category}
                  onClick={() => setActiveCategory(category)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    activeCategory === category
                      ? "border-[#0F766E] bg-[#0F766E] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-[#0F766E]"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
            <label className="relative block w-full lg:w-[330px]">
              <span className="sr-only">Search openings</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search role, department or qualification..."
                className="search-control"
              />
            </label>
          </div>

          {filteredOpenings.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
              <BriefcaseBusiness className="mx-auto text-teal-700" size={28} />
              <h3 className="mt-3 text-lg font-bold text-[#0F172A]">No openings match this search</h3>
              <button type="button" onClick={() => { setActiveCategory("All Openings"); setSearch(""); }} className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-teal-700 hover:border-teal-600">
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {filteredOpenings.map((opening, index) => (
                <Reveal key={opening.id} delay={(index % 2) as 0 | 75} className="h-full">
                  <article className="clinical-card flex h-full flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800">{opening.category}</span>
                      <span className="text-xs font-semibold text-slate-500">{opening.experience}</span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold leading-7 text-[#0F172A]">{opening.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{opening.summary}</p>
                    <div className="mt-4 grid gap-2 rounded-xl border border-slate-200/85 bg-slate-50 p-3 text-xs text-slate-700 sm:grid-cols-2">
                      <span><strong className="block text-slate-900">Qualification</strong>{opening.qualification}</span>
                      <span><strong className="block text-slate-900">Shift</strong>{opening.shiftType}</span>
                    </div>
                    <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
                      {opening.responsibilities.map((responsibility) => (
                        <li key={responsibility} className="flex gap-2">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                          <span>{responsibility}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <MapPin size={14} className="text-teal-700" /> {opening.location}
                      </span>
                      <button type="button" onClick={() => setSelectedOpening(opening)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800 active:scale-[0.98]">
                        <GraduationCap size={16} /> Apply Now
                      </button>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
          <div className="clinical-card mt-5 flex flex-col gap-4 border-teal-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 text-teal-700">
                <UsersRound size={18} />
              </span>
              <p className="text-sm leading-6 text-slate-700">
                <strong className="text-[#0F172A]">Don&apos;t see your speciality or department listed?</strong>{" "}
                Register your profile in our Clinical &amp; Healthcare Talent Pool for direct HR callback.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsTalentPoolOpen(true)}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-800 transition-colors hover:border-teal-700 hover:bg-teal-100"
            >
              Join Talent Pool
            </button>
          </div>
        </div>
      </section>

      <section className="section-wrap section-compact" aria-labelledby="hr-guidelines-heading">
        <div className="clinical-card grid gap-5 p-5 md:grid-cols-[1fr_auto] md:items-center sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-700">Walk-In &amp; HR Desk Guidelines</p>
            <h2 id="hr-guidelines-heading" className="mt-2 text-lg font-bold text-[#0F172A]">Bring these documents</h2>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-700">
              Updated CV · Council/Degree Registration · Govt. Photo ID
            </p>
          </div>
          <div className="border-t border-slate-200 pt-4 text-sm leading-6 text-slate-600 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <p><strong className="text-slate-900">HR Contact:</strong> {HOSPITAL_CONFIG.phoneDisplay || HOSPITAL_CONFIG.helplineDisplay}</p>
            <p><strong className="text-slate-900">Email:</strong> {HOSPITAL_CONFIG.email}</p>
            <p className="mt-1">{HOSPITAL_CONFIG.address}</p>
            <button
              type="button"
              onClick={() => setIsTalentPoolOpen(true)}
              className="mt-4 inline-flex items-center justify-center rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-800 transition-colors hover:border-teal-700 hover:bg-teal-100"
            >
              Register Profile / Request Callback
            </button>
          </div>
        </div>
      </section>

      {selectedOpening && (
        <ApplyModal opening={selectedOpening} onClose={() => setSelectedOpening(null)} />
      )}
      {isTalentPoolOpen && (
        <TalentPoolModal onClose={() => setIsTalentPoolOpen(false)} />
      )}
    </main>
  );
}
