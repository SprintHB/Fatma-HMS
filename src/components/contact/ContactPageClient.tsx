"use client";
import { selectChatTopic, useWhatsApp } from "@/lib/useWhatsApp";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import {
  Ambulance, ArrowRight, CalendarDays, Droplets, Eye, FlaskConical, GraduationCap, HeartPulse,
  Mail, MapPin, MessageCircle, Navigation, Phone, Send,
} from "lucide-react";
import { useHmsModals } from "@/components/modals/HmsModals";
import EnquiryFallback from "@/components/ui/EnquiryFallback";
import PageHero from "@/components/ui/PageHero";
import { attribution } from "@/lib/ayushman";
import { contactCategories, contactCategory } from "@/lib/contactEnquiries";
import { useEnquiry } from "@/lib/enquiry";
import { useSite } from "@/lib/site-context";

// Leave a clear lane for the global floating call buttons on tablet and small desktop.
const wrap = "section-wrap md:pr-24 min-[1400px]:pr-6";
const heading = "font-display text-2xl font-bold tracking-tight text-slate-900";
const field = "min-w-0 text-sm font-semibold text-slate-700";

export default function ContactPageClient({ showIvf, showAyushman, followUpDesk }: {
  showIvf: boolean;
  showAyushman: boolean;
  followUpDesk: { title: string; number: string } | null;
}) {
  const { HOSPITAL_CONFIG: hospital, publicOnly } = useSite();
  const [showMap, setShowMap] = useState(false);
  const { openModal, openPartnerEnquiry } = useHmsModals();
  const whatsappUrl = useWhatsApp();
  const [reference, setReference] = useState("");
  const { pending, error, setError, enquire } = useEnquiry();
  const [topic, setTopic] = useState("General Enquiry");
  const source = contactCategory(topic)?.source;
  const callback = source === "IVFConsultation" || source === "AyushmanBharat";
  const query = encodeURIComponent([hospital.name, hospital.address].filter(Boolean).join(", "));
  const desks = [
    { title: "Emergency & Trauma", icon: Ambulance, numbers: [hospital.emergencyPhone], urgent: true },
    { title: "Patient Helpline", icon: Phone, numbers: [hospital.helplinePhone] },
    { title: "OPD Appointments", icon: CalendarDays, numbers: [hospital.opdPhone] },
    { title: "Blood Centre", icon: Droplets, numbers: [hospital.bloodCentrePhone], note: hospital.bloodCentreName },
    { title: "Ophthalmology & Eye Camp Desk", icon: Eye, numbers: [hospital.ophthalmologyDeskPhone, hospital.ophthalmologyAlternatePhone] },
    { title: "Email Assistance", icon: Mail, numbers: [], email: hospital.email },
  ];

  function changeTopic(label: string) {
    setTopic(label);
    setError("");
    const category = contactCategory(label)?.source;
    selectChatTopic(category === "IVFConsultation" ? "ivf"
      : category === "AyushmanBharat" ? "ayushman"
      : label === "OPD Appointment" ? "opd" : "general");
  }

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!/^[0-9]{10}$/.test(String(data.get("mobile"))) ||
        (source === "AyushmanBharat" && !/^[6-9]/.test(String(data.get("mobile"))))) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (data.get("consent") !== "on") {
      setError("Please provide consent before sending your enquiry.");
      return;
    }
    if (!callback && !String(data.get("message") ?? "").trim()) {
      setError("Please enter a short message.");
      return;
    }
    if (source === "AyushmanBharat")
      attribution(new URLSearchParams(location.search)).forEach((value, key) => data.set(key, value));
    const id = await enquire("Contact", data);
    if (id) setReference(id);
  }

  return (
    <>
      <PageHero
        eyebrow=""
        title="Contact Fatma Hospital"
        subtitle="Call the right desk, request a callback or plan your visit to our hospital in Line Bazar, Purnea."
        breadcrumbLabel="Contact Us"
        variant="contact"
      />
      <main>
        <div className={wrap + " grid items-start gap-6 py-7 lg:grid-cols-[1fr_1.12fr] lg:gap-8"}>
          <section aria-labelledby="directory" className="min-w-0">
            <h2 id="directory" className={heading}>Get in Touch</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Choose a desk to call or email our team.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 sm:gap-3">
              {desks.map(({ title, icon: Icon, numbers, urgent, email, note }) => {
                const phones = numbers.filter(Boolean);
                if (!phones.length && !email) return null;
                return (
                  <article key={title} className={`flex min-w-0 items-start gap-3 rounded-2xl border px-3 pt-3 sm:block sm:p-4 sm:pb-2 ${urgent ? "border-red-200 bg-red-50/60" : "border-slate-200 bg-white"}`}>
                    <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl sm:mb-2 ${urgent ? "bg-red-100 text-red-700" : "bg-teal-50 text-teal-800"}`}>
                      <Icon size={19} aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold leading-5 text-slate-900">{title}</h3>
                      {note && <p className="text-sm text-slate-600">{note}</p>}
                      {phones.map(number => (
                        <a key={number} href={`tel:${number}`} aria-label={`Call ${title} ${number}`}
                          className={`font-numeric flex min-h-11 items-center font-bold hover:underline ${urgent ? "text-red-700" : "text-teal-800"}`}>
                          {number.replace(/^\+91/, "+91 ")}
                        </a>
                      ))}
                      {email && <a className="flex min-h-11 items-center text-sm font-semibold text-teal-800 [overflow-wrap:anywhere] hover:underline" href={`mailto:${email}`}>{email}</a>}
                    </div>
                  </article>
                );
              })}
            </div>
            {followUpDesk && (
              <article className="mt-3 flex flex-wrap items-center justify-between gap-x-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 sm:px-4">
                <h3 className="text-sm font-bold text-slate-900">{followUpDesk.title}</h3>
                <a href={`tel:${followUpDesk.number}`} aria-label={`Call ${followUpDesk.title} ${followUpDesk.number}`}
                  className="font-numeric inline-flex min-h-11 items-center gap-2 font-bold text-teal-800 hover:underline">
                  <Phone size={17} aria-hidden />
                  {followUpDesk.number.replace(/^(\+91)(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3 $4")}
                </a>
              </article>
            )}
            {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
              className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 text-sm font-bold text-teal-800 hover:bg-teal-100">
              <MessageCircle size={18} aria-hidden /> Chat on WhatsApp
            </a>}
          </section>

          <section id="enquiry" aria-labelledby="enquiry-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 id="enquiry-title" className={heading}>Send an Enquiry</h2>
            {hospital.emergencyPhone && <p className="mt-1 text-sm leading-6 text-slate-700">
              For urgent care, <a href={`tel:${hospital.emergencyPhone}`} className="inline-flex min-h-11 items-center font-semibold text-red-700 underline underline-offset-2">call the emergency desk</a>.
            </p>}
            {publicOnly ? <EnquiryFallback /> : reference ? (
              <div role="status" className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-5">
                <h3 className="font-bold text-teal-950">Enquiry received</h3>
                <p className="mt-2 break-words text-sm">Reference ID: <strong>{reference}</strong></p>
                <button type="button" className="btn-secondary mt-4" onClick={() => { setReference(""); changeTopic("General Enquiry"); }}>Send Another Message</button>
              </div>
            ) : (
              <form className="mt-2 space-y-3" onSubmit={submitMessage}>
                <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2" disabled={pending}>
                  <label className={field + " sm:col-span-2"}>Enquiry Type
                    <select className="form-control" name="enquiryType" value={topic} onChange={e => changeTopic(e.target.value)}>
                      {contactCategories.filter(c => (showIvf || c.source !== "IVFConsultation") && (showAyushman || c.source !== "AyushmanBharat"))
                        .map(c => <option key={c.label}>{c.label}</option>)}
                    </select>
                  </label>
                  {topic === "OPD Appointment" && <div className="text-sm sm:col-span-2">
                    For a doctor and time slot, <button type="button" className="min-h-11 font-bold text-teal-800 underline" onClick={() => openModal("appointment",undefined,undefined,"contact")}>book an appointment</button>. Use this form for questions only.
                  </div>}
                  <label className={field}>Full Name
                    <input className="form-control" name="name" autoComplete="name" required maxLength={120} placeholder="Your full name" />
                  </label>
                  <label className={field}>Mobile Number
                    <input className="form-control" name="mobile" type="tel" inputMode="tel" autoComplete="tel-national" pattern="[0-9]{10}" maxLength={10} required placeholder="10-digit mobile number" />
                  </label>
                  {source !== "AyushmanBharat" && <label className={field + (callback ? " sm:col-span-2" : "")}>Preferred Callback Time
                    <select className="form-control" name="callbackTime" defaultValue="">
                      <option value="">No preference</option>
                      <option>Morning (9 AM – 12 PM)</option>
                      <option>Afternoon (12 PM – 4 PM)</option>
                      <option>Evening (4 PM – 7 PM)</option>
                      <option>Anytime</option>
                    </select>
                  </label>}
                  {!callback && <>
                    <label className={field}>Email Address (optional)
                      <input className="form-control" name="email" type="email" autoComplete="email" maxLength={254} />
                    </label>
                    <label className={field + " sm:col-span-2"}>Your Message
                      <textarea className="form-control resize-y" rows={2} name="message" required maxLength={1000} aria-describedby="privacy-note" placeholder="How can we help?" />
                    </label>
                    <p id="privacy-note" className="text-sm text-slate-600 sm:col-span-2">Please leave out medical records, ID numbers and other sensitive details.</p>
                  </>}
                </fieldset>
                <label className="flex min-h-11 items-start gap-3 text-sm leading-5 text-slate-700">
                  <input name="consent" type="checkbox" required disabled={pending} className="size-5 shrink-0 accent-teal-700" />
                  I consent to Fatma Hospital contacting me about this enquiry.
                </label>
                {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-950">{error}</p>}
                <button type="submit" disabled={pending} aria-busy={pending} className="btn-primary w-full">
                  <Send size={17} aria-hidden />{pending ? "Sending…" : callback ? "Request a Callback" : "Send Message"}
                </button>
              </form>
            )}
          </section>
        </div>

        <section id="visit" aria-labelledby="visit-title" className="border-y border-slate-200 bg-slate-50 py-6">
          <div className={wrap}>
            <div className="grid items-center gap-5 md:grid-cols-[2fr_3fr] lg:gap-8">
              <div className="relative aspect-[2/1] overflow-hidden rounded-2xl md:aspect-[3/2]">
                <Image src="/images/fatma_hospital_front.webp" fill loading="lazy" quality={55}
                  sizes="(min-width:1280px) 480px, (min-width:768px) 38vw, 100vw"
                  alt="Main entrance of Fatma Hospital in Purnea" className="object-cover" />
              </div>
              <div className="min-w-0 space-y-2 text-sm leading-6 text-slate-700">
                <h2 id="visit-title" className={heading}>Visit {hospital.name}</h2>
                <address className="not-italic">{hospital.address}</address>
                {hospital.emergencyTimings && <p><strong>Emergency &amp; Trauma</strong> · {hospital.emergencyTimings}</p>}
                {hospital.opdTimings && <p><strong>General OPD</strong> · {hospital.opdTimings}</p>}
                {hospital.opdScheduleNote && hospital.opdPhone && <p>{hospital.opdScheduleNote}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  <a className="btn-primary" href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noopener noreferrer">
                    <Navigation size={17} aria-hidden /> Get Directions
                  </a>
                  <button className="btn-secondary" type="button" aria-expanded={showMap} aria-controls="hospital-map" onClick={() => setShowMap(!showMap)}>
                    <MapPin size={17} aria-hidden /> {showMap ? "Hide Map" : "Load Interactive Map"}
                  </button>
                </div>
              </div>
            </div>
            <div id="hospital-map">
              {showMap && <iframe title="Fatma Hospital location map" src={`https://www.google.com/maps?q=${query}&output=embed`}
                className="mt-5 h-72 w-full rounded-2xl border-0 sm:h-96" referrerPolicy="no-referrer" />}
            </div>
          </div>
        </section>

        <section id="placement-partnership" aria-labelledby="placement-partnership-title" className="bg-white pt-6">
          <div className={wrap}>
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-50 text-[#0F766E]">
                  <GraduationCap size={22} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="placement-partnership-title" className="font-display text-lg font-bold text-[#0F172A]">
                    College &amp; Institute Placement Partnerships
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                    Inviting nursing, paramedical, pharmacy, and healthcare institutes to partner
                    with Fatma Hospital for campus placement drives.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openPartnerEnquiry}
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#115E59]"
              >
                Partner for Placement Drive
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section id="reports" className="bg-white section-compact">
          <div className={wrap + " grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4 max-sm:[&>.quick-action]:flex-col max-sm:[&>.quick-action]:justify-center max-sm:[&>.quick-action]:gap-1 max-sm:[&>.quick-action]:p-2 max-sm:[&>.quick-action]:text-center max-sm:[&>.quick-action]:text-sm max-sm:[&>.quick-action]:text-balance"}>
            <QuickAction icon={<Ambulance size={20} />} title="Admission Enquiry" onClick={() => openModal("admission")} />
            <QuickAction icon={<CalendarDays size={20} />} title="Book an Appointment" onClick={() => openModal("appointment",undefined,undefined,"contact")} />
            <Link prefetch={false} href="/#health-packages" className="quick-action">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]"><HeartPulse size={20} /></span>
              <span className="font-bold text-[#0F172A]">Health Packages</span>
            </Link>
            <Link prefetch={false} href="/patient?tab=reports" className="quick-action">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]"><FlaskConical size={20} /></span>
              <span className="font-bold text-[#0F172A]">Lab Reports</span>
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}

function QuickAction({
  icon,
  title,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="quick-action w-full text-left">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">{icon}</span>
      <span className="font-bold text-[#0F172A]">{title}</span>
    </button>
  );
}
