import NoticePage from "@/components/legal/NoticePage";
import { privacy } from "@/components/legal/notices";
import { site } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import LegalPageShell from "@/components/legal/LegalPageShell";

export async function generateMetadata() {
  const { legal } = await site();
  return pageMetadata("/privacy", "Privacy Policy | Fatma Hospital", "Privacy information for visitors to the Fatma Hospital website.", { index: Boolean(legal.privacy.trim()) });
}

export default async function PrivacyPage() {
  const { legal } = await site();
  if (!legal.privacy.trim()) return <NoticePage notice={privacy} />;
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle="Learn how information is intended to be handled when you use the Fatma Hospital website."
    >
      <p className="whitespace-pre-wrap">{legal.privacy}</p>
    </LegalPageShell>
  );
}
