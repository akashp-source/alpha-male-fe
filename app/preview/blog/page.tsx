import type { Metadata } from "next";

import BlogArticleView from "@/Components/Blog/BlogArticleView";
import { PostCard } from "@/Components/Blog/BlogCards";
import BlogNewsletter from "@/Components/Blog/BlogNewsletter";
import { BLOG_THEME_OPTIONS, blogTheme } from "@/Components/Blog/blog-shared";
import ReadingProgress from "@/Components/Blog/ReadingProgress";
import Navbar from "@/Components/Home/NavBar";
import type { BlogArticle } from "@/lib/blog-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

// Admin-only preview of an article (works for drafts and scheduled articles).
// Never index it, and never send the tokenised URL to other sites.
export const metadata: Metadata = {
    title: "Article preview | Alpha Male",
    robots: { index: false, follow: false, nocache: true },
    referrer: "no-referrer",
};

type PreviewArticle = BlogArticle & { status?: "draft" | "published" };

type PreviewResult = { ok: true; post: PreviewArticle } | { ok: false; message: string };

async function getPreview(token: string): Promise<PreviewResult> {
    if (!token) return { ok: false, message: "This preview link is missing its access code." };

    try {
        // The token is sent as a header (not in the API URL) and verified by the backend.
        const response = await fetch(`${API_URL}/blog/preview`, {
            headers: { "x-preview-token": token },
            cache: "no-store",
        });

        if (response.status === 401 || response.status === 403) {
            return { ok: false, message: "This preview link is invalid or has expired. Open a new preview from the admin panel." };
        }
        if (response.status === 404 || response.status === 400) {
            return { ok: false, message: "This article no longer exists." };
        }
        if (!response.ok) return { ok: false, message: "The preview could not be loaded. Try again in a moment." };

        return { ok: true, post: await response.json() };
    } catch (error) {
        console.error("Blog preview error:", error);
        return { ok: false, message: "The preview could not be loaded. Try again in a moment." };
    }
}

/** What the admin is looking at: draft, scheduled or already live. */
function statusNote(post: PreviewArticle) {
    if (post.status !== "published") return "Draft - readers can't see this article until you publish it.";
    const at = post.publishedAt ? new Date(post.publishedAt) : null;
    if (at && at.getTime() > Date.now()) {
        const when = at.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
        return `Scheduled - goes live on ${when} IST. Readers can't see it yet.`;
    }
    return "This article is live. This is how readers see it.";
}

export default async function BlogPreviewPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const { token } = await searchParams;
    const result = await getPreview(typeof token === "string" ? token : "");

    if (!result.ok) {
        return (
            <>
                <Navbar />
                <main className="flex min-h-[60vh] w-full flex-col items-center justify-center bg-white px-6 text-center text-brand-navy">
                    <p className="font-body text-xs font-semibold uppercase tracking-[0.3em] text-palladium">Admin preview</p>
                    <h1 className="mt-3 font-heading text-2xl font-semibold">Preview unavailable</h1>
                    <p className="mt-3 max-w-md font-body text-sm">{result.message}</p>
                </main>
            </>
        );
    }

    const post = result.post;
    // Same layout as /blog/[slug]: no gap before "Keep reading" after a full-screen section.
    const lastBlock = [...(post.blocks || [])].filter((block) => block.enabled !== false).sort((a, b) => a.order - b.order).at(-1);
    const endsFullBleed = lastBlock?.type === "pendulum_showcase" || lastBlock?.type === "hero_dissolve";

    return (
        <>
            {/* Preview notice, above the regular site header */}
            <div role="status" className="sticky top-0 z-[60] w-full bg-brand-navy px-4 py-2.5 text-center font-body text-xs text-white sm:text-sm">
                <strong className="font-semibold uppercase tracking-[0.15em]">Admin preview</strong>
                <span className="mx-2 text-palladium">·</span>
                {statusNote(post)}
            </div>

            <ReadingProgress color={(BLOG_THEME_OPTIONS.find((option) => option.value === blogTheme(post.theme)) ?? BLOG_THEME_OPTIONS[0]).progress} />
            <Navbar />
            <main className="w-full">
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
