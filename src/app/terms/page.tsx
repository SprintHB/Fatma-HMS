import NoticePage from "@/components/legal/NoticePage";
import { terms } from "@/components/legal/notices";
import { pageMetadata } from "@/lib/seo";
import LegalPageShell from "@/components/legal/LegalPageShell";
import { site } from "@/lib/store";

export async function generateMetadata() {
  const { legal } = await site();
  return pageMetadata("/terms", "Terms of Service | Fatma Hospital", "Terms for using the Fatma Hospital website and online services.", { index: Boolean(legal.terms.trim()) });
}

export default async function TermsPage() {
  const { legal } = await site();
  if (!legal.terms.trim()) return <NoticePage notice={terms} />;
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle="Information about using the Fatma Hospital website and its online services."
    >
      <p className="whitespace-pre-wrap">{legal.terms}</p>
    </LegalPageShell>
  );
}
