import type { Metadata } from "next";
import Link from "next/link";

import { FeaturedCard, PostCard } from "@/Components/Blog/BlogCards";
import BlogNewsletter from "@/Components/Blog/BlogNewsletter";
import { BLOG_CATEGORIES } from "@/Components/Blog/blog-shared";
import Navbar from "@/Components/Home/NavBar";
import { getBlogList } from "@/lib/blog-api";
import { shareImage } from "@/lib/seo";

const PAGE_SIZE = 9;
const DESCRIPTION = "Straight answers on our products, everyday wellness and how your order gets to you.";

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

function readParams(raw: { [key: string]: string | string[] | undefined }) {
    const category = first(raw.category);
    return {
        category: BLOG_CATEGORIES.some((item) => item.value === category) ? category : "",
        search: first(raw.q).trim().slice(0, 100),
        page: Math.min(Math.max(Math.trunc(Number(first(raw.page))) || 1, 1), 500),
    };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    const { category, search, page } = readParams(await searchParams);
    const label = BLOG_CATEGORIES.find((item) => item.value === category)?.label;
    const title = label ? `${label} articles | Alpha Male Blog` : "Blog: Men's Wellness & Sexual Health Guides | Alpha Male";
    return {
        title,
        description: DESCRIPTION,
        alternates: { canonical: category ? `/blog?category=${category}` : "/blog" },
        // Search results and deep pages are thin duplicates: keep them out of Google.
        robots: search || page > 1 ? { index: false, follow: true } : undefined,
        openGraph: {
            siteName: "Alpha Male",
            locale: "en_IN",
            title,
            description: DESCRIPTION,
            url: "/blog",
            type: "website",
            images: [shareImage(label ? `${label} articles` : "The Alpha Male Blog")],
        },
    };
}

/** Builds a /blog link keeping the other filters. */
function listHref(params: { category?: string; search?: string; page?: number }) {
    const query = new URLSearchParams();
    if (params.category) query.set("category", params.category);
    if (params.search) query.set("q", params.search);
    if (params.page && params.page > 1) query.set("page", String(params.page));
    const text = query.toString();
    return text ? `/blog?${text}` : "/blog";
}

export default async function BlogListPage({ searchParams }: Props) {
    const { category, search, page } = readParams(await searchParams);
    const { posts, featured, pagination } = await getBlogList({ page, category, search, limit: PAGE_SIZE });

    // The featured post shows as the big card, so leave it out of the grid.
    const grid = featured ? posts.filter((post) => post._id !== featured._id) : posts;
    const total = featured ? Math.max(pagination.total - 1, 0) : pagination.total;

    const chipClass = (active: boolean) =>
        `rounded-full border px-4 py-2 font-body text-sm font-medium transition ${active ? "border-brand-navy bg-brand-navy text-white" : "border-pale-gray bg-white text-brand-navy hover:border-brand-navy"}`;

    return (
        <>
            <Navbar />
            <main className="w-full bg-white">
                <section className="mx-auto w-full max-w-[1200px] px-5 pb-8 pt-14 sm:px-7 sm:pt-20">
                    <span className="font-body text-xs font-bold uppercase tracking-[0.3em] text-brand-navy-muted">The Alpha Journal</span>
                    <h1 className="mt-3 font-heading text-4xl font-semibold text-brand-navy sm:text-6xl">Blog</h1>
                    <p className="mt-4 max-w-2xl font-body text-base leading-relaxed text-brand-navy-muted sm:text-lg">{DESCRIPTION}</p>

                    <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <nav aria-label="Blog categories" className="flex flex-wrap gap-2">
                            <Link href={listHref({ search })} className={chipClass(!category)} aria-current={!category ? "page" : undefined}>All</Link>
                            {BLOG_CATEGORIES.map((item) => (
                                <Link key={item.value} href={listHref({ category: item.value, search })} className={chipClass(category === item.value)} aria-current={category === item.value ? "page" : undefined}>
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                        <form action="/blog" role="search" className="relative w-full lg:w-80">
                            {category && <input type="hidden" name="category" value={category} />}
                            <label htmlFor="blog-search" className="sr-only">Search articles</label>
                            <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-navy-muted" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
                            </svg>
                            <input
                                id="blog-search"
                                type="search"
                                name="q"
                                defaultValue={search}
                                maxLength={100}
                                placeholder="Search articles"
                                className="h-12 w-full rounded-full border border-pale-gray bg-white pl-11 pr-5 font-body text-sm text-brand-navy placeholder:text-brand-navy-muted focus:border-brand-navy focus:outline-none"
                            />
                        </form>
                    </div>
                </section>

                {featured && (
                    <section className="mx-auto w-full max-w-[1200px] px-5 pb-6 sm:px-7">
                        <FeaturedCard post={featured} />
                    </section>
                )}

                <section className="mx-auto w-full max-w-[1200px] px-5 pt-8 sm:px-7">
                    <div className="mb-6 flex items-end justify-between gap-4">
                        <h2 className="font-body text-sm font-bold uppercase tracking-[0.3em] text-brand-navy">
                            {search ? `Results for “${search}”` : "Latest articles"}
                        </h2>
                        <span className="font-body text-sm text-brand-navy-muted">{total} {total === 1 ? "article" : "articles"}</span>
                    </div>

                    {grid.length ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {grid.map((post) => <PostCard key={post._id} post={post} />)}
                        </div>
                    ) : (
                        <div className="rounded-3xl border border-dashed border-olympus px-6 py-16 text-center font-body text-brand-navy-muted">
                            {search || category ? (
                                <>No articles found. <Link href="/blog" className="font-semibold text-brand-navy underline underline-offset-4">See all articles</Link></>
                            ) : (
                                "New articles are on the way."
                            )}
                        </div>
                    )}

                    {pagination.totalPages > 1 && (
                        <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-3 font-body text-sm">
                            {page > 1 && (
                                <Link href={listHref({ category, search, page: page - 1 })} className="rounded-full border border-pale-gray px-5 py-2.5 font-semibold text-brand-navy hover:border-brand-navy">← Newer</Link>
                            )}
                            <span className="text-brand-navy-muted">Page {page} of {pagination.totalPages}</span>
                            {page < pagination.totalPages && (
                                <Link href={listHref({ category, search, page: page + 1 })} className="rounded-full border border-pale-gray px-5 py-2.5 font-semibold text-brand-navy hover:border-brand-navy">Older →</Link>
                            )}
                        </nav>
                    )}
                </section>

                <BlogNewsletter />
            </main>
        </>
    );
}
