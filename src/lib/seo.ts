import type { Metadata } from "next";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";

// Use one deployment-controlled origin, independent of incoming Host headers.
export const origin = new URL(
  process.env.SITE_URL || HOSPITAL_CONFIG.websiteUrl,
).origin;
export const absolute = (path: string) => new URL(path, origin).href;
export const hospitalId = absolute("/#hospital");

export function pageMetadata(
  path: string,
  title: string,
  description: string,
  options: {
    image?: string;
    published?: string;
    index?: boolean;
  } = {},
): Metadata {
  const url = absolute(path);
  const image = absolute(options.image || "/images/Fatma_Hospital.webp");
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: {
      index: options.index ?? true,
      follow: true,
      "max-image-preview": "large",
    },
    openGraph: {
      ...(options.published
        ? { type: "article", publishedTime: options.published }
        : { type: "website" }),
      url,
      title,
      description,
      locale: "en_IN",
      siteName: HOSPITAL_CONFIG.name,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
