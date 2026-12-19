import type { ReactNode } from "react";
import { SiteProvider } from "@/lib/site-context";
import { site } from "@/lib/store";

// The root layout uses bundled defaults so admin routes never need the public CMS.
export async function PublicContactScope({ children }: { children: ReactNode }) {
  const { HOSPITAL_CONFIG, DOCTORS, centreListings, SPECIALITIES } = await site();
  return <SiteProvider value={{ HOSPITAL_CONFIG, DOCTORS, centreListings, SPECIALITIES }}>
    {children}
  </SiteProvider>;
}
