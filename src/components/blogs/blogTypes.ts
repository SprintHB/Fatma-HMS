import type { BlogPost } from "@/data/hospitalData";

export type BlogCardPost = Pick<
  BlogPost,
  "slug" | "title" | "category" | "summary" | "readTime" | "authorId" | "coverImage"
> & {
  authorName: string;
  authorQualification: string;
};
