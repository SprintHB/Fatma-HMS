import { site } from "@/lib/store";
import type { Metadata } from "next";
import LegalPageShell from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy | Fatma Hospital",
  description: "Privacy information for the Fatma Hospital website.",
};

export default async function PrivacyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle="Learn how information is intended to be handled when you use the Fatma Hospital website."
    >
      {(await site()).legal.privacy ? <p className="whitespace-pre-wrap">{(await site()).legal.privacy}</p> : <>
      <section>
        <h2 className="text-xl font-bold text-slate-900">Draft status</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          This page is a placeholder and is not an approved privacy notice.
          Fatma Hospital must review and publish its formal privacy policy,
          including applicable data-protection requirements, before collecting
          personal information through a production website.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-bold text-slate-900">Current website forms</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          Appointment, report lookup, callback, admission, and contact
          interactions currently demonstrate front-end behavior and are not
          connected to hospital systems. Do not enter real patient, health, or
          staff information into these demo forms.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-bold text-slate-900">Information to be confirmed</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          The final notice should explain what information is collected, why it
          is used, how it is stored and protected, who it may be shared with,
          retention periods, and how people can exercise their rights or contact
          the hospital.
        </p>
      </section>
      </>}
    </LegalPageShell>
  );
}
