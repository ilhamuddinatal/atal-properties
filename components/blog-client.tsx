"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Newspaper } from "lucide-react";
import { L, fetchBlog, fetchBlogPost } from "@/lib/platform";
import type { BlogPost, Locale } from "@/lib/types";

export function BlogList({ locale }: { locale: Locale }) {
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  useEffect(() => { fetchBlog().then(setPosts); }, []);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold"><Newspaper className="text-brand-600" />{L(locale, "مقالې او لارښوونې", "Articles & guides")}</h1>
      <p className="mt-2 font-semibold text-slate-600">{L(locale, "د کور، ځمکې او ملک په اړه ګټورې لارښوونې.", "Useful guides about houses, land and property.")}</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts === null ? [1, 2, 3].map((i) => <div key={i} className="h-56 animate-pulse rounded-3xl bg-white" />)
          : posts.map((p) => (
            <Link key={p.id} href={`/${locale}/blog/${p.slug}`} className="fade-up overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200 transition hover:shadow-lg">
              {p.cover_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={p.cover_url} alt="" className="aspect-[16/9] w-full object-cover" />
                : <div className="grid aspect-[16/9] place-items-center bg-gradient-to-br from-brand-600 to-brand-900 text-white"><Newspaper size={44} /></div>}
              <div className="p-5">
                <h2 className="text-lg font-extrabold leading-7">{locale === "ps" ? p.title_ps : p.title_en}</h2>
                <p className="mt-1.5 line-clamp-2 font-semibold text-slate-600">{locale === "ps" ? p.excerpt_ps : p.excerpt_en}</p>
                <p className="mt-3 text-sm font-bold text-slate-400">{new Date(p.created_at).toLocaleDateString(locale === "ps" ? "fa-AF" : "en-GB")}</p>
              </div>
            </Link>
          ))}
      </div>
    </div>
  );
}

export function BlogDetail({ locale, slug }: { locale: Locale; slug: string }) {
  const [post, setPost] = useState<BlogPost | null | undefined>(undefined);
  useEffect(() => { fetchBlogPost(slug).then(setPost); }, [slug]);
  if (post === undefined) return <div className="mx-auto max-w-3xl px-4 pt-8"><div className="h-64 animate-pulse rounded-3xl bg-white" /></div>;
  if (!post) return <p className="p-14 text-center text-xl font-bold">{L(locale, "مقاله ونه موندل شوه.", "Article not found.")}</p>;
  return (
    <article className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
      <Link href={`/${locale}/blog`} className="flex items-center gap-1.5 font-extrabold text-brand-700">
        <ArrowLeft size={18} className="rtl:rotate-180" />{L(locale, "ټولې مقالې", "All articles")}</Link>
      <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">{locale === "ps" ? post.title_ps : post.title_en}</h1>
      <p className="mt-2 font-bold text-slate-400">{new Date(post.created_at).toLocaleDateString(locale === "ps" ? "fa-AF" : "en-GB")} · ATAL PROPERTIES</p>
      {post.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_url} alt="" className="mt-5 aspect-[16/9] w-full rounded-3xl object-cover" />
      )}
      <div className="mt-6 whitespace-pre-wrap rounded-3xl bg-white p-6 text-lg leading-9 text-slate-800 ring-1 ring-slate-200 sm:p-8">
        {locale === "ps" ? post.body_ps : post.body_en}
      </div>
    </article>
  );
}
