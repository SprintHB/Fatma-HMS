import type { Metadata } from "next";
import LegalPageShell from "@/components/legal/LegalPageShell";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";

export const metadata: Metadata = {
  title: "Terms of Service | Fatma Hospital",
  description: "Terms information for use of the Fatma Hospital website.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle="Information about using the Fatma Hospital website and its online services."
    >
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
          Online appointment and enquiry interactions are demonstration
          interfaces and do not confirm a booking or contact hospital staff.
          For emergencies, call {HOSPITAL_CONFIG.emergencyDisplay}.
        </p>
      </section>
    </LegalPageShell>
  );
}
