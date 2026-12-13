import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { site } from "@/lib/store";
import BlogArticleCard from "@/components/blogs/BlogArticleCard";
import { toBlogCardPost } from "@/components/blogs/blogPostUtils";

export default async function HealthBlogPreview() {
  const { BLOG_POSTS, DOCTORS } = (await site());
  const latestPosts = [...BLOG_POSTS]
    .sort((first, second) => second.publishedAt.localeCompare(first.publishedAt))
    .slice(0, 3)
    .map(post => toBlogCardPost(post, DOCTORS));

  return (
    <section className="bg-white section-space" aria-labelledby="health-blog-heading">
      <div className="section-wrap">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Knowledge for healthier decisions</p>
            <h2 id="health-blog-heading" className="section-title">Health Blog &amp; Patient Guides</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              Doctor-reviewed education from Fatma Hospital to help you prepare questions and understand your care.
            </p>
          </div>
          <Link prefetch={false} href="/blogs" className="inline-flex items-center gap-2 text-sm font-bold text-teal-800 transition-colors hover:text-teal-900">
            View All Articles <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-6 grid items-stretch gap-4 md:grid-cols-3">
          {latestPosts.map((post) => <BlogArticleCard key={post.slug} post={post} />)}
        </div>
      </div>
    </section>
  );
}
