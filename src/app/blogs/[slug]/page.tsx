import StructuredData from "@/components/StructuredData";
import { absolute, hospitalId, pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import BlogDetailClient from "@/components/blogs/BlogDetailClient";
import { toBlogCardPost } from "@/components/blogs/blogPostUtils";
import { site } from "@/lib/store";

type BlogArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: BlogArticlePageProps): Promise<Metadata> {
  const { BLOG_POSTS } = await site();
  const { slug } = await params;
  const post = BLOG_POSTS.find((item) => item.slug === slug);
  if (!post) notFound();

  return pageMetadata("/blogs/" + post.slug, post.title, post.summary, {
    image: post.coverImage,
    published: post.publishedAt,
  });
}

export default async function BlogArticlePage({
  params,
}: BlogArticlePageProps) {
  const { BLOG_POSTS, DOCTORS, departments } = await site();
  const { slug } = await params;
  const post = BLOG_POSTS.find((item) => item.slug === slug);
  if (!post) notFound();
  const author = DOCTORS.find((doctor) => doctor.id === post.authorId);
  if (!author)
    throw new Error(`Blog author not found for article "${post.slug}".`);
  const authorDepartment = departments.find(
    (department) => department.id === author.departmentId,
  );
  if (!authorDepartment)
    throw new Error(`Department not found for blog author "${author.id}".`);

  const relatedPosts = [
    ...BLOG_POSTS.filter(
      (item) => item.slug !== post.slug && item.category === post.category,
    ),
    ...BLOG_POSTS.filter(
      (item) => item.slug !== post.slug && item.category !== post.category,
    ).sort((first, second) =>
      second.publishedAt.localeCompare(first.publishedAt),
    ),
  ]
    .slice(0, 2)
    .map((post) => toBlogCardPost(post, DOCTORS));

  return (
    <>
      <StructuredData
        nodes={[
          {
            "@type": "BlogPosting",
            headline: post.title,
            description: post.summary,
            articleSection: post.category,
            mainEntityOfPage: absolute("/blogs/" + post.slug),
            image: absolute(post.coverImage),
            datePublished: post.publishedAt,
            author: {
              "@type": "Person",
              name: author.name,
              url: absolute("/doctors#" + author.id),
            },
            publisher: {
              "@type": "Hospital",
              "@id": hospitalId,
              name: "Fatma Hospital",
            },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: absolute("/"),
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Health Blog",
                item: absolute("/blogs"),
              },
              { "@type": "ListItem", position: 3, name: post.title },
            ],
          },
        ]}
      />
      <TopUtilityBar />
      <Navbar />
      <BlogDetailClient
        post={post}
        doctor={author}
        departmentName={authorDepartment.name}
        relatedPosts={relatedPosts}
      />
      <Footer />
    </>
  );
}
