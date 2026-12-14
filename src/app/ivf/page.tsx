import { notFound } from "next/navigation";
import { site } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { FertilityHighlight } from "@/components/about/HospitalContent";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export async function generateMetadata() {
  const { ivf } = await site();
  if (!ivf.published) notFound();
  return pageMetadata("/ivf", "IVF & Fertility Care | Fatma Hospital", ivf.overview, { image: ivf.image || undefined });
}

export default async function FertilityPage() {
  if (!(await site()).ivf.published) notFound();
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main><FertilityHighlight detail /></main>
      <Footer />
    </>
  );
}
