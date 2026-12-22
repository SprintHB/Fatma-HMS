"use client";
import Image from "next/image";
import { CalendarDays, ClipboardCheck, HeartPulse, MapPin, PhoneCall } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { attribution, type CampaignCopy } from "@/lib/ayushman";

type Props = {
  copy: CampaignCopy;
  hindi?: boolean;
  detail?: boolean;
  preview?: boolean;
  address?: string;
};

export default function Campaign({ copy, detail = false, preview = false, hindi = false, address }: Props) {
  const [hi, setHi] = useState(hindi);
  const [status, setStatus] = useState("");
  const t = (en: string, hindi: string) => hi ? hindi : en;
  const title = t("Ayushman Bharat", "आयुष्मान भारत");
  const overview = t(copy.overview, copy.overviewHi);
  const toggle = <button type="button" className="min-h-11 rounded-full bg-white border border-teal-300 px-4 text-teal-900 font-semibold hover:bg-teal-50"
    lang={hi ? "en" : "hi"} onClick={() => setHi(!hi)}>{t("हिन्दी", "English")}</button>;

  function tagLink(e: MouseEvent<HTMLAnchorElement>) {
    const url = new URL(e.currentTarget.href);
    url.search = attribution(new URLSearchParams(location.search)).toString();
    if (hi) url.searchParams.set("lang", "hi");
    e.currentTarget.href = url.href;
  }

  if (!detail) {
    const path = preview ? "/admin/preview/ayushman-page" : "/ayushman-bharat";
    return <section id="ayushman" lang={hi ? "hi" : "en"} className="bg-gradient-to-r from-teal-100 via-teal-50 to-cyan-50 border-y border-teal-200">
      <div className="section-wrap flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-5 lg:min-h-[168px]">
        <div className="max-w-xl">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-teal-950">{title}</h2>
            <div className="lg:hidden">{toggle}</div>
          </div>
          <p className="mt-2 leading-6 text-slate-700">{overview}</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden lg:block">{toggle}</div>
          <a className="btn-secondary flex-1 whitespace-nowrap !px-3 sm:!px-5" href={path} onClick={tagLink}>{t("Know More", "और जानें")}</a>
          <a className="btn-primary flex-1 whitespace-nowrap !px-3 sm:!px-5" href={path+"#callback"} onClick={tagLink}>{t("Enquire Now", "हमसे बात करें")} →</a>
        </div>
      </div>
    </section>;
  }

  const cards = [
    { icon: ClipboardCheck, heading: t("Check eligibility", "अपनी पात्रता जानें"), body: t(copy.eligibility, copy.eligibilityHi) },
    { icon: HeartPulse, heading: t("Treatment coverage", "कौन सा इलाज मिल सकता है?"), body: t(copy.treatments, copy.treatmentsHi) },
    { icon: CalendarDays, heading: t("Seeing a doctor", "डॉक्टर से मिलने की जानकारी"), body: t(copy.consultation, copy.consultationHi) },
  ];
  return <section lang={hi ? "hi" : "en"} className="bg-gradient-to-b from-teal-50 to-white py-5 lg:py-8">
    <div className="section-wrap">
      <div className="grid md:grid-cols-2 lg:grid-cols-[3fr_2fr] gap-4 lg:gap-8">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <strong className="text-sm tracking-widest text-teal-700">PM-JAY</strong>{toggle}
          </div>
          <h1 className="mt-1 text-3xl lg:text-5xl font-bold tracking-tight text-teal-950">{title}</h1>
          <p className="mt-2 lg:text-lg leading-6 lg:leading-7 text-slate-700">{overview}</p>
          <div className="relative mt-4 h-28 md:h-auto md:flex-1 md:min-h-48 overflow-hidden rounded-2xl">
            <Image src="/images/fatma_hospital_front.webp" fill quality={55} sizes="(min-width: 1280px) 720px, (min-width: 768px) 50vw, 100vw"
              alt={t("Fatma Hospital entrance in Purnea", "पूर्णिया में फ़ातमा अस्पताल का मुख्य दरवाज़ा")} className="object-cover object-center"/>
          </div>
        </div>
        <form id="callback" className="min-w-0 rounded-2xl border border-teal-100 bg-white p-4 lg:p-6 shadow-md" onSubmit={async e=>{
          e.preventDefault();
          if(preview || status==="busy" || status==="done") return;
          const data=new FormData(e.currentTarget);
          data.set("source","AyushmanBharat");
          attribution(new URLSearchParams(location.search)).forEach((value,key)=>data.set(key,value));
          setStatus("busy");
          try {
            const result=await fetch("/api/enquiry",{method:"POST",body:data,referrerPolicy:"origin"});
            setStatus(result.status === 201 && (await result.json()).reference_code?.startsWith("FH-") ? "done" : "error");
          } catch {setStatus("error");}
        }}>

          <h2 className="flex items-center gap-2 font-bold text-xl lg:text-2xl text-teal-950">
            <PhoneCall aria-hidden="true" size={21} className="text-teal-700"/>{t("Request a callback", "हमसे बात करें")}
          </h2>
          <fieldset disabled={preview || status==="busy" || status==="done"} className="min-w-0 grid gap-3 mt-3">
            <label>{t("Your name","आपका नाम")}<input className="mt-1 block border border-slate-300 rounded-lg p-3 w-full" autoComplete="name" required name="name" maxLength={120}/></label>
            <label>{t("10-digit mobile number","10 अंकों का मोबाइल नंबर")}<input className="mt-1 block border border-slate-300 rounded-lg p-3 w-full" type="tel" autoComplete="tel-national" required name="phone" pattern="[6-9][0-9]{9}"/></label>
            <label className="flex min-h-11 items-center gap-3 text-sm leading-5 cursor-pointer">
              <input className="size-5 shrink-0 accent-teal-700" type="checkbox" required name="consent"/>
              {t("I agree to a call from Fatma Hospital about this enquiry.","फ़ातमा अस्पताल इस बारे में मुझे कॉल कर सकता है।")}
            </label>
            <button type="submit" className="btn-primary">{t("Call me","मुझे कॉल करें")}</button>
          </fieldset>
          <p role="status" className="text-sm empty:hidden mt-2">{preview ? "Preview · Sending disabled"
            : status==="done" ? t("Request received.","हमें आपकी जानकारी मिल गई है।")
            : status==="error" ? t("Please try again or call the hospital.","फिर से कोशिश करें या अस्पताल में फ़ोन करें।")
            : status==="busy" ? "…" : ""}</p>
        </form>
      </div>
      <div className="grid md:grid-cols-3 gap-3 mt-5">
        {cards.map(({icon: Icon, heading, body}, index) => <article key={heading} className="rounded-2xl border border-teal-100 bg-white p-4 lg:p-5">
          <h2 className="flex items-center gap-2 font-bold text-lg text-teal-950"><Icon aria-hidden="true" size={21} className="shrink-0 text-teal-700"/>{heading}</h2>
          <p className="mt-2 leading-6 text-slate-700">{body}</p>
          {index===0 && <a className="inline-flex min-h-11 items-center font-semibold underline text-teal-800" referrerPolicy="no-referrer" href="https://beneficiary.nha.gov.in/">{t("Open PM-JAY portal","आयुष्मान पात्रता जाँचें")} ↗</a>}
        </article>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-teal-50 p-4 md:pr-20 xl:pr-4">
        <div className="flex gap-3"><MapPin aria-hidden="true" className="shrink-0 text-teal-700"/>
          <div><h2 className="font-bold text-teal-950">{t("Visit Fatma Hospital","फ़ातमा अस्पताल कैसे पहुँचें")}</h2>
            <p className="mt-1 text-sm">{address}</p></div>
        </div>
        <a className="btn-secondary" href="/contact">{t("Contact & directions","संपर्क और रास्ता")} →</a>
      </div>
    </div>
  </section>;
}
