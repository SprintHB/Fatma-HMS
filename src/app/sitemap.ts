import { achievements } from "@/lib/announcementStore";
import { achievementPath } from "@/lib/announcements";
import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { publicCampaign } from "@/lib/campaignStore";
import { site } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { BLOG_POSTS, legal, ivf } = await site();
  const paths = [
    "/",
    "/about",
    "/announcements",
    ...(await achievements()).filter(a=>a.status==="published").map(a=>achievementPath(a.award)),
    "/about/leadership",
    "/doctors",
    "/specialities",
    "/contact",
    "/gallery",
    "/blogs",
    "/careers",
    ...BLOG_POSTS.map((post) => "/blogs/" + post.slug),
  ];
  if (await publicCampaign()) paths.push("/ayushman-bharat");
  if (ivf.published) paths.push("/ivf");
  if (legal.privacy.trim()) paths.push("/privacy");
  if (legal.terms.trim()) paths.push("/terms");
  return paths.map((path) => ({ url: absolute(path) }));
}
