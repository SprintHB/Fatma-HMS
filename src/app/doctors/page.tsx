import { doctorAwards } from "@/lib/announcementStore";
import Link from "next/link";
import { SiteProvider } from "@/lib/site-context";
import StructuredData from "@/components/StructuredData";
import { absolute, hospitalId, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/store";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import DoctorsPageClient from "@/components/doctors/DoctorsPageClient";

export const metadata = pageMetadata(
  "/doctors",
  "Our Medical Team | Fatma Hospital, Purnea",
  "Search Fatma Hospital's doctor directory by name or speciality. View qualifications, clinical roles and consultation options in Purnea, Bihar.",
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
      <SiteProvider value={{ DOCTORS }}>
        <DoctorsPageClient awards={await doctorAwards()} />
      </SiteProvider>
      <div className="section-wrap pb-8 text-center">
        <Link prefetch={false} href="/about/leadership" className="text-sm font-semibold text-teal-800 hover:underline">
          Meet Our Leadership &amp; Management Team <span aria-hidden="true">→</span>
        </Link>
      </div>
      <Footer />
    </>
  );
}
