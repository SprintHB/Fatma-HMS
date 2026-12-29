"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, Stethoscope } from "lucide-react";
import type { BlogPost, Doctor } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";
import BlogArticleCard from "@/components/blogs/BlogArticleCard";
import type { BlogCardPost } from "@/components/blogs/blogTypes";

function formatPublishedDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

function getMonogram(name: string) {
  return name
    .replace(/^Dr\.\s*/, "")
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function BlogDetailClient({
  post,
  doctor,
  departmentName,
  relatedPosts,
}: {
  post: BlogPost;
  doctor: Pick<Doctor, "name" | "id" | "qualification" | "image" | "onlineBooking">;
  departmentName: string;
  relatedPosts: BlogCardPost[];
}) {
  const { openModal } = useHmsModals();

  return (
    <main className="bg-white">
      <div className="section-wrap section-compact">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
            <li><Link prefetch={false} href="/" className="transition-colors hover:text-teal-800">Home</Link></li>
            <li aria-hidden="true" className="text-slate-300">/</li>
            <li><Link prefetch={false} href="/blogs" className="transition-colors hover:text-teal-800">Health Blog</Link></li>
            <li aria-hidden="true" className="text-slate-300">/</li>
            <li aria-current="page" className="max-w-[min(60vw,32rem)] truncate text-slate-700">{post.title}</li>
          </ol>
        </nav>

        <header className="mt-7 max-w-4xl">
          <span className="inline-flex rounded-full border border-teal-600/15 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800">
            {post.category}
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-[#0F172A] sm:text-4xl lg:text-5xl">
            {post.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">{post.summary}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} className="text-teal-700" aria-hidden="true" />
              {formatPublishedDate(post.publishedAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={15} className="text-teal-700" aria-hidden="true" />
              {post.readTime}
            </span>
          </div>
        </header>

        <div className="relative mt-7 aspect-[16/8] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:mt-9">
          <Image
            unoptimized={post.coverImage.startsWith("/api/")} src={post.coverImage}
            alt="Fatma Hospital patient care"
            fill
            priority
            sizes="(min-width: 1280px) 1232px, 100vw"
            className="object-cover"
          />
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
          <article className="min-w-0 max-w-3xl">
            <section aria-labelledby="key-takeaways" className="rounded-2xl border border-teal-600/20 bg-teal-50/70 p-5 sm:p-6">
              <h2 id="key-takeaways" className="text-lg font-bold text-[#0F172A]">Key Clinical Takeaways</h2>
              <ul className="mt-4 space-y-3">
                {post.keyTakeaways.map((takeaway) => (
                  <li key={takeaway} className="flex items-start gap-3 text-sm leading-6 text-slate-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-700" aria-hidden="true" />
                    {takeaway}
                  </li>
                ))}
              </ul>
            </section>

            <div className="mt-8 space-y-8">
              {post.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#0F172A] sm:text-2xl">
                    {section.heading}
                  </h2>
                  <div className="mt-3 space-y-4 text-[15px] leading-7 text-slate-700">
                    {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  </div>
                  {section.bullets && (
                    <ul className="mt-4 space-y-2.5">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-3 text-sm leading-6 text-slate-700">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-700" aria-hidden="true" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <p className="mt-9 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs leading-5 text-slate-600">
              For educational awareness only; consult a qualified specialist for personal diagnosis.
            </p>
          </article>

          <aside className="space-y-4 lg:sticky lg:top-28">
            <section className="clinical-card p-5 sm:p-6" aria-labelledby="reviewed-by">
              <p className="text-[11px] font-bold uppercase tracking-[.14em] text-teal-800">Clinical review</p>
              <h2 id="reviewed-by" className="mt-2 text-lg font-bold text-[#0F172A]">Reviewed By Doctor</h2>
              <div className="mt-5 flex items-center gap-3">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-50 text-lg font-bold text-teal-800 ring-1 ring-inset ring-slate-900/5">
                  {doctor.image ? (
                    <Image
                      unoptimized={doctor.image.startsWith("/api/")}
                      src={doctor.image}
                      alt={`Portrait of ${doctor.name}`}
                      fill
                      sizes="56px"
                      className="object-cover object-top"
                    />
                  ) : (
                    getMonogram(doctor.name)
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">{doctor.name}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{doctor.qualification}</p>
                </div>
              </div>
              <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-600">
                <Stethoscope size={16} className="mt-1 shrink-0 text-teal-700" aria-hidden="true" />
                <span>{departmentName}</span>
              </div>
              {doctor.onlineBooking ? <button
                type="button"
                onClick={() => openModal("appointment", doctor.id)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white transition-all duration-200 hover:bg-teal-800 active:scale-[0.98]"
              >
                Book OPD Consultation
              </button> : <Link prefetch={false} className="btn-secondary mt-5 w-full" href="/contact">Contact Hospital</Link>}
            </section>

            <Link prefetch={false} href="/blogs" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 transition-colors hover:text-teal-900">
              <ArrowLeft size={15} aria-hidden="true" /> Browse all patient guides
            </Link>
          </aside>
        </div>

        {relatedPosts.length > 0 && (
          <section className="mt-14 border-t border-slate-200 pt-9" aria-labelledby="related-articles">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Continue learning</p>
                <h2 id="related-articles" className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[#0F172A]">
                  Related Health Articles
                </h2>
              </div>
              <Link prefetch={false} href="/blogs" className="inline-flex items-center gap-2 text-sm font-bold text-teal-800 hover:text-teal-900">
                All articles <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-5 grid items-stretch gap-4 md:grid-cols-2">
              {relatedPosts.map((relatedPost) => <BlogArticleCard key={relatedPost.slug} post={relatedPost} />)}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
