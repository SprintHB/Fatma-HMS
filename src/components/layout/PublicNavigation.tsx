import { site } from "@/lib/store";
import HeaderMenu from "./Navbar";
import FooterLinks from "./Footer";

// Share the request-cached catalog across public pages without loading CMS data in the admin layout.
export async function Navbar() {
  return <HeaderMenu showIvf={(await site()).ivf.published} />;
}

export async function Footer() {
  return <FooterLinks showIvf={(await site()).ivf.published} />;
}
