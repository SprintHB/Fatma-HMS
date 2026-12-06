import { DOCTORS, type BlogPost } from "@/data/hospitalData";
import type { BlogCardPost } from "@/components/blogs/blogTypes";

export function toBlogCardPost(post: BlogPost): BlogCardPost {
  const author = DOCTORS.find((doctor) => doctor.id === post.authorId);
  if (!author) throw new Error(`Blog author not found for article "${post.slug}".`);

  const { slug, title, category, summary, readTime, authorId, coverImage } = post;
  return {
    slug,
    title,
    category,
    summary,
    readTime,
    authorId,
    coverImage,
    authorName: author.name,
    authorQualification: author.qualification,
  };
}
