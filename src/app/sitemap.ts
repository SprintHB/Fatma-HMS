import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { publicCampaign } from "@/lib/campaignStore";
import { getPublicAnnouncementsFeed } from "@/lib/publicAnnouncements";
import { site } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ BLOG_POSTS, legal, ivf }, feed, campaign] = await Promise.all([
    site(),
    getPublicAnnouncementsFeed(),
    publicCampaign(),
  ]);

  const announcementPaths = Array.from(
    new Set(
      feed
        .filter((item) => item.sectionGroup !== "hiring" && Boolean(item.slug))
        .map((item) => `/announcements/${encodeURIComponent(item.slug)}`),
    ),
  );

  const paths = [
    "/",
    "/about",
    "/announcements",
    ...announcementPaths,
    "/about/leadership",
    "/doctors",
    "/specialities",
    "/contact",
    "/privacy-policy",
    "/terms-and-conditions",
    "/data-deletion",
    "/gallery",
    "/blogs",
    "/careers",
    ...BLOG_POSTS.map((post) => "/blogs/" + post.slug),
  ];
  if (ivf.published) paths.push("/ivf");
  if (campaign) paths.push("/ayushman-bharat");
  if (legal.privacy.trim()) paths.push("/privacy");
  if (legal.terms.trim()) paths.push("/terms");
  return paths.map((path) => ({ url: absolute(path) }));
}
