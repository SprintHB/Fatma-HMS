import { reviewVersion } from "@/lib/reviewVersion";
import ReviewRefresh from "@/components/ReviewRefresh";
import { site } from "@/lib/store";
import { SiteProvider } from "@/lib/site-context";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import HmsModals from "@/components/modals/HmsModals";
import { origin } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: "Fatma Hospital | Purnea, Bihar",
  description:
    "A complete multispeciality hospital with trauma centre in Line Bazar, Purnea, Bihar.",
  icons: {
    icon: "/images/fatma_hospital_logo.webp",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const version = await reviewVersion();
  const {
    HOSPITAL_CONFIG,
    departments,
    DOCTORS,
    navigation,
    centreListings,
    CENTRES_OF_EXCELLENCE,
    SPECIALITIES,
  } = await site();
  return (
    <html lang="en-IN">
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${jakarta.variable} font-sans antialiased`}
      >
        {version && <ReviewRefresh version={version} />}
        <SiteProvider
          value={{
            publicOnly: false,
            HOSPITAL_CONFIG,
            departments,
            DOCTORS,
            navigation,
            centreListings,
            CENTRES_OF_EXCELLENCE,
            SPECIALITIES,
          }}
        >
          <HmsModals>{children}</HmsModals>
        </SiteProvider>
      </body>
    </html>
  );
}
