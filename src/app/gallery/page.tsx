import { site } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import GalleryBrowser from "@/components/gallery/GalleryBrowser";

export const metadata = pageMetadata(
  "/gallery",
  "Hospital Facilities & Photo Gallery | Fatma Hospital, Purnea",
  "View photos of Fatma Hospital in Purnea, including reception, inpatient rooms, diagnostic facilities and intensive care units.",
);

export default async function GalleryPage() {
  const { homepage } = await site();
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main>
        <section className="border-b border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-50 hero-space">
          <div className="section-wrap">
            <nav aria-label="Breadcrumb" className="mb-5">
              <ol className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-500 shadow-sm">
                <li><Link prefetch={false} href="/" className="transition-colors hover:text-teal-700">Home</Link></li>
                <li aria-hidden="true" className="text-slate-300">/</li>
                <li aria-current="page" className="text-teal-800">Gallery</li>
              </ol>
            </nav>
            <p className="text-[11px] font-bold uppercase tracking-[.18em] text-teal-700">
              Infrastructure &amp; Facilities
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Fatma Hospital Gallery
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Take a closer look at our care environments, diagnostic facilities and patient spaces.
            </p>
          </div>
        </section>
        <GalleryBrowser photos={homepage.sections.includes("Gallery") ? homepage.gallery : []} />
      </main>
      <Footer />
    </>
  );
}
