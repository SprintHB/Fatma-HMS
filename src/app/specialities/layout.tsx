import { pageMetadata } from "@/lib/seo";
import { SiteProvider } from "@/lib/site-context";
import { site } from "@/lib/store";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";

export const metadata = pageMetadata(
  "/specialities",
  "Medical Specialities in Purnea | Fatma Hospital",
  "Explore specialist departments at Fatma Hospital in Purnea, find available services and see how to request an OPD consultation.",
);

export default async function SpecialitiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { hospitalImages, SPECIALITIES } = await site();
  return (
    <SiteProvider value={{ hospitalImages, SPECIALITIES }}>
      <TopUtilityBar />
      <Navbar />
      <main>{children}</main>
      <Footer />
    </SiteProvider>
  );
}
