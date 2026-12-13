"use client";
import EnquiryFallback from "@/components/ui/EnquiryFallback";
import { useEnquiry } from "@/lib/enquiry";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  Ambulance,
  CalendarDays,
  Clock3,
  Droplets,
  Eye,
  ExternalLink,
  FlaskConical,
  HeartPulse,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "@/components/modals/HmsModals";
import PageHero from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/MotionPrimitives";

const inputClass = "form-control";

export default function ContactPageClient() {
  const { HOSPITAL_CONFIG, publicOnly } = useSite();
  const [showMap, setShowMap] = useState(false);
  const { openModal } = useHmsModals();
  const [reference, setReference] = useState("");
  const { pending, error, setError, enquire } = useEnquiry();

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const mobile = String(data.get("mobile") ?? "").replace(/\D/g, "");
    if (mobile.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!data.get("consent")) {
      setError("Please provide consent before sending your enquiry.");
      return;
    }
    setError("");
    const id=await enquire("Contact",data);
    if (!id) return;
    setReference(id);
  }

  const mapUrl =
    "https://www.google.com/maps?q=Fatma%20Hospital%2C%20NH-31%2C%20Line%20Bazar%2C%20Near%20Kaptan%20Pul%2C%20Purnea%2C%20Bihar&output=embed";
  const externalMapUrl =
    "https://www.google.com/maps/search/?api=1&query=Fatma+Hospital+Line+Bazar+Near+Kaptan+Pul+Purnea+Bihar";

  return (
    <>
      <PageHero
        eyebrow="WE'RE HERE TO HELP"
        title="Contact Fatma Hospital"
        subtitle="Reach our 24/7 Emergency Desk, Helpline, or OPD team in Line Bazar, Purnea for appointments, patient enquiries, and trauma assistance."
        breadcrumbLabel="Contact Us"
        variant="contact"
      />

      <main>
        <section className="section-wrap section-space">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">WE&apos;RE HERE TO HELP</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                Let&apos;s Start a <span className="text-[#0F766E]">Conversation</span>
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                Have a question or need medical assistance? Reach out to Fatma Hospital and our patient-care desk will assist you promptly.
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <aside className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <h3 className="text-xl font-bold text-[#0F172A]">Get in Touch</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">Choose the right desk for direct, prompt assistance.</p>

                <div className="mt-6 space-y-5">
                  <ContactBlock icon={<MapPin size={18} />} title="Our Address" tone="teal">
                    <p>{HOSPITAL_CONFIG.address}</p>
                  </ContactBlock>
                  <ContactBlock icon={<Phone size={18} />} title={HOSPITAL_CONFIG.labels.emergency} tone="red">
                    <a className="font-numeric font-bold text-[#DC2626] hover:underline" href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}>+91 {HOSPITAL_CONFIG.emergencyDisplay}</a>
                  </ContactBlock>
                  <ContactBlock icon={<Phone size={18} />} title={HOSPITAL_CONFIG.labels.helpline} tone="teal">
                    <a className="font-numeric font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline" href={`tel:${HOSPITAL_CONFIG.helplinePhone}`}>+91 {HOSPITAL_CONFIG.helplineDisplay}</a>
                  </ContactBlock>
                  {HOSPITAL_CONFIG.opdPhone && <ContactBlock icon={<CalendarDays size={18} />} title={HOSPITAL_CONFIG.labels.opd} tone="teal">
                    <a className="font-numeric font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline" href={`tel:${HOSPITAL_CONFIG.opdPhone}`}>+91 {HOSPITAL_CONFIG.opdDisplay}</a>
                  </ContactBlock>}
                  {HOSPITAL_CONFIG.bloodCentrePhone && <ContactBlock icon={<Droplets size={18} />} title={HOSPITAL_CONFIG.labels.blood} tone="teal">
                    <p className="font-semibold">{HOSPITAL_CONFIG.bloodCentreName}</p>
                    <p>{HOSPITAL_CONFIG.bloodCentreServices}</p>
                    <a className="font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline" href={`tel:${HOSPITAL_CONFIG.bloodCentrePhone}`}>{HOSPITAL_CONFIG.bloodCentrePhoneDisplay}</a>
                  </ContactBlock>}
                  {(HOSPITAL_CONFIG.ophthalmologyDeskPhone || HOSPITAL_CONFIG.ophthalmologyAlternatePhone) && <ContactBlock icon={<Eye size={18} />} title={HOSPITAL_CONFIG.labels.eye || HOSPITAL_CONFIG.labels.alternate} tone="teal">
                    {HOSPITAL_CONFIG.ophthalmologyDeskPhone && <a className="block font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline" href={`tel:${HOSPITAL_CONFIG.ophthalmologyDeskPhone}`}>{HOSPITAL_CONFIG.ophthalmologyDeskPhoneDisplay}</a>}
                    {HOSPITAL_CONFIG.ophthalmologyAlternatePhone && <a className="block font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline" href={`tel:${HOSPITAL_CONFIG.ophthalmologyAlternatePhone}`}>{HOSPITAL_CONFIG.ophthalmologyAlternatePhoneDisplay}</a>}
                  </ContactBlock>}
                  <ContactBlock icon={<Mail size={18} />} title="Email Address" tone="teal">
                    <a className="break-all font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline" href={`mailto:${HOSPITAL_CONFIG.email}`}>{HOSPITAL_CONFIG.email}</a>
                  </ContactBlock>
                  <ContactBlock icon={<Clock3 size={18} />} title="Hospital & OPD Hours" tone="teal">
                    <p><span className="font-semibold">Emergency &amp; Trauma:</span> {HOSPITAL_CONFIG.emergencyTimings}</p>
                    <p className="font-numeric mt-1"><span className="font-semibold">General OPD:</span> {HOSPITAL_CONFIG.opdTimings}</p>
                    <p className="mt-1">{HOSPITAL_CONFIG.opdScheduleNote}</p>
                  </ContactBlock>
                </div>

                {HOSPITAL_CONFIG.whatsapp && <a
                  href={HOSPITAL_CONFIG.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 py-3 text-sm font-bold text-[#0F766E] transition hover:bg-[#0F766E] hover:text-white"
                >
                  <MessageCircle size={18} /> Chat on WhatsApp
                </a>}
              </aside>
            </Reveal>

            <Reveal className="lg:col-span-7" delay={75}>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <h3 className="text-xl font-bold text-[#0F172A]">Write Us a Message</h3>
                <p className="mt-2 text-sm text-slate-600">Fill in the details below and let us know how we can help.</p>

                {publicOnly ? <EnquiryFallback /> : reference ? (
                  <div role="status" className="mt-6 rounded-2xl border border-teal-200 bg-teal-50 p-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#0F766E]">
                      <Send size={22} />
                    </div>
                    <h4 className="mt-4 text-lg font-bold text-[#0F172A]">Message received</h4>
                    <p className="mt-2 text-sm text-slate-600">Reference ID: <strong className="text-[#0F766E]">{reference}</strong></p>
                    <button
                      type="button"
                      onClick={() => setReference("")}
                      className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#0F766E] hover:border-[#0F766E]"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form
                    className="mt-6 space-y-4"
                    onSubmit={submitMessage}
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="text-sm font-semibold text-slate-700">Full Name
                        <input className={inputClass} name="name" autoComplete="name" required placeholder="Your full name" />
                      </label>
                      <label className="text-sm font-semibold text-slate-700">Mobile Number
                        <input className={inputClass} name="mobile" type="tel" inputMode="tel" autoComplete="tel" pattern="[0-9]{10}" maxLength={10} required placeholder="10-digit mobile number" />
                      </label>
                      <label className="text-sm font-semibold text-slate-700">Preferred Callback Time
                        <select className={inputClass} name="callbackTime" defaultValue="">
                          <option value="" disabled>Select a time</option>
                          <option>Morning (9 AM – 12 PM)</option>
                          <option>Afternoon (12 PM – 4 PM)</option>
                          <option>Evening (4 PM – 7 PM)</option>
                          <option>Anytime</option>
                        </select>
                      </label>
                      <label className="text-sm font-semibold text-slate-700">Email Address
                        <input className={inputClass} name="email" type="email" autoComplete="email" placeholder="Optional" />
                      </label>
                      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Enquiry Type
                        <select className={inputClass} name="enquiryType" defaultValue="General Enquiry">
                          <option>General Enquiry</option>
                          <option>OPD Appointment</option>
                          <option>Emergency / Admission</option>
                          <option>HR / Careers</option>
                          <option>Feedback</option>
                        </select>
                      </label>
                      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Your Message
                        <textarea className={`${inputClass} min-h-32 resize-y`} name="message" required placeholder="Tell us how we can help" />
                      </label>
                    </div>
                    <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
                      <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]" />
                      <span>I consent to Fatma Hospital contacting me regarding this enquiry.</span>
                    </label>
                    {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-[#DC2626]">{error}</p>}
                    <button type="submit" disabled={pending} aria-busy={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] py-3 font-semibold text-white transition hover:bg-teal-800">
                      <Send size={17} /> {pending ? "Sending…" : "Send Message"}
                    </button>
                    <p className="text-center text-xs text-slate-500">Your information is handled securely.</p>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-[#F8FAFC] section-space">
          <div className="section-wrap">
            <div className="relative h-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-white sm:h-[420px]">
              {showMap ? <iframe
                title="Fatma Hospital location map"
                src={mapUrl}
                className="h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              /> : (
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-teal-50 px-6 text-center">
                  <h2 className="font-display text-xl font-bold text-teal-950">Visit {HOSPITAL_CONFIG.name}</h2>
                  <p className="max-w-md text-sm text-slate-700">{HOSPITAL_CONFIG.address}</p>
                  <button type="button" className="btn-primary" onClick={() => setShowMap(true)}>Load interactive map</button>
                </div>
              )}
              <a
                href={externalMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-[#0F766E] shadow-md transition hover:border-[#0F766E]"
              >
                Open in Google Maps <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </section>

        <section id="reports" className="bg-white section-compact">
          <div className="section-wrap grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <QuickAction icon={<Ambulance size={20} />} title="Admission Enquiry" onClick={() => openModal("admission")} />
            <QuickAction icon={<CalendarDays size={20} />} title="Book an Appointment" onClick={() => openModal("appointment")} />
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

function ContactBlock({
  icon,
  title,
  tone,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  tone: "teal" | "red";
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone === "red" ? "border border-red-100 bg-red-50 text-[#DC2626]" : "border border-teal-100 bg-teal-50 text-[#0F766E]"}`}>
        {icon}
      </span>
      <div className="min-w-0 pt-0.5">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</p>
        <div className="mt-1 text-sm leading-6 text-slate-700">{children}</div>
      </div>
    </div>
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
