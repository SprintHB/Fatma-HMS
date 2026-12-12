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
//import FaqSection from "@/components/home/FaqSection";
import InsuranceAndTPA from "@/components/home/InsuranceAndTPA";
import HospitalGallery from "@/components/home/HospitalGallery";

export default function HomePage() {
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main>
        <HeroSection />
        <AboutTrustSection />
        <CentresOfExcellence />
        <HospitalStatsBar />
        <DoctorsDirectory />
        <CallbackBanner />
        <HealthPackages />
        <HospitalGallery />
        <TestimonialsAndTPA />
        <HealthBlogPreview />
        {/* <FaqSection /> */}
        <InsuranceAndTPA />
      </main>
      <Footer />
    </>
  );
}
