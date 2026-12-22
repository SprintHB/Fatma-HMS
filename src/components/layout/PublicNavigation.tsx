import { publicCampaign } from "@/lib/campaignStore";
import { site } from "@/lib/store";
import { PublicContactScope } from "./PublicContactScope";
import HeaderMenu from "./Navbar";
import FooterLinks from "./Footer";

// Share the request-cached catalog across public pages without loading CMS data in the admin layout.
export async function Navbar() {
  return <HeaderMenu showCampaign={!!await publicCampaign()} showIvf={(await site()).ivf.published} />;
}

export async function Footer() {
  const content = await site();
  return <PublicContactScope><FooterLinks
    showCampaign={!!await publicCampaign()}
    showIvf={content.ivf.published}
    showPackages={content.homepage.sections.includes("HealthPackages") && content.healthPackages.length > 0}
  /></PublicContactScope>;
}
