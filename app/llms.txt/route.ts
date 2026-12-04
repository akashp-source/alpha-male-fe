import { getBlogList } from "@/lib/blog-api";
import { fetchProductCards } from "@/lib/product-api";
import { productHref } from "@/lib/productUrl";
import { absoluteUrl, DEFAULT_DESCRIPTION, SITE_NAME } from "@/lib/seo";
import { shopHeading } from "@/lib/shop-headings";

/**
 * /llms.txt (https://llmstxt.org): a plain-text guide to the site for AI
 * assistants and AI search (ChatGPT, Claude, Perplexity, Gemini): who we
 * are, what we sell and the important URLs. Built from the live catalogue
 * and refreshed at most once an hour, like the sitemap.
 */

export const revalidate = 3600;

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";
const MAX_PRODUCTS = 100;
const MAX_POSTS = 30;

type Category = { slug?: string; name?: string; productCount?: number };
type ProductCard = { _id: string; slug?: string | null; name?: string; category?: string; price?: number };

/** One line of text: no line breaks or Markdown link brackets from the database. */
const line = (text: unknown) => String(text ?? "").replace(/[\r\n]+/g, " ").replace(/[[\]]/g, "").trim();

async function getCategories(): Promise<Category[]> {
    try {
        const response = await fetch(`${API_URL}/categories`, { next: { revalidate } });
        if (!response.ok) return [];
        const data = await response.json();
        const list: Category[] = Array.isArray(data?.categories) ? data.categories : [];
        return list.filter((category) => category.slug && Number(category.productCount) > 0);
    } catch {
        return [];
    }
}

async function getProducts(): Promise<ProductCard[]> {
    try {
        const response = await fetchProductCards(API_URL, `page=1&limit=${MAX_PRODUCTS}`, { next: { revalidate } });
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data?.products) ? data.products : [];
    } catch {
        return [];
    }
}

export async function GET() {
    const [categories, products, blog] = await Promise.all([
        getCategories(),
        getProducts(),
        getBlogList({ limit: MAX_POSTS }),
    ]);

    const nameOf = (slug: string) => categories.find((category) => category.slug === slug)?.name;

    const categoryLines = categories.map((category) => {
        const { heading, intro } = shopHeading(category.slug!, nameOf);
        return `- [${line(heading)}](${absoluteUrl(`/shop?category=${encodeURIComponent(category.slug!)}`)}): ${line(intro)}`;
    });

    const productLines = products
        .filter((product) => product?._id && product.name)
        .map((product) => {
            const category = product.category ? shopHeading(product.category, nameOf).label : "";
            const price = Number(product.price) > 0 ? `₹${Math.round(Number(product.price))}` : "";
            const details = [category, price].filter(Boolean).join(", ");
            return `- [${line(product.name)}](${absoluteUrl(productHref(product))})${details ? `: ${details}` : ""}`;
        });

    const posts = [...(blog.featured ? [blog.featured] : []), ...blog.posts]
        .filter((post, index, all) => post?.slug && all.findIndex((other) => other.slug === post.slug) === index)
        .slice(0, MAX_POSTS)
        .map((post) => `- [${line(post.title)}](${absoluteUrl(`/blog/${encodeURIComponent(post.slug)}`)})${post.excerpt ? `: ${line(post.excerpt).slice(0, 160)}` : ""}`);

    const sections = [
        `# ${SITE_NAME}`,
        `> ${DEFAULT_DESCRIPTION}`,
        [
            "Alpha Male is an Indian men's sexual wellness brand. It sells condoms, personal lubricant, delay spray for men and fast-dissolving oral strips, made in a WHO-GMP certified, licensed facility, with every batch tested before release.",
            "",
            "- Orders ship across India in plain, sealed packaging with private billing.",
            "- Payment: online (UPI, cards, net banking via Razorpay; prepaid orders get an extra discount) or cash on delivery where available.",
            "- Every order is confirmed by phone before dispatch. Products are for adults aged 18 and above.",
            "- Customer support: info@alphamale.co.in, +91 90009 37222 (WhatsApp and phone, Monday to Saturday, 10 am to 6 pm IST).",
        ].join("\n"),
        ["## Main pages", `- [Home](${absoluteUrl("/")}): the store's homepage`, `- [Shop all products](${absoluteUrl("/shop")}): the full range with filters`, `- [Best sellers](${absoluteUrl("/shop?bestSellers=1")}): most-ordered products`, `- [About us](${absoluteUrl("/about")}): the brand, manufacturing and quality standards`, `- [Blog](${absoluteUrl("/blog")}): men's wellness and sexual health guides`].join("\n"),
        categoryLines.length ? ["## Product categories", ...categoryLines].join("\n") : "",
        productLines.length ? ["## Products", ...productLines].join("\n") : "",
        posts.length ? ["## Blog articles", ...posts].join("\n") : "",
        [
            "## Help and policies",
            `- [Help & support](${absoluteUrl("/help")}): orders, delivery, payments, returns and product questions`,
            `- [Contact us](${absoluteUrl("/contact")}): WhatsApp, phone, email and a contact form`,
            `- [Shipping & delivery policy](${absoluteUrl("/policies/shipping")})`,
            `- [Return & refund policy](${absoluteUrl("/policies/returns")})`,
            `- [Cancellation policy](${absoluteUrl("/policies/cancellation")})`,
            `- [Privacy policy](${absoluteUrl("/policies/privacy")})`,
            `- [Terms & conditions](${absoluteUrl("/policies/terms")})`,
        ].join("\n"),
        ["## Optional", `- [Sitemap](${absoluteUrl("/sitemap.xml")}): every public page, updated automatically`].join("\n"),
    ];

    return new Response(sections.filter(Boolean).join("\n\n") + "\n", {
        headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
        },
    });
}
