import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { site } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { BLOG_POSTS, legal } = await site();
  const paths = [
    "/",
    "/about",
    "/doctors",
    "/specialities",
    "/contact",
    "/gallery",
    "/blogs",
    "/careers",
    ...BLOG_POSTS.map((post) => "/blogs/" + post.slug),
  ];
  if (legal.privacy.trim()) paths.push("/privacy");
  if (legal.terms.trim()) paths.push("/terms");
  return paths.map((path) => ({ url: absolute(path) }));
}
