import { useSite } from "@/lib/site-context";

export default function EnquiryFallback({ title }: { title?: string }) {
  const { HOSPITAL_CONFIG } = useSite();
  return (
    <div className="rounded-xl bg-white p-4 text-slate-900">
      {title && <h2 id="modal-heading" className="pr-8 text-xl font-bold">{title}</h2>}
      <p className="my-3 text-sm leading-6">Online requests are temporarily unavailable. Call the hospital for assistance.</p>
      <a className="btn-primary" href={`tel:${HOSPITAL_CONFIG.helplinePhone}`}>Call {HOSPITAL_CONFIG.helplineDisplay}</a>
      {title && <a className="mt-3 block py-2 font-semibold text-red-700" href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}>Emergency · {HOSPITAL_CONFIG.emergencyDisplay}</a>}
    </div>
  );
}
