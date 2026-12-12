import { pageMetadata } from "@/lib/seo";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactPageClient from "@/components/contact/ContactPageClient";

export const metadata = pageMetadata(
  "/contact",
  "Contact Fatma Hospital | Line Bazar, Purnea",
  "Find directions to Fatma Hospital on NH-31 near Kaptan Pul, Purnea. Check OPD hours, emergency numbers and patient enquiry options.",
);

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
