import { site } from "@/lib/store";
import { notFound } from "next/navigation";
import Campaign from "@/components/Campaign";
import { publicCampaign } from "@/lib/campaignStore";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";

import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/ayushman-bharat", "Ayushman Bharat | Fatma Hospital",
  "Ask about Ayushman Bharat eligibility, treatment coverage and hospital participation before your visit.");

export default async function Page({searchParams}:{searchParams:Promise<{lang?:string}>}) {
  const copy = await publicCampaign();
  if (!copy) notFound();
  return <><TopUtilityBar/><Navbar/><main><Campaign address={(await site()).HOSPITAL_CONFIG.address} copy={copy} detail hindi={(await searchParams).lang==="hi"}/></main><Footer/></>;
}
