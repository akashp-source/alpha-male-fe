/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

import { categoryLabel, formatBlogDate, readTime } from "@/Components/Blog/blog-shared";
import type { BlogCard } from "@/lib/blog-api";

const meta = (post: BlogCard) => [formatBlogDate(post.publishedAt), readTime(post)].filter(Boolean).join(" · ");

const blogHref = (post: BlogCard) => `/blog/${encodeURIComponent(post.slug)}`;

function Cover({ post, className }: { post: BlogCard; className: string }) {
    return post.coverImage ? (
        <img src={post.coverImage} alt="" loading="lazy" className={`${className} object-cover transition duration-500 group-hover:scale-105`} />
    ) : (
        <div className={`${className} flex items-center justify-center bg-gradient-to-br from-brand-navy to-[#141c2e] font-heading text-3xl text-white/30`} aria-hidden="true">
            Alpha Male
        </div>
    );
}

export function CategoryPill({ category, dark }: { category: string; dark?: boolean }) {
    return (
        <span className={`inline-block rounded-full px-3 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.12em] ${dark ? "bg-white/15 text-white" : "bg-blush text-accent-rose"}`}>
            {categoryLabel(category)}
        </span>
    );
}

/** Large navy card at the top of /blog. */
export function FeaturedCard({ post }: { post: BlogCard }) {
    return (
        <Link href={blogHref(post)} className="group grid overflow-hidden rounded-[28px] bg-brand-navy text-white shadow-[0_30px_60px_-36px_rgba(33,46,73,0.8)] md:grid-cols-[1.1fr_1fr]">
            <div className="relative min-h-[240px] overflow-hidden md:min-h-[380px]">
                <Cover post={post} className="absolute inset-0 h-full w-full" />
            </div>
            <div className="flex flex-col justify-center gap-4 p-7 sm:p-10">
                <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-white px-3 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-navy">Featured</span>
                    <CategoryPill category={post.category} dark />
                </div>
                <h2 className="font-heading text-2xl font-semibold leading-tight sm:text-4xl">{post.title}</h2>
                {post.excerpt && <p className="font-body text-base leading-relaxed text-white/75">{post.excerpt}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-body text-xs font-bold uppercase tracking-[0.18em] text-brand-navy transition group-hover:-translate-y-0.5">
                        Read article <span aria-hidden="true" className="transition group-hover:translate-x-1">→</span>
                    </span>
                    <span className="font-body text-sm text-white/65">{meta(post)}</span>
                </div>
            </div>
        </Link>
    );
}

/** Grid card ("Latest articles", "Keep reading"). */
export function PostCard({ post }: { post: BlogCard }) {
    return (
        <Link href={blogHref(post)} className="group flex flex-col overflow-hidden rounded-3xl border border-pale-gray bg-white transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_26px_40px_-26px_rgba(33,46,73,0.55)]">
            <div className="relative aspect-[16/10] overflow-hidden bg-pale-gray">
                <Cover post={post} className="absolute inset-0 h-full w-full" />
            </div>
            <div className="flex flex-1 flex-col gap-3 p-6">
                <div><CategoryPill category={post.category} /></div>
                <h3 className="font-heading text-xl font-semibold leading-snug text-brand-navy">{post.title}</h3>
                {post.excerpt && <p className="line-clamp-3 font-body text-sm leading-relaxed text-brand-navy-muted">{post.excerpt}</p>}
                <span className="mt-auto pt-2 font-body text-xs text-brand-navy-muted">{meta(post)}</span>
            </div>
        </Link>
    );
}
