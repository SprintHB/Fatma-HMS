import { SiteProvider } from "@/lib/site-context";
import { site } from "@/lib/store";
import { getPublicCareerOpenings } from "@/lib/publicAnnouncements";
import { pageMetadata } from "@/lib/seo";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import PageHero from "@/components/ui/PageHero";
import CareersPageClient from "@/components/careers/CareersPageClient";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata(
  "/careers",
  "Hospital Jobs in Purnea | Fatma Hospital Careers",
  "Explore current clinical, nursing, diagnostic and administrative openings at Fatma Hospital in Purnea, Bihar.",
);

export default async function CareersPage() {
  const [{ HOSPITAL_CONFIG }, openings] = await Promise.all([
    site(),
    getPublicCareerOpenings(),
  ]);
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <PageHero
        eyebrow="Careers & Hiring"
        title="Build Your Healthcare Career at Fatma Hospital"
        subtitle="Discover clinical, nursing, diagnostic, and hospital administration opportunities at NH-31, Purnea."
        breadcrumbLabel="Careers"
        variant="careers"
      />
      <SiteProvider value={{ HOSPITAL_CONFIG }}>
        <CareersPageClient openings={openings} />
      </SiteProvider>
      <Footer />
    </>
  );
}
