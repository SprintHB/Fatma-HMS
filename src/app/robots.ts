import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  // Let crawlers read the noindex tags on sign-in screens.
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/portal", "/api/enquiry", "/api/report/"],
    },
    sitemap: absolute("/sitemap.xml"),
  };
}
