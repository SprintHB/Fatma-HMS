import type { Metadata } from "next";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import DoctorsPageClient from "@/components/doctors/DoctorsPageClient";

export const metadata: Metadata = {
  title: "Doctors & Specialists | Fatma Hospital, Purnea",
  description:
    "Meet the 13 specialists at Fatma Hospital in Line Bazar, Purnea, including surgery, obstetrics, nephrology, neurosurgery, paediatrics and emergency care.",
};

export default function DoctorsPage() {
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <DoctorsPageClient />
      <Footer />
    </>
  );
}
