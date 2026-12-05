import type { Metadata } from "next";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactPageClient from "@/components/contact/ContactPageClient";

export const metadata: Metadata = {
  title: "Contact Fatma Hospital | Line Bazar, Purnea, Bihar",
  description:
    "Contact Fatma Hospital at NH-31, Line Bazar, Near Kaptan Pul, Purnea for 24/7 emergency, helpline, OPD and patient-care assistance.",
};

export default function ContactPage() {
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <ContactPageClient />
      <Footer />
    </>
  );
}
