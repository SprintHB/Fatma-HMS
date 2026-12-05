import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import HmsModals from "@/components/modals/HmsModals";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "Fatma Hospital | Purnea, Bihar",
  description: "A complete multispeciality hospital with trauma centre in Line Bazar, Purnea, Bihar.",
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
