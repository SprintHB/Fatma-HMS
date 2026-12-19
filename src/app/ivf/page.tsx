import IvfEducation from "@/components/about/IvfEducation";
import { notFound } from "next/navigation";
import { site } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { FertilityHighlight } from "@/components/about/HospitalContent";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";

export async function generateMetadata() {
  const { ivf } = await site();
  if (!ivf.published) notFound();
  return pageMetadata("/ivf", ivf.heading + " | Fatma Hospital", ivf.overview, { image: ivf.image || undefined });
}

export default async function FertilityPage() {
  const { ivf } = await site();
  if (!ivf.published) notFound();
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main>
        <FertilityHighlight service={ivf} detail />
        {ivf.education && <IvfEducation copy={ivf.education} label={ivf.appointmentCTA} />}
      </main>
      <Footer />
    </>
  );
}
