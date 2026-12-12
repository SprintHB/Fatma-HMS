import { SiteProvider } from "@/lib/site-context";
import { site } from "@/lib/store";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default async function SpecialitiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { SPECIALITIES, hospitalImages } = await site();
  return (
    <SiteProvider value={{ SPECIALITIES, hospitalImages }}>
      <TopUtilityBar />
      <Navbar />
      <main>{children}</main>
      <Footer />
    </SiteProvider>
  );
}
