import { SiteProvider } from "@/lib/site-context";
import { site } from "@/lib/store";
import Image from "next/image";
export async function generateMetadata() {
  const { title, description, image } = (await site()).seo;
  return {
    title,
    description,
    openGraph: { title, description, images: [image] },
  };
}
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/home/HeroSection";
import AboutTrustSection from "@/components/home/AboutTrustSection";
import CentresOfExcellence from "@/components/home/CentresOfExcellence";
import HospitalStatsBar from "@/components/home/HospitalStatsBar";
import DoctorsDirectory from "@/components/home/DoctorsDirectory";
import CallbackBanner from "@/components/home/CallbackBanner";
import HealthPackages from "@/components/home/HealthPackages";
import TestimonialsAndTPA from "@/components/home/TestimonialsAndTPA";
import HealthBlogPreview from "@/components/home/HealthBlogPreview";
import FaqSection from "@/components/home/FaqSection";
import InsuranceAndTPA from "@/components/home/InsuranceAndTPA";
import HospitalGallery from "@/components/home/HospitalGallery";

export default async function HomePage() {
  const {
    homepage,
    hospitalImages,
    hospitalFaqs,
    CASHLESS_PARTNERS,
    healthPackages,
    testimonials,
  } = await site();
  const { sections, gallery } = homepage;
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <SiteProvider
        value={{
          homepage,
          hospitalImages,
          hospitalFaqs,
          CASHLESS_PARTNERS,
          healthPackages,
          testimonials,
        }}
      >
        <main>
          {sections.includes("HeroSection") && <HeroSection />}
          {sections.includes("AboutTrustSection") && <AboutTrustSection />}
          {sections.includes("CentresOfExcellence") && <CentresOfExcellence />}
          {sections.includes("HospitalStatsBar") && <HospitalStatsBar />}
          {sections.includes("DoctorsDirectory") && <DoctorsDirectory />}
          {sections.includes("CallbackBanner") && <CallbackBanner />}
          {sections.includes("HealthPackages") && <HealthPackages />}
          {sections.includes("Gallery") && <HospitalGallery />}
          {sections.includes("TestimonialsAndTPA") && <TestimonialsAndTPA />}
          {sections.includes("HealthBlogPreview") && <HealthBlogPreview />}
          {sections.includes("FaqSection") && <FaqSection />}
          {sections.includes("InsuranceAndTPA") && <InsuranceAndTPA />}
          {sections.includes("Gallery") && gallery.length > 0 && (
            <section className="section-wrap grid gap-4 py-10 md:grid-cols-3">
              {gallery.map((src) => (
                <Image
                  key={src}
                  src={src}
                  sizes="(max-width: 767px) 100vw, 33vw"
                  width={600}
                  height={400}
                  alt="Hospital gallery"
                  className="rounded-xl"
                />
              ))}
            </section>
          )}
        </main>
      </SiteProvider>
      <Footer />
    </>
  );
}
