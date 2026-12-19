import { publicCampaign } from "@/lib/campaignStore";
import { site } from "@/lib/store";
import { SiteProvider } from "@/lib/site-context";
import { pageMetadata } from "@/lib/seo";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import ContactPageClient from "@/components/contact/ContactPageClient";

export const metadata = pageMetadata(
  "/contact",
  "Contact Fatma Hospital | Line Bazar, Purnea",
  "Find directions to Fatma Hospital on NH-31 near Kaptan Pul, Purnea. Check OPD hours, emergency numbers and patient enquiry options.",
);

export default async function ContactPage() {
  const { HOSPITAL_CONFIG, ivf, followUpDesk } = await site();
  return (
    <SiteProvider value={{ HOSPITAL_CONFIG }}>
      <TopUtilityBar />
      <Navbar />
      <ContactPageClient followUpDesk={followUpDesk} showIvf={ivf.published} showAyushman={!!await publicCampaign()} />
      <Footer />
    </SiteProvider>
  );
}
