"use client";

/* eslint-disable @next/next/no-img-element */

/**
 * Blog article renderer: turns an article's blocks into the page (design:
 * "Blog – Bare ultra thin article"). The SAME file is used by the storefront
 * (alpha-male-fe/Components/Blog/BlogRenderer.tsx) and the admin live preview
 * (alphamale-admin-fe/Components/Blog/BlogRenderer.tsx): keep the two copies
 * identical.
 *
 * Inline styles + one CSS string, sized with container queries, so it looks
 * the same in the admin's narrow preview and on the site. All block text is
 * rendered as plain text (no HTML from the database).
 */

import { Fragment, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

import {
    blogTheme,
    categoryLabel,
    formatBlogDate,
    readTime,
    type BlogBlock,
    type BlogBlockType,
    type BlogPostView,
    type BlogProduct,
    type BlogTheme,
} from "./blog-shared";
import HeroDissolve from "@/Components/Creative/HeroDissolve";
import PendulumShowcase from "@/Components/Creative/PendulumShowcase";

export type { BlogBlock, BlogBlockType, BlogPostView, BlogProduct, BlogTheme } from "./blog-shared";

/* ------------------------------------------------------------------ */
/* Themes: brand navy, plus one per product page look (blog-shared.ts) */
/* ------------------------------------------------------------------ */

const INK = "#212e49";
const BODY = "rgba(33,46,73,0.86)";
const MUTED = "rgba(33,46,73,0.75)";
const BORDER = "#e9e9ea";
const HEADING_FONT = "var(--font-heading, 'Cinzel'), Cinzel, serif";
const BODY_FONT = "var(--font-body, 'Montserrat'), Montserrat, sans-serif";

type Palette = {
    dark: string;
    heroBg: string;
    accent: string;
    eyebrow: string;
    soft: string;
    softGrad: string;
    softRadial: string;
    heroAccent: string;
    glow: string;
    pageAlt: string;
};

export const BLOG_THEMES: Record<BlogTheme, Palette> = {
    navy: {
        dark: "#212e49",
        heroBg: "radial-gradient(circle at 75% 35%, #3a4d78 0%, #212e49 52%, #141c2e 100%)",
        accent: "#212e49",
        eyebrow: "rgba(33,46,73,0.75)",
        soft: "#e9e9ea",
        softGrad: "linear-gradient(120deg, #f1f2f4 0%, #d5d5d7 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #eef0f4 60%, #d5d5d7 100%)",
        heroAccent: "#d5d5d7",
        glow: "rgba(213,213,215,0.35)",
        pageAlt: "#f4f5f7",
    },
    rose: {
        dark: "#4e1222",
        heroBg: "radial-gradient(circle at 75% 35%, #7a1f38 0%, #4e1222 50%, #2e0a14 100%)",
        accent: "#4e1222",
        eyebrow: "#a3344f",
        soft: "#fbecec",
        softGrad: "linear-gradient(120deg, #fbecec 0%, #f3c9d3 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #fbecec 60%, #f3c9d3 100%)",
        heroAccent: "#f3a9ba",
        glow: "rgba(232,120,154,0.55)",
        pageAlt: "#fdf6f7",
    },
    // Bold (mist page)
    mist: {
        dark: "#26365a",
        heroBg: "radial-gradient(circle at 75% 35%, #4a5f8c 0%, #26365a 52%, #161f35 100%)",
        accent: "#26365a",
        eyebrow: "#3d4f78",
        soft: "#dfe5ee",
        softGrad: "linear-gradient(120deg, #eff3f8 0%, #dfe5ee 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #eff3f8 60%, #dfe5ee 100%)",
        heroAccent: "#b9c6dc",
        glow: "rgba(185,198,220,0.45)",
        pageAlt: "#f4f7fb",
    },
    // Boss (sand page, gold accent)
    gold: {
        dark: "#4a3510",
        heroBg: "radial-gradient(circle at 75% 35%, #8a6a2a 0%, #4a3510 52%, #2b1f09 100%)",
        accent: "#7a5818",
        eyebrow: "#7a5818",
        soft: "#ede3d7",
        softGrad: "linear-gradient(120deg, #f7f1ea 0%, #ede3d7 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #f7f1ea 60%, #ede3d7 100%)",
        heroAccent: "#e0c08a",
        glow: "rgba(224,192,138,0.5)",
        pageAlt: "#faf6f1",
    },
    // Legend (petal page, wine accent)
    wine: {
        dark: "#4a1520",
        heroBg: "radial-gradient(circle at 75% 35%, #8a2f43 0%, #4a1520 52%, #2a0b12 100%)",
        accent: "#7a2333",
        eyebrow: "#7a2333",
        soft: "#f4e2de",
        softGrad: "linear-gradient(120deg, #fbf1ef 0%, #f4e2de 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #fbf1ef 60%, #f4e2de 100%)",
        heroAccent: "#eba3b0",
        glow: "rgba(235,163,176,0.5)",
        pageAlt: "#fcf5f3",
    },
    // Icon (mint page, emerald accent)
    emerald: {
        dark: "#123b26",
        heroBg: "radial-gradient(circle at 75% 35%, #2a6b48 0%, #123b26 52%, #0a2316 100%)",
        accent: "#1d5a3a",
        eyebrow: "#1d5a3a",
        soft: "#d8e7dd",
        softGrad: "linear-gradient(120deg, #ecf4ef 0%, #d8e7dd 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #ecf4ef 60%, #d8e7dd 100%)",
        heroAccent: "#8fd1ab",
        glow: "rgba(143,209,171,0.45)",
        pageAlt: "#f3f8f5",
    },
    // Long Play (teal page, deep teal accent)
    teal: {
        dark: "#0a3436",
        heroBg: "radial-gradient(circle at 75% 35%, #1d6a6c 0%, #0a3436 52%, #052021 100%)",
        accent: "#0f4c4f",
        eyebrow: "#0f4c4f",
        soft: "#c9dfda",
        softGrad: "linear-gradient(120deg, #d9ebe6 0%, #c9dfda 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #d9ebe6 60%, #c9dfda 100%)",
        heroAccent: "#7fd3cc",
        glow: "rgba(127,211,204,0.45)",
        pageAlt: "#f1f7f5",
    },
    // Cream page, orange accent
    orange: {
        dark: "#5a2408",
        heroBg: "radial-gradient(circle at 75% 35%, #a0410f 0%, #5a2408 52%, #331404 100%)",
        accent: "#a0410f",
        eyebrow: "#a0410f",
        soft: "#fbf1ea",
        softGrad: "linear-gradient(120deg, #fdf7f3 0%, #f6dcc8 100%)",
        softRadial: "radial-gradient(circle at 50% 40%, #ffffff 0%, #fbf1ea 60%, #f6dcc8 100%)",
        heroAccent: "#f4a261",
        glow: "rgba(244,162,97,0.45)",
        pageAlt: "#fdf8f4",
    },
};

const CSS = `
.bp-root{container-type:inline-size;font-family:${BODY_FONT};color:${INK};background:#fff;overflow-x:clip}
.bp-root *{box-sizing:border-box}
.bp-wrap{max-width:1200px;margin:0 auto;padding:0 28px}
.bp-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.bp-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}
.bp-split{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center}
.bp-faq{display:grid;grid-template-columns:340px 1fr;gap:72px}
.bp-gal{display:grid;grid-template-columns:1.3fr 1fr;grid-auto-rows:260px;gap:20px}
.bp-gal>:first-child{grid-row:span 2}
.bp-hero{position:relative;overflow:hidden;color:#fff}
.bp-hero-in{display:grid;grid-template-columns:1.05fr 1fr;align-items:center;gap:24px;min-height:620px;padding-top:56px;padding-bottom:110px}
.bp-hero-vis{position:relative;height:560px}
.bp-h1{font-family:${HEADING_FONT};font-weight:600;font-size:clamp(34px,4.8cqi,68px);line-height:1.05;margin:22px 0 0}
.bp-h2{font-family:${HEADING_FONT};font-weight:600;font-size:clamp(28px,3.2cqi,44px);line-height:1.12;margin:12px 0 0;color:${INK}}
.bp-quote{font-family:${HEADING_FONT};font-weight:600;font-size:clamp(28px,3.9cqi,54px);line-height:1.18}
.bp-sec{padding-top:96px}
.bp-head-row{display:flex;align-items:flex-end;justify-content:space-between;gap:32px;margin-bottom:36px}
.bp-card{transition:transform .3s cubic-bezier(.2,.8,.3,1),box-shadow .3s}
.bp-card:hover{transform:translateY(-6px);box-shadow:0 26px 40px -26px rgba(33,46,73,.55)}
.bp-card .bp-img{transition:transform .6s cubic-bezier(.2,.8,.3,1)}
.bp-card:hover .bp-img{transform:scale(1.05)}
.bp-card .bp-arrow{transition:transform .3s}
.bp-card:hover .bp-arrow{transform:translateX(5px)}
.bp-btn{transition:transform .25s,box-shadow .25s}
.bp-btn:hover{transform:translateY(-2px);box-shadow:0 14px 24px -14px rgba(33,46,73,.7)}
.bp-share{transition:background .25s,color .25s,border-color .25s}
.bp-share:hover{background:${INK};color:#fff;border-color:${INK}}
.bp-step{transition:transform .3s,box-shadow .3s}
.bp-step:hover{transform:translateY(-8px);box-shadow:0 26px 40px -26px rgba(33,46,73,.45)}
.bp-galw .bp-galimg{transition:transform .5s cubic-bezier(.2,.8,.3,1)}
.bp-galw:hover .bp-galimg{transform:scale(1.06)}
@keyframes bpFloat{0%,100%{transform:translateY(0) rotate(-12deg)}50%{transform:translateY(-14px) rotate(-9deg)}}
@keyframes bpFloat2{0%,100%{transform:translateY(0) rotate(14deg)}50%{transform:translateY(10px) rotate(18deg)}}
@keyframes bpPulse{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.08);opacity:.8}}
@keyframes bpChip{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes bpBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
.bp-float{animation:bpFloat 6s ease-in-out infinite}
.bp-float2{animation:bpFloat2 7s ease-in-out infinite}
.bp-glow{animation:bpPulse 5s ease-in-out infinite}
.bp-chip{animation:bpChip 4s ease-in-out infinite}
.bp-bob{animation:bpBob 5s ease-in-out infinite}
.bp-wallet .bp-in{transition:transform .7s cubic-bezier(.5,0,.2,1.2)}
.bp-wallet:hover .bp-in,.bp-wallet:focus-visible .bp-in,.bp-wallet[data-on="true"] .bp-in{transform:translateY(150px) rotate(0deg)!important}
.bp-wallet .bp-hint{transition:opacity .3s}
.bp-wallet:hover .bp-hint,.bp-wallet:focus-visible .bp-hint,.bp-wallet[data-on="true"] .bp-hint{opacity:0}
.bp-flip{perspective:1200px;cursor:pointer}
.bp-flip .bp-inner{transition:transform .7s cubic-bezier(.3,.7,.3,1);transform-style:preserve-3d}
.bp-flip:hover .bp-inner,.bp-flip[data-on="true"] .bp-inner{transform:rotateY(180deg)}
.bp-face{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.bp-faq-item[data-open="true"] .bp-chev{transform:rotate(180deg)}
.bp-chev{transition:transform .25s}
.bp-faq-panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}
.bp-faq-item[data-open="true"] .bp-faq-panel{grid-template-rows:1fr}
.bp-tabs{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;margin-bottom:10px;padding-bottom:4px}
.bp-tabs::-webkit-scrollbar{display:none}
.bp-prose p{margin:0 0 18px}
.bp-prose ul{margin:0 0 18px;padding-left:22px}
.bp-prose li{margin:6px 0}
.bp-prose h3{font-family:${BODY_FONT};font-size:22px;font-weight:600;color:${INK};margin:30px 0 12px}
.bp-sel{outline:3px solid #2f7cf6;outline-offset:-3px}
@container (max-width: 900px){
 .bp-g4{grid-template-columns:repeat(2,minmax(0,1fr))}
 .bp-g3{grid-template-columns:repeat(2,minmax(0,1fr))}
 .bp-split,.bp-faq{grid-template-columns:1fr;gap:36px}
 .bp-hero-in{grid-template-columns:1fr;min-height:0;padding-top:40px;padding-bottom:90px}
 .bp-hero-vis{height:380px;max-width:520px;width:100%;margin:0 auto}
 .bp-sec{padding-top:72px}
 .bp-head-row{flex-direction:column;align-items:flex-start;gap:14px}
}
@container (max-width: 560px){
 .bp-wrap{padding:0 18px}
 .bp-g4,.bp-g3{grid-template-columns:1fr}
 .bp-gal{grid-template-columns:1fr;grid-auto-rows:230px}
 .bp-gal>:first-child{grid-row:auto}
 .bp-hero-vis{height:300px}
 .bp-sec{padding-top:56px}
 .bp-flip{height:260px!important}
 /* Feature cards: 2 small cards per row */
 .bp-feat{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .bp-feat-card{padding:14px!important;border-radius:18px!important}
 .bp-feat-icon{width:38px!important;height:38px!important;border-radius:12px!important}
 .bp-feat-icon svg{width:20px;height:20px}
 .bp-feat-title{margin-top:10px!important;font-size:14px!important;line-height:1.25}
 .bp-feat-text{font-size:12px!important;line-height:1.45!important}
 /* Steps and product cards: swipe sideways instead of one long column */
 .bp-rail{display:grid;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:76%;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -18px;padding:4px 18px 12px;scroll-padding:0 18px;scrollbar-width:none}
 .bp-rail::-webkit-scrollbar{display:none}
 .bp-rail>*{scroll-snap-align:start}
 .bp-rail .bp-step:hover,.bp-rail .bp-card:hover{transform:none}
 .bp-step-card{padding:18px!important;border-radius:20px!important}
 .bp-step-num{font-size:54px!important;right:12px!important}
 .bp-step-icon{width:44px!important;height:44px!important;border-radius:14px!important}
 .bp-step-icon svg{width:22px;height:22px}
 .bp-step-title{margin-top:14px!important;font-size:17px!important}
 .bp-step-text{font-size:13px!important;line-height:1.5!important}
 .bp-prod-img{height:170px!important}
 .bp-prod-body{padding:16px!important}
 .bp-prod-title{font-size:17px!important}
 .bp-prod-text{font-size:13px!important;margin:4px 0 10px!important}
 /* FAQ */
 .bp-faq{gap:20px}
 .bp-faq-q{padding:15px 0!important;font-size:15px!important}
 .bp-faq-a{font-size:14px!important;padding-bottom:16px!important}
 .bp-chev{width:28px!important;height:28px!important}
 .bp-tabs button{padding:7px 14px!important;font-size:13px!important}
}
@media (prefers-reduced-motion: reduce){
 .bp-float,.bp-float2,.bp-glow,.bp-chip,.bp-bob{animation:none}
}
`;

/* ------------------------------------------------------------------ */
/* Icons (line icons from the design)                                  */
/* ------------------------------------------------------------------ */

export const BLOG_ICONS: Record<string, ReactNode> = {
    thin: (<><path d="M3 12h18" /><path d="M7 8l-4 4 4 4M17 8l4 4-4 4" /></>),
    drop: <path d="M12 3c3 4 6 7.2 6 10.5a6 6 0 0 1-12 0C6 10.2 9 7 12 3z" />,
    ring: (<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /></>),
    foil: (<><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 9h16M8 5v4" /></>),
    calendar: (<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /><path d="M9 15l2 2 4-4" /></>),
    tear: (<><path d="M5 4h14v16H5z" /><path d="M5 9l3 2 3-2 3 2 3-2 2 1" /></>),
    pinch: (<><path d="M12 4v6" /><path d="M8 7c0 3 1.5 4 4 4s4-1 4-4" /><path d="M7 14h10l-1 6H8z" /></>),
    roll: (<><path d="M12 3v15" /><path d="M8 14l4 4 4-4" /><ellipse cx="12" cy="20" rx="6" ry="1.5" /></>),
    shield: (<><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>),
    leaf: (<><path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15" /><path d="M5 19l7-7" /></>),
    bolt: <path d="M13 3L5 14h6l-1 7 8-11h-6z" />,
    clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
    heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
    box: (<><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></>),
    lock: (<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
    truck: (<><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></>),
    star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    bin: <path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" />,
    info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
};

export const BLOG_ICON_OPTIONS = Object.keys(BLOG_ICONS);

function Icon({ name, size = 24, stroke = 1.8 }: { name?: string; size?: number; stroke?: number }) {
    const shape = BLOG_ICONS[name || ""] ?? BLOG_ICONS.check;
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {shape}
        </svg>
    );
}

const Arrow = ({ size = 18 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const list = (value: unknown): Record<string, any>[] => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);

/** Only site paths, #anchors, http(s), mailto and tel links are followed. */
export function safeHref(value: unknown) {
    const href = str(value);
    if (!href) return "";
    if (/^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(href)) return href;
    return "";
}

const productUrl = (product?: BlogProduct) =>
    product ? `/products/${encodeURIComponent(product.slug?.trim() || product._id)}` : "";

const inr = (value?: number | null) =>
    value === undefined || value === null || Number.isNaN(Number(value)) ? "" : `₹${Math.round(Number(value)).toLocaleString("en-IN")}`;

/** **bold** inside a line of text. */
function inline(text: string): ReactNode {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={index} style={{ fontWeight: 600, color: INK }}>{part.slice(2, -2)}</strong> : <Fragment key={index}>{part}</Fragment>,
    );
}

/**
 * Plain text to paragraphs: blank line = new paragraph, "## " = sub-heading,
 * lines starting "- " = bullet list, **bold** inline.
 */
function Prose({ text, dropCap, color }: { text: string; dropCap?: string; color?: string }) {
    const chunks = text.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((chunk) => chunk.trim()).filter(Boolean);
    const isList = (chunk: string) => chunk.split("\n").every((line) => /^\s*[-•]\s+/.test(line));
    const dropCapIndex = dropCap ? chunks.findIndex((chunk) => !chunk.startsWith("## ") && !isList(chunk)) : -1;
    return (
        <div className="bp-prose" style={{ fontSize: 18, lineHeight: 1.8, color: color || BODY }}>
            {chunks.map((chunk, index) => {
                if (chunk.startsWith("## ")) return <h3 key={index}>{chunk.slice(3)}</h3>;
                const lines = chunk.split("\n");
                if (isList(chunk)) {
                    return (
                        <ul key={index}>
                            {lines.map((line, i) => <li key={i}>{inline(line.replace(/^\s*[-•]\s+/, ""))}</li>)}
                        </ul>
                    );
                }
                const paragraph = lines.join(" ");
                if (index === dropCapIndex && paragraph.length > 1) {
                    return (
                        <p key={index}>
                            <span style={{ float: "left", fontFamily: HEADING_FONT, fontSize: 78, lineHeight: 0.85, margin: "6px 12px 0 0", color: dropCap }}>
                                {paragraph[0]}
                            </span>
                            {inline(paragraph.slice(1))}
                        </p>
                    );
                }
                return <p key={index}>{inline(paragraph)}</p>;
            })}
        </div>
    );
}

function Eyebrow({ text, color }: { text: string; color: string }) {
    if (!text) return null;
    return <span style={{ display: "block", fontSize: 13, fontWeight: 700, letterSpacing: "0.3em", textTransform: "uppercase", color }}>{text}</span>;
}

function videoSource(url: string) {
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return { kind: "iframe" as const, src: `https://www.youtube.com/embed/${yt[1]}?rel=0` };
    const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeo) return { kind: "iframe" as const, src: `https://player.vimeo.com/video/${vimeo[1]}` };
    if (/^https:\/\//i.test(url)) return { kind: "file" as const, src: url };
    return null;
}

/* ------------------------------------------------------------------ */
/* Renderer                                                            */
/* ------------------------------------------------------------------ */

type Ctx = {
    post: BlogPostView;
    theme: Palette;
    products: Map<string, BlogProduct>;
    A: ElementType;
    preview: boolean;
    renderStoryBanners?: (product: BlogProduct) => ReactNode;
};

export interface BlogRendererProps {
    post: BlogPostView;
    products?: BlogProduct[];
    /** Link component (next/link on the storefront); defaults to <a>. */
    LinkComponent?: ElementType;
    /** Storefront: renders a product's story banners. Admin shows a placeholder. */
    renderStoryBanners?: (product: BlogProduct) => ReactNode;
    /** Admin preview: shows hints for empty blocks and lets blocks be clicked. */
    preview?: boolean;
    selectedBlockId?: string | null;
    onSelectBlock?: (id: string) => void;
}

export default function BlogRenderer({
    post,
    products = [],
    LinkComponent = "a",
    renderStoryBanners,
    preview = false,
    selectedBlockId,
    onSelectBlock,
}: BlogRendererProps) {
    const theme = BLOG_THEMES[blogTheme(post.theme)];
    const ctx: Ctx = {
        post,
        theme,
        products: new Map(products.map((product) => [String(product._id), product])),
        A: LinkComponent,
        preview,
        renderStoryBanners,
    };
    const blocks = [...(post.blocks || [])].filter((block) => block.enabled !== false).sort((a, b) => a.order - b.order);

    return (
        <div className="bp-root">
            <style>{CSS}</style>
            {blocks.map((block, index) => {
                const content = renderBlock(block, ctx, blocks[index - 1]?.type);
                if (!content) return null;
                if (!onSelectBlock) return <Fragment key={block.id}>{content}</Fragment>;
                return (
                    <div
                        key={block.id}
                        onClickCapture={(event) => {
                            event.preventDefault();
                            onSelectBlock(block.id);
                        }}
                        className={selectedBlockId === block.id ? "bp-sel" : undefined}
                        style={{ position: "relative", cursor: "pointer" }}
                    >
                        {content}
                    </div>
                );
            })}
            {preview && blocks.length === 0 && (
                <div style={{ padding: 80, textAlign: "center", color: MUTED }}>Add a block to start the article.</div>
            )}
        </div>
    );
}

function Empty({ ctx, label }: { ctx: Ctx; label: string }) {
    if (!ctx.preview) return null;
    return (
        <div className="bp-wrap bp-sec">
            <div style={{ border: `2px dashed ${BORDER}`, borderRadius: 20, padding: 32, textAlign: "center", color: MUTED, fontSize: 14 }}>{label}</div>
        </div>
    );
}

function renderBlock(block: BlogBlock, ctx: Ctx, prevType?: BlogBlockType): ReactNode {
    const d = block.data || {};
    switch (block.type) {
        case "hero":
            return <Hero d={d} ctx={ctx} />;
        case "feature_cards":
            return <FeatureCards d={d} ctx={ctx} overlap={d.overlap !== false && prevType === "hero"} />;
        case "intro":
            return <Intro d={d} ctx={ctx} />;
        case "rich_text":
            return <RichText d={d} ctx={ctx} />;
        case "highlight":
            return <Highlight d={d} ctx={ctx} />;
        case "steps":
            return <Steps d={d} ctx={ctx} />;
        case "quote":
            return <Quote d={d} ctx={ctx} />;
        case "myth_fact":
            return <MythFact d={d} ctx={ctx} />;
        case "gallery":
            return <Gallery d={d} ctx={ctx} />;
        case "image":
            return <ImageBlock d={d} ctx={ctx} />;
        case "video":
            return <VideoBlock d={d} ctx={ctx} />;
        case "products":
            return <Products d={d} ctx={ctx} />;
        case "story_banners":
            return <StoryBanners d={d} ctx={ctx} />;
        case "faq":
            return <Faq d={d} ctx={ctx} />;
        case "note":
            return <Note d={d} ctx={ctx} />;
        case "pendulum_showcase":
            // Full-bleed, full-screen animated section (shared with campaigns).
            return <PendulumShowcase data={d} LinkComponent={ctx.A} preview={ctx.preview} />;
        case "hero_dissolve":
            // Full-bleed stack of full-screen banners (shared with campaigns).
            return <HeroDissolve data={d} LinkComponent={ctx.A} preview={ctx.preview} />;
        default:
            return null;
    }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BlockProps = { d: Record<string, any>; ctx: Ctx };

function Btn({ ctx, href, children, light }: { ctx: Ctx; href: string; children: ReactNode; light?: boolean }) {
    const style: CSSProperties = {
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        height: 50,
        padding: "0 24px",
        borderRadius: 999,
        background: light ? "#fff" : ctx.theme.accent,
        color: light ? ctx.theme.accent : "#fff",
        textDecoration: "none",
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: "0.18em",
        textTransform: "uppercase",
    };
    const A = ctx.A;
    return href ? (
        <A href={href} className="bp-btn" style={style}>
            {children} <Arrow />
        </A>
    ) : (
        <span className="bp-btn" style={style}>{children} <Arrow /></span>
    );
}

/* ---- Hero ---- */

function Hero({ d, ctx }: BlockProps) {
    const { post, theme } = ctx;
    const A = ctx.A;
    const title1 = str(d.titleLine1) || post.title;
    const title2 = str(d.titleLine2);
    const image = str(d.image);
    const second = str(d.secondImage);
    const chips = list(d.chips).map((chip) => str(chip.text)).filter(Boolean).slice(0, 4);
    const product = ctx.products.get(str(d.productId));
    const href = safeHref(d.buttonLink) || productUrl(product);
    const buttonText = str(d.buttonText) || (product ? "Shop now" : "");
    const chipSpots: CSSProperties[] = [
        { left: "3%", top: "24%" },
        { right: "2%", top: "54%", animationDelay: "1.2s" },
        { left: "9%", bottom: "11%", animationDelay: "2.1s" },
        { right: "10%", top: "8%", animationDelay: "0.6s" },
    ];

    return (
        <header className="bp-hero" style={{ background: theme.heroBg }}>
            <div aria-hidden="true" style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)", backgroundSize: "26px 26px" }} />
            <div className="bp-wrap bp-hero-in" style={{ position: "relative" }}>
                <div>
                    {d.showBreadcrumb !== false && (
                        <nav aria-label="Breadcrumb" style={{ fontSize: 14, color: "rgba(255,255,255,0.65)", marginBottom: 26 }}>
                            <A href="/" style={{ color: "inherit", textDecoration: "none" }}>Home</A>
                            <span style={{ margin: "0 8px" }}>/</span>
                            <A href="/blog" style={{ color: "inherit", textDecoration: "none" }}>Blog</A>
                            <span style={{ margin: "0 8px" }}>/</span>
                            <span style={{ color: "#fff" }}>{categoryLabel(post.category)}</span>
                        </nav>
                    )}
                    {str(d.tag) && (
                        <span style={{ display: "inline-block", padding: "6px 12px", borderRadius: 999, background: "rgba(255,255,255,0.14)", fontSize: 12, fontWeight: 700, letterSpacing: "0.06em" }}>{str(d.tag)}</span>
                    )}
                    <h1 className="bp-h1">
                        {title1}
                        {title2 && (<><br /><span style={{ color: theme.heroAccent }}>{title2}</span></>)}
                    </h1>
                    {str(d.subtitle) && (
                        <p style={{ margin: "24px 0 30px", maxWidth: 520, fontSize: 19, lineHeight: 1.6, color: "rgba(255,255,255,0.82)" }}>{str(d.subtitle)}</p>
                    )}
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 24, marginTop: str(d.subtitle) ? 0 : 28 }}>
                        {d.showAuthor !== false && (
                            <span style={{ fontSize: 14, lineHeight: 1.5, color: "rgba(255,255,255,0.72)" }}>
                                <b style={{ color: "#fff", fontSize: 15 }}>{post.authorName || "Alpha Male Team"}</b>
                                <br />
                                {[formatBlogDate(post.publishedAt), readTime(post)].filter(Boolean).join(" · ")}
                            </span>
                        )}
                        {buttonText && <Btn ctx={ctx} href={href} light>{buttonText}</Btn>}
                    </div>
                </div>

                {(image || second || ctx.preview) && (
                    <div className="bp-hero-vis" aria-hidden={image ? undefined : true}>
                        <div className="bp-glow" style={{ position: "absolute", left: "14%", top: "13%", width: "72%", aspectRatio: "1", borderRadius: "50%", background: `radial-gradient(circle, ${theme.glow} 0%, transparent 70%)` }} />
                        <div style={{ position: "absolute", left: "23%", top: "21%", width: "56%", aspectRatio: "1", borderRadius: "50%", border: "1px dashed rgba(255,255,255,0.25)" }} />
                        {second && (
                            <img className="bp-float2" src={second} alt={str(d.secondImageAlt)} loading="lazy" style={{ position: "absolute", right: "5%", top: "10%", width: "30%", height: "30%", objectFit: "contain", filter: "drop-shadow(0 20px 20px rgba(0,0,0,0.35))" }} />
                        )}
                        {image ? (
                            <img className="bp-float" src={image} alt={str(d.imageAlt) || post.title} style={{ position: "absolute", left: "20%", top: "18%", width: "60%", height: "62%", objectFit: "contain", filter: "drop-shadow(0 40px 40px rgba(0,0,0,0.45))" }} />
                        ) : (
                            <div style={{ position: "absolute", left: "25%", top: "30%", width: "50%", padding: 20, textAlign: "center", border: "2px dashed rgba(255,255,255,0.35)", borderRadius: 20, fontSize: 13, color: "rgba(255,255,255,0.7)" }}>Add a main image</div>
                        )}
                        {chips.map((chip, index) => (
                            <span key={chip + index} className="bp-chip" style={{ position: "absolute", ...chipSpots[index], padding: "10px 16px", borderRadius: 999, background: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.3)", backdropFilter: "blur(8px)", fontSize: 14, fontWeight: 600, whiteSpace: "nowrap" }}>
                                {chip}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </header>
    );
}

/* ---- Feature cards (overlap the hero) ---- */

function FeatureCards({ d, ctx, overlap }: BlockProps & { overlap: boolean }) {
    const items = list(d.items).filter((item) => str(item.title) || str(item.text));
    if (!items.length) return <Empty ctx={ctx} label="Feature cards: add a few cards (icon, title, short text)." />;
    return (
        <section className="bp-wrap" style={{ position: "relative", marginTop: overlap ? -80 : 0, paddingTop: overlap ? 0 : 72 }}>
            <div className={`${items.length >= 4 ? "bp-g4" : "bp-g3"} bp-feat`}>
                {items.map((item, index) => (
                    <div key={item._key || index} className="bp-step bp-feat-card" style={{ padding: 26, borderRadius: 24, background: "#fff", border: `1px solid ${BORDER}`, boxShadow: "0 20px 40px -30px rgba(33,46,73,0.5)" }}>
                        <span className="bp-feat-icon" style={{ width: 54, height: 54, borderRadius: 16, background: ctx.theme.soft, color: ctx.theme.accent, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                            {str(item.image) ? <img src={str(item.image)} alt="" style={{ width: "70%", height: "70%", objectFit: "contain" }} /> : <Icon name={item.icon} size={28} />}
                        </span>
                        <div className="bp-feat-title" style={{ marginTop: 18, fontFamily: HEADING_FONT, fontWeight: 600, fontSize: 20, color: INK }}>{str(item.title)}</div>
                        <div className="bp-feat-text" style={{ marginTop: 6, fontSize: 15, lineHeight: 1.55, color: MUTED }}>{str(item.text)}</div>
                    </div>
                ))}
            </div>
        </section>
    );
}

/* ---- Intro (text + figure) ---- */

function Figure({ image, caption, alt, theme, height = 440, fit = "contain" }: { image: string; caption: string; alt: string; theme: Palette; height?: number; fit?: string }) {
    return (
        <figure className="bp-galw" style={{ margin: 0, borderRadius: 28, overflow: "hidden", background: fit === "cover" ? theme.soft : theme.softRadial, position: "relative", height }}>
            <img className="bp-galimg" src={image} alt={alt} loading="lazy" style={fit === "cover" ? { width: "100%", height: "100%", objectFit: "cover", display: "block" } : { position: "absolute", inset: "12%", width: "76%", height: "76%", objectFit: "contain" }} />
            {caption && (
                <figcaption style={{ position: "absolute", left: 16, bottom: 16, padding: "8px 14px", borderRadius: 999, background: "rgba(255,255,255,0.88)", fontSize: 13, fontWeight: 600, color: theme.accent }}>{caption}</figcaption>
            )}
        </figure>
    );
}

function Intro({ d, ctx }: BlockProps) {
    const body = str(d.body);
    const image = str(d.image);
    if (!body && !str(d.heading)) return <Empty ctx={ctx} label="Intro: add a heading and some text." />;
    const text = (
        <div>
            <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
            {str(d.heading) && <h2 className="bp-h2" style={{ marginBottom: 24, whiteSpace: "pre-line" }}>{str(d.heading)}</h2>}
            <Prose text={body} dropCap={d.dropCap !== false ? ctx.theme.accent : undefined} />
        </div>
    );
    return (
        <section className="bp-wrap bp-sec">
            {image ? (
                <div className="bp-split">
                    {d.imageSide === "left" ? (<><Figure image={image} caption={str(d.caption)} alt={str(d.imageAlt) || str(d.heading)} theme={ctx.theme} fit={d.imageFit} />{text}</>) : (<>{text}<Figure image={image} caption={str(d.caption)} alt={str(d.imageAlt) || str(d.heading)} theme={ctx.theme} fit={d.imageFit} /></>)}
                </div>
            ) : (
                <div style={{ maxWidth: 820 }}>{text}</div>
            )}
        </section>
    );
}

/* ---- Article text ---- */

function RichText({ d, ctx }: BlockProps) {
    const body = str(d.body);
    if (!body && !str(d.heading)) return <Empty ctx={ctx} label="Text: write a few paragraphs." />;
    return (
        <section className="bp-wrap bp-sec">
            <div style={{ maxWidth: d.width === "wide" ? 1200 : 820, margin: d.align === "center" ? "0 auto" : undefined }}>
                <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
                {str(d.heading) && <h2 className="bp-h2" style={{ marginBottom: 22 }}>{str(d.heading)}</h2>}
                <Prose text={body} />
            </div>
        </section>
    );
}

/* ---- Highlight band (e.g. "the pocket test") ---- */

function Highlight({ d, ctx }: BlockProps) {
    const [on, setOn] = useState(false);
    const image = str(d.image);
    const effect = str(d.effect) || "wallet";
    if (!str(d.heading) && !str(d.text)) return <Empty ctx={ctx} label="Highlight: add a heading, text and an image." />;
    return (
        <section style={{ marginTop: 80, background: ctx.theme.softGrad }}>
            <div className="bp-wrap bp-split" style={{ paddingTop: 90, paddingBottom: 90 }}>
                <div>
                    <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
                    <h2 className="bp-h2" style={{ color: ctx.theme.accent, marginBottom: 16 }}>{str(d.heading)}</h2>
                    <p style={{ margin: 0, fontSize: 18, lineHeight: 1.75, color: BODY, whiteSpace: "pre-line" }}>{str(d.text)}</p>
                </div>
                {image && effect === "wallet" ? (
                    <div
                        className="bp-wallet"
                        data-on={on ? "true" : "false"}
                        role="button"
                        tabIndex={0}
                        aria-pressed={on}
                        aria-label={str(d.hint) || "Slip it into the wallet"}
                        onClick={() => setOn(!on)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                setOn(!on);
                            }
                        }}
                        style={{ position: "relative", width: "min(450px, 100%)", height: 470, margin: "0 auto", cursor: "pointer", outline: "none" }}
                    >
                        {/* Pack sits behind the wallet and slides down into it on hover/tap. */}
                        <img className="bp-in" src={image} alt={str(d.imageAlt) || str(d.heading)} loading="lazy" style={{ position: "absolute", left: "21%", top: 0, width: "58%", height: 240, objectFit: "contain", transform: "rotate(-6deg)", filter: "drop-shadow(0 18px 18px rgba(0,0,0,0.3))", zIndex: 1 }} />
                        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 285, borderRadius: 26, background: "linear-gradient(160deg, #34456b 0%, #212e49 55%, #141c2e 100%)", boxShadow: "0 30px 50px -24px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.15)", zIndex: 2 }}>
                            <div style={{ position: "absolute", inset: 18, borderRadius: 16, border: "1.5px dashed rgba(255,255,255,0.25)" }} />
                            {str(d.walletLogo) && (
                                <img src={str(d.walletLogo)} alt="" loading="lazy" style={{ position: "absolute", right: 32, bottom: 30, width: 76, height: 76, objectFit: "contain", opacity: 0.9 }} />
                            )}
                        </div>
                        <span className="bp-hint" style={{ position: "absolute", left: "50%", bottom: -36, transform: "translateX(-50%)", whiteSpace: "nowrap", fontSize: 15, fontWeight: 600, color: ctx.theme.accent }}>
                            {str(d.hint) || "Hover to slip it in ↓"}
                        </span>
                    </div>
                ) : image ? (
                    <div style={{ position: "relative", height: 400 }}>
                        <img className={effect === "float" ? "bp-bob" : undefined} src={image} alt={str(d.imageAlt) || str(d.heading)} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "contain", filter: "drop-shadow(0 24px 24px rgba(0,0,0,0.25))" }} />
                    </div>
                ) : null}
            </div>
        </section>
    );
}

/* ---- Numbered steps (How to use) ---- */

function Steps({ d, ctx }: BlockProps) {
    const items = list(d.items).filter((item) => str(item.title) || str(item.text));
    if (!items.length) return <Empty ctx={ctx} label="Steps: add steps or import “How to use” from a product." />;
    return (
        <section className="bp-wrap bp-sec">
            <div className="bp-head-row">
                <div>
                    <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
                    {str(d.heading) && <h2 className="bp-h2">{str(d.heading)}</h2>}
                </div>
                {str(d.note) && (
                    <p style={{ margin: 0, maxWidth: 380, display: "flex", gap: 12, alignItems: "flex-start", fontSize: 15, lineHeight: 1.6, color: MUTED }}>
                        <span style={{ color: ctx.theme.accent, display: "flex", flex: "none" }}><Icon name="bin" /></span>
                        {str(d.note)}
                    </p>
                )}
            </div>
            <div className={`${items.length >= 4 ? "bp-g4" : "bp-g3"} bp-rail`} style={{ position: "relative" }}>
                {items.map((item, index) => (
                    <div key={item._key || index} className="bp-step bp-step-card" style={{ position: "relative", padding: "30px 28px", borderRadius: 26, background: "#fff", border: `1px solid ${BORDER}`, overflow: "hidden" }}>
                        <span aria-hidden="true" className="bp-step-num" style={{ position: "absolute", right: 18, top: 6, fontFamily: HEADING_FONT, fontSize: 84, fontWeight: 600, color: ctx.theme.soft }}>{String(index + 1).padStart(2, "0")}</span>
                        {str(item.image) ? (
                            <img src={str(item.image)} alt="" loading="lazy" className="bp-step-icon" style={{ position: "relative", width: 62, height: 62, borderRadius: 18, objectFit: "cover", background: ctx.theme.soft }} />
                        ) : (
                            <span className="bp-step-icon" style={{ position: "relative", width: 62, height: 62, borderRadius: 18, background: ctx.theme.accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Icon name={item.icon || ["calendar", "tear", "pinch", "roll"][index % 4]} size={30} />
                            </span>
                        )}
                        <h3 className="bp-step-title" style={{ position: "relative", margin: "22px 0 0", fontFamily: HEADING_FONT, fontWeight: 600, fontSize: 22, color: INK }}>{str(item.title)}</h3>
                        <p className="bp-step-text" style={{ position: "relative", margin: "8px 0 0", fontSize: 15, lineHeight: 1.6, color: MUTED }}>{str(item.text)}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}

/* ---- Big quote band ---- */

function Quote({ d, ctx }: BlockProps) {
    if (!str(d.text)) return <Empty ctx={ctx} label="Quote: add the quote text." />;
    const pattern = str(d.patternImage);
    return (
        <section style={{ position: "relative", overflow: "hidden", marginTop: 80, padding: "110px 0", background: ctx.theme.dark, color: "#fff", textAlign: "center" }}>
            {pattern && (
                <div aria-hidden="true" style={{ position: "absolute", inset: -40, backgroundImage: `url("${pattern.replace(/"/g, "")}")`, backgroundSize: 170, backgroundRepeat: "space", opacity: 0.07, transform: "rotate(-8deg)" }} />
            )}
            <div className="bp-wrap" style={{ position: "relative" }}>
                <div aria-hidden="true" style={{ fontFamily: HEADING_FONT, fontSize: 120, lineHeight: 0.6, color: ctx.theme.heroAccent }}>“</div>
                <blockquote className="bp-quote" style={{ margin: "20px auto 0", maxWidth: 900 }}>
                    {str(d.text)}
                    {str(d.accent) && (<><br /><span style={{ color: ctx.theme.heroAccent }}>{str(d.accent)}</span></>)}
                </blockquote>
                {str(d.attribution) && (
                    <p style={{ margin: "22px 0 0", fontSize: 14, fontWeight: 700, letterSpacing: "0.3em", textTransform: "uppercase", color: "rgba(255,255,255,0.65)" }}>{str(d.attribution)}</p>
                )}
            </div>
        </section>
    );
}

/* ---- Myth vs fact flip cards ---- */

function FlipCard({ item, ctx }: { item: Record<string, unknown>; ctx: Ctx }) {
    const [on, setOn] = useState(false);
    return (
        <div
            className="bp-flip"
            data-on={on ? "true" : "false"}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`Myth: ${str(item.myth)}. Fact: ${str(item.fact)}`}
            onClick={() => setOn(!on)}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setOn(!on);
                }
            }}
            style={{ height: 300 }}
        >
            <div className="bp-inner" style={{ position: "relative", width: "100%", height: "100%" }}>
                <div className="bp-face" style={{ position: "absolute", inset: 0, borderRadius: 26, padding: 34, background: ctx.theme.softGrad, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <span style={{ alignSelf: "flex-start", padding: "6px 12px", borderRadius: 999, background: "#fff", fontSize: 12, fontWeight: 700, letterSpacing: "0.2em", color: ctx.theme.eyebrow }}>MYTH</span>
                    <div style={{ fontFamily: HEADING_FONT, fontSize: 24, fontWeight: 600, lineHeight: 1.25, color: ctx.theme.accent }}>{str(item.myth)}</div>
                    <span style={{ fontSize: 13, fontWeight: 600, color: ctx.theme.eyebrow }}>Tap or hover to see the fact →</span>
                </div>
                <div className="bp-face" style={{ position: "absolute", inset: 0, borderRadius: 26, padding: 34, background: ctx.theme.dark, color: "#fff", transform: "rotateY(180deg)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <span style={{ alignSelf: "flex-start", padding: "6px 12px", borderRadius: 999, background: "rgba(255,255,255,0.15)", fontSize: 12, fontWeight: 700, letterSpacing: "0.2em" }}>FACT</span>
                    <div style={{ fontSize: 18, lineHeight: 1.6 }}>{str(item.fact)}</div>
                    <span style={{ width: 44, height: 44, borderRadius: "50%", background: "#176348", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Icon name="check" size={22} stroke={2.6} />
                    </span>
                </div>
            </div>
        </div>
    );
}

function MythFact({ d, ctx }: BlockProps) {
    const items = list(d.items).filter((item) => str(item.myth) && str(item.fact));
    if (!items.length) return <Empty ctx={ctx} label="Myth vs fact: add a myth and its fact." />;
    return (
        <section className="bp-wrap bp-sec">
            <div style={{ textAlign: "center", marginBottom: 40 }}>
                <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
                {str(d.heading) && <h2 className="bp-h2">{str(d.heading)}</h2>}
            </div>
            <div className="bp-g3">
                {items.map((item, index) => <FlipCard key={item._key || index} item={item} ctx={ctx} />)}
            </div>
        </section>
    );
}

/* ---- Gallery (1 large + smaller images) ---- */

function Gallery({ d, ctx }: BlockProps) {
    const items = list(d.items).filter((item) => str(item.image)).slice(0, 6);
    if (!items.length) return <Empty ctx={ctx} label="Gallery: add images or import a product's images." />;
    const backgrounds = [`radial-gradient(circle at 50% 45%, ${ctx.theme.accent} 0%, ${ctx.theme.dark} 85%)`, ctx.theme.dark, ctx.theme.softRadial];
    return (
        <section className="bp-wrap" style={{ paddingTop: 60 }}>
            {(str(d.eyebrow) || str(d.heading)) && (
                <div style={{ marginBottom: 28 }}>
                    <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
                    {str(d.heading) && <h2 className="bp-h2">{str(d.heading)}</h2>}
                </div>
            )}
            <div className="bp-gal">
                {items.map((item, index) => {
                    const cover = item.fit === "cover";
                    return (
                        <figure key={item._key || index} className="bp-galw" style={{ margin: 0, position: "relative", borderRadius: 26, overflow: "hidden", background: backgrounds[index % 3], height: "100%" }}>
                            <img className="bp-galimg" src={str(item.image)} alt={str(item.caption) || ctx.post.title} loading="lazy" style={{ width: "100%", height: "100%", padding: cover ? 0 : index === 0 ? "10%" : "12%", objectFit: cover ? "cover" : "contain", display: "block" }} />
                            {str(item.caption) && (
                                <figcaption style={{ position: "absolute", left: 14, bottom: 14, padding: "8px 14px", borderRadius: 999, background: "rgba(255,255,255,0.88)", fontSize: 13, fontWeight: 600, color: INK }}>{str(item.caption)}</figcaption>
                            )}
                        </figure>
                    );
                })}
            </div>
        </section>
    );
}

/* ---- Single image ---- */

function ImageBlock({ d, ctx }: BlockProps) {
    const image = str(d.image);
    if (!image) return <Empty ctx={ctx} label="Image: add an image." />;
    const A = ctx.A;
    const href = safeHref(d.link);
    const img = (
        <img src={image} alt={str(d.alt) || str(d.caption) || ctx.post.title} loading="lazy" style={{ width: "100%", height: Number(d.height) > 0 ? Number(d.height) : "auto", objectFit: d.fit === "contain" ? "contain" : "cover", display: "block", borderRadius: 26, background: ctx.theme.soft }} />
    );
    return (
        <section className="bp-wrap" style={{ paddingTop: 60 }}>
            <figure style={{ margin: 0 }}>
                {href ? <A href={href}>{img}</A> : img}
                {str(d.caption) && <figcaption style={{ marginTop: 12, fontSize: 14, color: MUTED, textAlign: "center" }}>{str(d.caption)}</figcaption>}
            </figure>
        </section>
    );
}

/* ---- Video ---- */

function VideoBlock({ d, ctx }: BlockProps) {
    const source = videoSource(str(d.url));
    if (!source) return <Empty ctx={ctx} label="Video: paste a YouTube, Vimeo or https .mp4 link." />;
    return (
        <section className="bp-wrap" style={{ paddingTop: 60 }}>
            {str(d.heading) && <h2 className="bp-h2" style={{ marginBottom: 24 }}>{str(d.heading)}</h2>}
            <div style={{ position: "relative", aspectRatio: d.portrait ? "9 / 16" : "16 / 9", maxWidth: d.portrait ? 420 : "100%", margin: "0 auto", borderRadius: 26, overflow: "hidden", background: "#000" }}>
                {source.kind === "iframe" ? (
                    <iframe src={source.src} title={str(d.heading) || "Video"} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }} />
                ) : (
                    <video src={source.src} controls playsInline preload="metadata" poster={str(d.poster) || undefined} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                )}
            </div>
            {str(d.caption) && <p style={{ marginTop: 12, fontSize: 14, color: MUTED, textAlign: "center" }}>{str(d.caption)}</p>}
        </section>
    );
}

/* ---- Product / link cards ("Pairs well with") ---- */

function Products({ d, ctx }: BlockProps) {
    const A = ctx.A;
    const cards = list(d.items)
        .map((item) => {
            const product = ctx.products.get(str(item.productId));
            if (str(item.productId) && !product && !ctx.preview) return null; // product hidden or removed
            return {
                key: item._key || str(item.productId) || str(item.title),
                title: str(item.title) || product?.name || "",
                text: str(item.text) || (product?.price ? inr(product.price) : ""),
                image: str(item.image) || product?.images?.[0] || "",
                href: safeHref(item.link) || productUrl(product),
                label: str(item.buttonLabel) || (product ? "Shop now" : "Read more"),
                bg: str(item.background) || "dark",
                cover: item.fit === "cover",
            };
        })
        .filter((card): card is NonNullable<typeof card> => !!card && !!card.title);
    if (!cards.length) return <Empty ctx={ctx} label="Product cards: pick products or add link cards." />;
    const bgFor = (bg: string) => (bg === "soft" ? ctx.theme.soft : bg === "white" ? "#fff" : `radial-gradient(circle at 50% 45%, ${ctx.theme.accent} 0%, ${ctx.theme.dark} 85%)`);

    return (
        <section className="bp-wrap bp-sec">
            <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
            {str(d.heading) && <h2 className="bp-h2" style={{ marginBottom: 36 }}>{str(d.heading)}</h2>}
            <div className="bp-g3 bp-rail">
                {cards.map((card) => {
                    const inner = (
                        <>
                            <div className="bp-prod-img" style={{ height: 250, overflow: "hidden", background: bgFor(card.bg) }}>
                                {card.image && <img className="bp-img" src={card.image} alt={card.title} loading="lazy" style={{ width: "100%", height: "100%", padding: card.cover ? 0 : "14%", objectFit: card.cover ? "cover" : "contain", display: "block" }} />}
                            </div>
                            <div className="bp-prod-body" style={{ padding: "24px 26px 26px" }}>
                                <h3 className="bp-prod-title" style={{ margin: 0, fontFamily: HEADING_FONT, fontWeight: 600, fontSize: 22, color: INK }}>{card.title}</h3>
                                {card.text && <div className="bp-prod-text" style={{ margin: "6px 0 16px", fontSize: 15, color: MUTED }}>{card.text}</div>}
                                <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: ctx.theme.accent }}>
                                    {card.label} <span className="bp-arrow" style={{ display: "flex" }}><Arrow size={16} /></span>
                                </span>
                            </div>
                        </>
                    );
                    const style: CSSProperties = { display: "flex", flexDirection: "column", textDecoration: "none", borderRadius: 26, overflow: "hidden", border: `1px solid ${BORDER}`, background: "#fff", color: INK };
                    return card.href ? (
                        <A key={card.key} href={card.href} className="bp-card" style={style}>{inner}</A>
                    ) : (
                        <div key={card.key} className="bp-card" style={style}>{inner}</div>
                    );
                })}
            </div>
        </section>
    );
}

/* ---- A product's story banners (storefront component) ---- */

/**
 * Two ways to fill it:
 *  - data.banners: chosen banners copied from a product (data.header = its
 *    story heading when "show heading" was on). Stays as copied.
 *  - data.productId only: every banner of that product, live.
 */
function StoryBanners({ d, ctx }: BlockProps) {
    const copied = list(d.banners).filter((banner) => str(banner.title));
    const product = ctx.products.get(str(d.productId));

    // Same shape the storefront's banner component reads from a product.
    const source: BlogProduct | null = copied.length
        ? { _id: str(d.sourceProductId), name: str(d.sourceProductName), storyBanners: copied, storyHeader: d.showHeader && d.header ? d.header : null, pageTheme: str(d.pageTheme), pageAccent: str(d.pageAccent) }
        : product ?? null;

    if (!source) return <Empty ctx={ctx} label="Story banners: choose banners from a product, or a product to show all its banners." />;
    if (ctx.renderStoryBanners) return <div style={{ marginTop: 80 }}>{ctx.renderStoryBanners(source)}</div>;

    // Admin preview: banners render only on the website.
    const banners = list(source.storyBanners);
    return (
        <div className="bp-wrap bp-sec">
            <div style={{ borderRadius: 26, padding: 40, background: ctx.theme.softGrad, textAlign: "center", color: ctx.theme.accent }}>
                <div style={{ fontFamily: HEADING_FONT, fontSize: 22, fontWeight: 600 }}>
                    {copied.length ? `${copied.length} story banner${copied.length === 1 ? "" : "s"}${source.name ? ` from ${source.name}` : ""}` : `${source.name}: all story banners`}
                </div>
                {banners.length ? (
                    <ul style={{ listStyle: "none", margin: "14px 0 0", padding: 0, fontSize: 14, color: MUTED }}>
                        {banners.map((banner, index) => <li key={index}>{str(banner.title)}</li>)}
                    </ul>
                ) : (
                    <p style={{ margin: "8px 0 0", fontSize: 14, color: MUTED }}>This product has no story banners yet (add them in the product editor).</p>
                )}
                <p style={{ margin: "12px 0 0", fontSize: 12, color: MUTED }}>Banners show in full on the website.</p>
            </div>
        </div>
    );
}

/* ---- FAQ + disclaimer + share ---- */

function Share({ ctx }: { ctx: Ctx }) {
    const [copied, setCopied] = useState(false);
    const open = (build: (url: string, title: string) => string) => {
        if (typeof window === "undefined") return;
        window.open(build(window.location.href, ctx.post.title), "_blank", "noopener,noreferrer");
    };
    const buttonStyle: CSSProperties = { width: 44, height: 44, borderRadius: "50%", border: `1.5px solid ${BORDER}`, background: "#fff", color: INK, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
    return (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14, marginTop: 26, padding: "22px 26px", borderRadius: 20, background: ctx.theme.soft }}>
            <span style={{ fontWeight: 600, fontSize: 16, color: ctx.theme.accent }}>{copied ? "Link copied" : "Share this guide"}</span>
            <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="bp-share" aria-label="Share on WhatsApp" style={buttonStyle} onClick={() => open((url, title) => `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" /></svg>
                </button>
                <button type="button" className="bp-share" aria-label="Share on Facebook" style={buttonStyle} onClick={() => open((url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v5h4v-5h3l1-4h-4V8z" /></svg>
                </button>
                <button type="button" className="bp-share" aria-label="Share on X" style={buttonStyle} onClick={() => open((url, title) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" /></svg>
                </button>
                <button
                    type="button"
                    className="bp-share"
                    aria-label="Copy link"
                    style={buttonStyle}
                    onClick={() => {
                        if (typeof navigator === "undefined" || !navigator.clipboard) return;
                        void navigator.clipboard.writeText(window.location.href).then(() => {
                            setCopied(true);
                            window.setTimeout(() => setCopied(false), 2000);
                        });
                    }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>
                </button>
            </div>
        </div>
    );
}

const FAQ_DEFAULT_CATEGORY = "General";
const faqCategory = (item: Record<string, unknown>) => str(item.category) || FAQ_DEFAULT_CATEGORY;
const faqTabLabel = (category: string) => (category === FAQ_DEFAULT_CATEGORY ? "General FAQs" : category);

/**
 * Accordion like the product page: everything closed at first, one open at a
 * time, and category tabs (General FAQs · Product · Usage …) when the
 * questions have more than one category.
 */
function Faq({ d, ctx }: BlockProps) {
    const items = list(d.items).filter((item) => str(item.question) && str(item.answer));
    const [openKey, setOpenKey] = useState<string | null>(null);
    const categories = Array.from(new Set(items.map(faqCategory))).sort((a, b) =>
        a === FAQ_DEFAULT_CATEGORY ? -1 : b === FAQ_DEFAULT_CATEGORY ? 1 : 0,
    );
    const [activeTab, setActiveTab] = useState(categories[0] ?? FAQ_DEFAULT_CATEGORY);
    if (!items.length && !str(d.disclaimer)) return <Empty ctx={ctx} label="FAQ: add questions or import FAQs from a product." />;

    const currentTab = categories.includes(activeTab) ? activeTab : categories[0];
    const visible = categories.length > 1 ? items.filter((item) => faqCategory(item) === currentTab) : items;
    const href = safeHref(d.buttonLink);

    return (
        <section className="bp-wrap bp-sec" style={{ paddingBottom: 40 }}>
            <div className="bp-faq">
                <div>
                    <Eyebrow text={str(d.eyebrow)} color={ctx.theme.eyebrow} />
                    {str(d.heading) && <h2 className="bp-h2" style={{ marginBottom: 18 }}>{str(d.heading)}</h2>}
                    {str(d.intro) && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: MUTED }}>{str(d.intro)}</p>}
                    {str(d.buttonText) && <div style={{ marginTop: 24 }}><Btn ctx={ctx} href={href}>{str(d.buttonText)}</Btn></div>}
                </div>
                <div>
                    {categories.length > 1 && (
                        <div className="bp-tabs" role="tablist" aria-label="FAQ categories">
                            {categories.map((category) => {
                                const selected = category === currentTab;
                                return (
                                    <button
                                        key={category}
                                        type="button"
                                        role="tab"
                                        aria-selected={selected}
                                        onClick={() => {
                                            setActiveTab(category);
                                            setOpenKey(null);
                                        }}
                                        style={{ flex: "none", padding: "9px 20px", borderRadius: 999, border: `1.5px solid ${selected ? ctx.theme.accent : BORDER}`, background: selected ? ctx.theme.accent : "#fff", color: selected ? "#fff" : INK, fontFamily: BODY_FONT, fontSize: 14, fontWeight: 600, cursor: "pointer" }}
                                    >
                                        {faqTabLabel(category)}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                    <div role={categories.length > 1 ? "tabpanel" : undefined}>
                        {visible.map((item, index) => {
                            const key = String(item._key || `${currentTab}-${index}`);
                            const open = openKey === key;
                            return (
                                <div key={key} className="bp-faq-item" data-open={open ? "true" : "false"} style={{ borderBottom: `1px solid ${BORDER}` }}>
                                    <h3 style={{ margin: 0 }}>
                                        <button
                                            type="button"
                                            aria-expanded={open}
                                            onClick={() => setOpenKey(open ? null : key)}
                                            className="bp-faq-q" style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "20px 0", background: "none", border: 0, cursor: "pointer", textAlign: "left", fontFamily: BODY_FONT, fontSize: 17, fontWeight: 600, color: INK }}
                                        >
                                            {str(item.question)}
                                            <span className="bp-chev" style={{ flex: "none", width: 32, height: 32, borderRadius: "50%", background: ctx.theme.soft, color: ctx.theme.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                                            </span>
                                        </button>
                                    </h3>
                                    <div className="bp-faq-panel" inert={!open}>
                                        <div style={{ overflow: "hidden" }}>
                                            <p className="bp-faq-a" style={{ margin: 0, paddingBottom: 20, fontSize: 16, lineHeight: 1.7, color: BODY, whiteSpace: "pre-line" }}>{str(item.answer)}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {str(d.disclaimer) && <NoteBox tone="warning" text={str(d.disclaimer)} />}
                    {d.showShare !== false && <Share ctx={ctx} />}
                </div>
            </div>
        </section>
    );
}

/* ---- Note / disclaimer ---- */

function NoteBox({ tone, text }: { tone: string; text: string }) {
    const warning = tone !== "info";
    return (
        <div role="note" style={{ display: "flex", gap: 12, marginTop: 26, padding: "16px 18px", borderRadius: 16, background: warning ? "#fff7e8" : "#eef1f6", color: warning ? "#6b5220" : INK, fontSize: 14, lineHeight: 1.6 }}>
            <span style={{ flex: "none", display: "flex", marginTop: 1 }}><Icon name="info" size={18} stroke={2} /></span>
            <span style={{ whiteSpace: "pre-line" }}>{text}</span>
        </div>
    );
}

function Note({ d, ctx }: BlockProps) {
    if (!str(d.text)) return <Empty ctx={ctx} label="Note: add the note text." />;
    return (
        <section className="bp-wrap" style={{ paddingTop: 40 }}>
            <div style={{ maxWidth: 820 }}>
                <NoteBox tone={str(d.tone) || "warning"} text={str(d.text)} />
            </div>
        </section>
    );
}
