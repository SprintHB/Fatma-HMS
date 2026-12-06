import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import BlogDetailClient from "@/components/blogs/BlogDetailClient";
import { toBlogCardPost } from "@/components/blogs/blogPostUtils";
import { BLOG_POSTS, DOCTORS, departments } from "@/data/hospitalData";

type BlogArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((item) => item.slug === slug);
  if (!post) notFound();

  return {
    title: `${post.title} | Fatma Hospital`,
    description: post.summary,
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      images: [post.coverImage],
      publishedTime: post.publishedAt,
    },
  };
}

export default async function BlogArticlePage({ params }: BlogArticlePageProps) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((item) => item.slug === slug);
  if (!post) notFound();
  const author = DOCTORS.find((doctor) => doctor.id === post.authorId);
  if (!author) throw new Error(`Blog author not found for article "${post.slug}".`);
  const authorDepartment = departments.find((department) => department.id === author.departmentId);
  if (!authorDepartment) throw new Error(`Department not found for blog author "${author.id}".`);

  const relatedPosts = [
    ...BLOG_POSTS.filter((item) => item.slug !== post.slug && item.category === post.category),
    ...BLOG_POSTS.filter((item) => item.slug !== post.slug && item.category !== post.category)
      .sort((first, second) => second.publishedAt.localeCompare(first.publishedAt)),
  ]
    .slice(0, 2)
    .map(toBlogCardPost);

  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <BlogDetailClient post={post} doctor={author} departmentName={authorDepartment.name} relatedPosts={relatedPosts} />
      <Footer />
    </>
  );
}
