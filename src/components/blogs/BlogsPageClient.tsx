"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import BlogArticleCard from "@/components/blogs/BlogArticleCard";
import type { BlogCardPost } from "@/components/blogs/blogTypes";

export default function BlogsPageClient({ posts }: { posts: BlogCardPost[] }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Articles");

  const categories = useMemo(
    () => ["All Articles", ...Array.from(new Set(posts.map((post) => post.category)))],
    [posts],
  );
  const filteredPosts = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase();
    return posts.filter((post) => {
      const matchesCategory = activeCategory === "All Articles" || post.category === activeCategory;
      const matchesQuery =
        !searchTerm ||
        post.title.toLocaleLowerCase().includes(searchTerm) ||
        post.category.toLocaleLowerCase().includes(searchTerm) ||
        post.summary.toLocaleLowerCase().includes(searchTerm);
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, posts, query]);

  return (
    <section className="bg-white py-8 md:py-12">
      <div className="section-wrap">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">Browse patient guides</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[#0F172A] sm:text-3xl">
              Health information for your next conversation
            </h2>
          </div>
          <label className="relative block w-full lg:max-w-sm">
            <span className="sr-only">Search articles by title or topic</span>
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title or topic"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            />
          </label>
        </div>

        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter articles by category">
          {categories.map((category) => {
            const selected = activeCategory === category;
            return (
              <button
                type="button"
                key={category}
                aria-pressed={selected}
                onClick={() => setActiveCategory(category)}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
                  selected
                    ? "border-teal-700 bg-teal-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-600/35 hover:bg-teal-50/60 hover:text-teal-800"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-xs text-slate-500" aria-live="polite">
          Showing {filteredPosts.length} {filteredPosts.length === 1 ? "article" : "articles"}
        </p>

        {filteredPosts.length > 0 ? (
          <div className="mt-4 grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPosts.map((post) => <BlogArticleCard key={post.slug} post={post} />)}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-5 py-14 text-center">
            <h3 className="text-lg font-bold text-[#0F172A]">No articles found</h3>
            <p className="mt-2 text-sm text-slate-600">Try another title or topic, or choose a different category.</p>
          </div>
        )}
      </div>
    </section>
  );
}
