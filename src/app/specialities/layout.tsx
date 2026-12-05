import HmsModals from "@/components/modals/HmsModals";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SpecialitiesPage from "./page";

export default function SpecialitiesLayout() {
  return (
    <HmsModals>
      <TopUtilityBar />
      <Navbar />
      <main>
        <SpecialitiesPage />
      </main>
      <Footer />
    </HmsModals>
  );
}