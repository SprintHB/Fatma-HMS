import Campaign from "@/components/Campaign";
import { publicCampaign } from "@/lib/campaignStore";
import { FertilityHighlight } from "@/components/about/HospitalContent";
import StructuredData from "@/components/StructuredData";
import { absolute, hospitalId, pageMetadata } from "@/lib/seo";
import { SiteProvider } from "@/lib/site-context";
import { site } from "@/lib/store";
import { GALLERY_IMAGES } from "@/data/hospitalData";
import Image from "next/image";
export async function generateMetadata() {
  const { title, description, image } = (await site()).seo;
  return pageMetadata("/", title, description, { image });
}
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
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

import { achievementPath } from "@/lib/announcements";
import { photoUrl } from "@/lib/achievementPhotos";
import { AnnouncementStrip } from "@/components/AnnouncementViews";
import { publicAnnouncements } from "@/lib/announcementStore";

export default async function HomePage({searchParams}: {searchParams: Promise<{samples?:string}>}) {
  const samples = (await searchParams).samples === "1";
  const announcements = publicAnnouncements(samples);
  const {
    HOSPITAL_CONFIG: hospital,
    centreListings,
    homepage,
    ivf,
    DOCTORS,
    hospitalImages,
    hospitalFaqs,
    CASHLESS_PARTNERS,
    healthPackages,
    testimonials,
  } = await site();
  const [campaign, notices] = await Promise.all([publicCampaign(), announcements]);
  const strip = notices.filter(a => a.homepage).slice(0, 3).map(({id,title,label,href,award,summary}) =>
    award ? {id,title,href:achievementPath(award),label:"View Achievement",image:photoUrl(award.featured),summary} : {id,title,label,href});
  const { sections, gallery } = homepage;
  return (
    <>
      <StructuredData
        nodes={[
          {
            "@type": "Hospital",
            "@id": hospitalId,
            name: hospital.name,
            url: absolute("/"),
            telephone: hospital.phone || undefined,
            email: hospital.email,
            address: hospital.address,
            image: absolute(hospitalImages.about),
            logo: absolute("/images/fatma_hospital_logo.webp"),
          },
          {
            "@type": "WebSite",
            url: absolute("/"),
            name: hospital.name,
            publisher: { "@id": hospitalId },
            inLanguage: "en-IN",
          },
          ...(sections.includes("FaqSection") && hospitalFaqs.length
            ? [
                {
                  "@type": "FAQPage",
                  mainEntity: hospitalFaqs.map(({ question, answer }) => ({
                    "@type": "Question",
                    name: question,
                    acceptedAnswer: { "@type": "Answer", text: answer },
                  })),
                },
              ]
            : []),
        ]}
      />
      <TopUtilityBar />
      <Navbar />
      <SiteProvider
        value={{
          homepage,
          centreListings,
          DOCTORS,
          hospitalImages,
          hospitalFaqs,
          CASHLESS_PARTNERS,
          healthPackages,
          testimonials,
        }}
      >
        <main>
          {strip.length > 0 && <AnnouncementStrip items={strip} samples={samples} />}
          {sections.includes("HeroSection") ? (
            <HeroSection />
          ) : (
            <h1 className="section-wrap py-6 text-3xl font-bold">
              {hospital.name}
            </h1>
          )}
          {sections.includes("AboutTrustSection") && <AboutTrustSection />}
          {campaign && <Campaign copy={campaign} />}
          {sections.includes("CentresOfExcellence") && <CentresOfExcellence />}
          {ivf.published && <FertilityHighlight service={ivf} />}
          {sections.includes("HospitalStatsBar") && <HospitalStatsBar />}
          {sections.includes("DoctorsDirectory") && DOCTORS.some(d => d.showOnHomepage) && <DoctorsDirectory />}
          {sections.includes("TestimonialsAndTPA") && <TestimonialsAndTPA />}
          {sections.includes("CallbackBanner") && <CallbackBanner />}
          {sections.includes("HealthPackages") && <HealthPackages />}
          {sections.includes("Gallery") && (
            <HospitalGallery
              featuredImages={GALLERY_IMAGES.filter(image => image.featured)}
              total={GALLERY_IMAGES.length}
            />
          )}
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
          {sections.includes("HealthBlogPreview") && <HealthBlogPreview />}
          {sections.includes("FaqSection") && <FaqSection />}
          {sections.includes("InsuranceAndTPA") && <InsuranceAndTPA />}
        </main>
      </SiteProvider>
      <Footer />
    </>
  );
}
