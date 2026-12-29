import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import type { BlogCardPost } from "@/components/blogs/blogTypes";

export default function BlogArticleCard({ post }: { post: BlogCardPost }) {
  return (
    <article className="clinical-card group flex h-full flex-col overflow-hidden">
      <Link prefetch={false} href={`/blogs/${post.slug}`} aria-label={`Read ${post.title}`} className="relative block aspect-[16/9] overflow-hidden bg-slate-100">
        <Image
          unoptimized={post.coverImage.startsWith("/api/")} src={post.coverImage}
          alt=""
          fill
          sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-teal-600/15 bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-800">
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Clock3 size={14} aria-hidden="true" /> {post.readTime}
          </span>
        </div>
        <h3 className="mt-4 text-lg font-bold leading-6 text-[#0F172A]">
          <Link prefetch={false} href={`/blogs/${post.slug}`} className="transition-colors hover:text-teal-800">
            {post.title}
          </Link>
        </h3>
        <p className="mt-3 text-sm leading-6 text-slate-600">{post.summary}</p>
        <div className="mt-auto pt-5">
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-800">{post.authorName}</p>
            <p className="mt-1 line-clamp-1 text-[11px] leading-4 text-slate-500">{post.authorQualification}</p>
          </div>
          <Link prefetch={false} href={`/blogs/${post.slug}`} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-teal-800 transition-colors hover:text-teal-900">
            Read Article <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
