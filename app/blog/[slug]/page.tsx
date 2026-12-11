import type { Metadata } from "next";
import { notFound } from "next/navigation";

import BlogArticleView from "@/Components/Blog/BlogArticleView";
import { PostCard } from "@/Components/Blog/BlogCards";
import BlogNewsletter from "@/Components/Blog/BlogNewsletter";
import { BLOG_THEME_OPTIONS, blogTheme, categoryLabel } from "@/Components/Blog/blog-shared";
import ReadingProgress from "@/Components/Blog/ReadingProgress";
import Navbar from "@/Components/Home/NavBar";
import { getBlogArticle, type BlogArticle } from "@/lib/blog-api";
import { absoluteUrl, jsonLdString, shareImage, SITE_LOGO, SITE_NAME } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };


const description = (post: BlogArticle) => post.seo?.description || post.excerpt || undefined;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const post = await getBlogArticle(slug).catch(() => null);
    if (!post) return { title: "Article not found | Alpha Male" };

    const title = post.seo?.title || `${post.title} | Alpha Male Blog`;
    const image = post.seo?.ogImage || post.coverImage || undefined;
    const url = `/blog/${post.slug}`;
    return {
        title,
        description: description(post),
        keywords: post.seo?.keywords || post.tags?.join(", ") || undefined,
        alternates: { canonical: url },
        openGraph: {
            // Child openGraph replaces the root one, so repeat the site fields.
            siteName: SITE_NAME,
            locale: "en_IN",
            title,
            description: description(post),
            type: "article",
            url,
            publishedTime: post.publishedAt || undefined,
            modifiedTime: post.updatedAt || undefined,
            authors: post.authorName ? [post.authorName] : undefined,
            images: [image ? { url: image } : shareImage(post.title)],
        },
        twitter: { card: "summary_large_image", title, description: description(post), images: [image || shareImage(post.title).url] },
    };
}

function articleJsonLd(post: BlogArticle) {
    const url = absoluteUrl(`/blog/${post.slug}`);
    const image = post.seo?.ogImage || post.coverImage;
    const faqs = post.blocks
        .filter((block) => block.type === "faq")
        .flatMap((block) => (Array.isArray(block.data?.items) ? block.data.items : []))
        .filter((item: { question?: unknown; answer?: unknown }) => typeof item?.question === "string" && typeof item?.answer === "string" && item.question && item.answer);

    const graph: Record<string, unknown>[] = [
        {
            "@type": "BlogPosting",
            headline: post.title,
            description: description(post),
            url,
            mainEntityOfPage: url,
            ...(image ? { image: [image] } : {}),
            datePublished: post.publishedAt || undefined,
            dateModified: post.updatedAt || post.publishedAt || undefined,
            articleSection: categoryLabel(post.category),
            ...(post.tags?.length ? { keywords: post.tags.join(", ") } : {}),
            author: { "@type": "Organization", name: post.authorName || SITE_NAME },
            publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_LOGO } },
        },
        {
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: "Blog", item: absoluteUrl("/blog") },
                { "@type": "ListItem", position: 3, name: post.title, item: url },
            ],
        },
    ];
    if (faqs.length) {
        graph.push({
            "@type": "FAQPage",
            mainEntity: faqs.map((item: { question: string; answer: string }) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
        });
    }
    return { "@context": "https://schema.org", "@graph": graph };
}

export default async function BlogArticlePage({ params }: Props) {
    const { slug } = await params;
    const post = await getBlogArticle(slug);
    if (!post) notFound();

    // An article ending in a full-screen section (pendulum showcase, hero dissolve) runs straight into the
    // "Keep reading" section: a top margin there would show a strip of page background.
    const lastBlock = [...(post.blocks || [])].filter((block) => block.enabled !== false).sort((a, b) => a.order - b.order).at(-1);
    const endsFullBleed = lastBlock?.type === "pendulum_showcase" || lastBlock?.type === "hero_dissolve";

    return (
        <>
            <ReadingProgress color={(BLOG_THEME_OPTIONS.find((option) => option.value === blogTheme(post.theme)) ?? BLOG_THEME_OPTIONS[0]).progress} />
            <Navbar />
            <main className="w-full">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(articleJsonLd(post)) }} />
                <article>
                    <BlogArticleView post={post} products={post.products || []} />
                </article>

                {post.related?.length > 0 && (
                    <section className={`${endsFullBleed ? "" : "mt-24 "}bg-[#f4f6fb] py-20`}>
                        <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-7">
                            <span className="font-body text-xs font-bold uppercase tracking-[0.3em] text-brand-navy-muted">Keep reading</span>
                            <h2 className="mt-3 font-heading text-3xl font-semibold text-brand-navy sm:text-4xl">More from the journal</h2>
                            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {post.related.map((item) => <PostCard key={item._id} post={item} />)}
                            </div>
                        </div>
                    </section>
                )}

                <BlogNewsletter />
            </main>
        </>
    );
}
