import { pageMetadata } from "@/lib/seo";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import BlogsPageClient from "@/components/blogs/BlogsPageClient";
import PageHero from "@/components/ui/PageHero";
import { site } from "@/lib/store";
import { toBlogCardPost } from "@/components/blogs/blogPostUtils";

export const metadata = pageMetadata(
  "/blogs",
  "Health Blog & Patient Guides | Fatma Hospital",
  "Read patient guides from Fatma Hospital in Purnea on pregnancy, maternity care, surgery and urology.",
);

export default async function BlogsPage() {
  const { BLOG_POSTS, DOCTORS } = (await site());
  const listingPosts = BLOG_POSTS
    .slice()
    .sort((first, second) => second.publishedAt.localeCompare(first.publishedAt))
    .map(post => toBlogCardPost(post, DOCTORS));

  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main>
        <PageHero
          eyebrow="HEALTH BLOG & PATIENT GUIDES"
          title="Health Blog & Patient Guides"
          subtitle="Doctor-reviewed health education from Fatma Hospital, Purnea—clear, practical information to help you prepare questions and talk with your care team."
          breadcrumbLabel="Health Blog"
          variant="blogs"
        />
        <BlogsPageClient posts={listingPosts} />
      </main>
      <Footer />
    </>
  );
}
