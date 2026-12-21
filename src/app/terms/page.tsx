import { pageMetadata } from "@/lib/seo";
import LegalPageShell from "@/components/legal/LegalPageShell";
import { site } from "@/lib/store";

export async function generateMetadata() {
  const { legal } = await site();
  return pageMetadata("/terms", "Terms of Service | Fatma Hospital", "Terms for using the Fatma Hospital website and online services.", { index: Boolean(legal.terms.trim()) });
}

export default async function TermsPage() {
  const { HOSPITAL_CONFIG } = (await site());
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle="Information about using the Fatma Hospital website and its online services."
    >
      {(await site()).legal.terms ? <p className="whitespace-pre-wrap">{(await site()).legal.terms}</p> : <>
      <section>
        <h2 className="text-xl font-bold text-slate-900">Draft status</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          This page is a placeholder and is not an approved legal agreement.
          Hospital administration and legal counsel should review and replace
          this content before production use.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-bold text-slate-900">Website information</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          Website content is provided for general information and does not
          replace assessment or advice from a qualified healthcare
          professional. Services, schedules, and availability should be
          confirmed directly with the hospital.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-bold text-slate-900">Appointments and urgent care</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          A reference records a request. Staff must confirm the appointment time
          or verify identity and report ownership before releasing a report.
          Online requests are unsuitable for emergencies.
          For emergencies, call {HOSPITAL_CONFIG.emergencyDisplay}.
        </p>
      </section>
      </>}
    </LegalPageShell>
  );
}
