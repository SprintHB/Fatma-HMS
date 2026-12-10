import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import HmsModals from "@/components/modals/HmsModals";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(HOSPITAL_CONFIG.websiteUrl),
  title: "Fatma Hospital | Purnea, Bihar",
  description: "A complete multispeciality hospital with trauma centre in Line Bazar, Purnea, Bihar.",
  icons: {
    icon: "/images/fatma_hospital_logo.webp",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jakarta.variable} font-sans antialiased`}>
        <HmsModals>{children}</HmsModals>
      </body>
    </html>
  );
}
