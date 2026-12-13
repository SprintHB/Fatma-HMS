import StructuredData from "@/components/StructuredData";
import { absolute, hospitalId, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/store";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import DoctorsPageClient from "@/components/doctors/DoctorsPageClient";

export const metadata = pageMetadata(
  "/doctors",
  "Find a Doctor in Purnea | Fatma Hospital",
  "Search Fatma Hospital's doctor directory by name or speciality. View qualifications, OPD schedules and appointment options in Purnea, Bihar.",
);

export default async function DoctorsPage() {
  const { DOCTORS } = await site();
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <StructuredData
        nodes={[
          {
            "@type": "ItemList",
            name: "Fatma Hospital doctors",
            itemListElement: DOCTORS.filter(d => d.showInDirectory).map((doctor, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Person",
                name: doctor.name,
                jobTitle: doctor.title,
                url: absolute("/doctors#" + doctor.id),
                image: doctor.image ? absolute(doctor.image) : undefined,
                worksFor: {
                  "@type": "Hospital",
                  "@id": hospitalId,
                  name: "Fatma Hospital",
                },
              },
            })),
          },
        ]}
      />
      <DoctorsPageClient />
      <Footer />
    </>
  );
}
