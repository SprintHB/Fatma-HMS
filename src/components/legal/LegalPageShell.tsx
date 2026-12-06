import type { ReactNode } from "react";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PageHero from "@/components/ui/PageHero";

type LegalPageShellProps = {
  title: "Privacy Policy" | "Terms of Service";
  subtitle: string;
  children: ReactNode;
};

export default function LegalPageShell({
  title,
  subtitle,
  children,
}: LegalPageShellProps) {
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <PageHero
        eyebrow="PATIENT INFORMATION"
        title={title}
        subtitle={subtitle}
        breadcrumbLabel={title}
        variant="legal"
      />
      <main className="section-wrap max-w-4xl space-y-8 py-10 md:py-16">
        {children}
        <p className="border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
          Placeholder content for review. This page must be replaced with
          hospital-approved information before production use.
        </p>
      </main>
      <Footer />
    </>
  );
}
