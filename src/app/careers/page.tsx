import type { Metadata } from "next";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PageHero from "@/components/ui/PageHero";
import CareersPageClient from "@/components/careers/CareersPageClient";

export const metadata: Metadata = {
  title: "Careers & Hiring | Fatma Hospital, Purnea",
  description:
    "Explore clinical, nursing, diagnostic and hospital administration careers at Fatma Hospital in Purnea, Bihar.",
};

export default function CareersPage() {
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
      <CareersPageClient />
      <Footer />
    </>
  );
}
