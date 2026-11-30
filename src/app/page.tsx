import HmsModals from "@/components/modals/HmsModals";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/home/HeroSection";
import AboutTrustSection from "@/components/home/AboutTrustSection";
import CentresOfExcellence from "@/components/home/CentresOfExcellence";
import DoctorsDirectory from "@/components/home/DoctorsDirectory";
import CallbackBanner from "@/components/home/CallbackBanner";
import HealthPackages from "@/components/home/HealthPackages";
import TestimonialsAndTPA from "@/components/home/TestimonialsAndTPA";

export default function HomePage() {
  return (
    <HmsModals>
      <TopUtilityBar />
      <Navbar />
      <main>
        <HeroSection />
        <AboutTrustSection />
        <CentresOfExcellence />
        <DoctorsDirectory />
        <CallbackBanner />
        <HealthPackages />
        <TestimonialsAndTPA />
      </main>
      <Footer />
    </HmsModals>
  );
}
