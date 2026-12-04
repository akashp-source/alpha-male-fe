import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import StoryBannerCarousel from "@/Components/Product/StoryBannerCarousel";
import PullRevealStage from "@/Components/Product/PullRevealStage";
import TearPullStage from "@/Components/Product/TearPullStage";
import SprayStage from "@/Components/Product/SprayStage";
import SqueezeStage from "@/Components/Product/SqueezeStage";

// Loaded only when a header point has an icon (keeps lucide's icon list off
// pages that don't use one). Don't import anything else from that file here.
const StoryPointIcon = dynamic(() => import("@/Components/Product/StoryPointIcon"), {
    loading: () => <span aria-hidden="true" className="block h-4 w-4 shrink-0" />,
});

// (The small circle marker for header points now lives inside the card badge.)
import { canOptimizeImage } from "@/lib/image-hosts";
import { pageAccentKey, pageThemeKey, pageThemeVars } from "@/lib/page-theme";
import ShowcaseSlider from "@/Components/Product/ShowcaseSlider";

import type { Product } from "@/types/product";

type StoryBanner = NonNullable<Product["storyBanners"]>[number];

interface ProductStoryBannersProps {
    header?: Product["storyHeader"];
    banners?: Product["storyBanners"];
    /** Product page theme, for banners set to "Same as product". */
    pageTheme?: string;
    pageAccent?: string;
}

// Background + text colours per theme (brand tokens only).
const THEME = {
    light: { section: "bg-white text-brand-navy", muted: "text-brand-navy-muted", line: "border-olympus", number: "text-palladium" },
    pale: { section: "bg-pale-gray text-brand-navy", muted: "text-brand-navy-muted", line: "border-olympus", number: "text-medium-gray" },
    navy: { section: "bg-brand-navy text-white", muted: "text-olympus", line: "border-white/15", number: "text-white/35" },
    blush: { section: "bg-blush text-brand-navy", muted: "text-brand-navy-muted", line: "border-accent-rose/25", number: "text-accent-rose/40" },
    cream: { section: "bg-cream text-brand-navy", muted: "text-brand-navy-muted", line: "border-accent-orange/25", number: "text-accent-orange/40" },
    // Soft mint teal with a lighter glow (old deep teal was too dark):
    // teal: { section: "bg-teal-deep text-white", muted: "text-olympus", line: "border-white/15", number: "text-white/35" },
    teal: {
        section: "bg-teal-soft bg-[radial-gradient(ellipse_at_50%_100%,var(--color-teal-soft-light),var(--color-teal-soft)_70%)] text-brand-navy",
        muted: "text-brand-navy-muted",
        line: "border-brand-navy/15",
        number: "text-brand-navy/30",
    },
    // Boss / Icon / Legend / Bold: light backgrounds from the pack photos.
    sand: {
        section: "bg-sand bg-[radial-gradient(ellipse_at_50%_100%,var(--color-sand-light),var(--color-sand)_70%)] text-brand-navy",
        muted: "text-brand-navy-muted",
        line: "border-accent-gold-deep/25",
        number: "text-accent-gold-deep/40",
    },
    mint: {
        section: "bg-mint bg-[radial-gradient(ellipse_at_50%_100%,var(--color-mint-light),var(--color-mint)_70%)] text-brand-navy",
        muted: "text-brand-navy-muted",
        line: "border-accent-emerald/25",
        number: "text-accent-emerald/40",
    },
    petal: {
        section: "bg-petal bg-[radial-gradient(ellipse_at_50%_100%,var(--color-petal-light),var(--color-petal)_70%)] text-brand-navy",
        muted: "text-brand-navy-muted",
        line: "border-accent-wine/25",
        number: "text-accent-wine/40",
    },
    mist: {
        section: "bg-mist bg-[radial-gradient(ellipse_at_50%_100%,var(--color-mist-light),var(--color-mist)_70%)] text-brand-navy",
        muted: "text-brand-navy-muted",
        line: "border-brand-navy/15",
        number: "text-brand-navy/30",
    },
    // Product page theme set to a colour code (admin): light or dark background.
    custom: { section: "bg-(--page-bg) text-brand-navy", muted: "text-brand-navy-muted", line: "border-brand-navy/15", number: "text-brand-navy/30" },
    customdark: { section: "bg-(--page-bg) text-white", muted: "text-white/70", line: "border-white/15", number: "text-white/35" },
} as const;

/** Dark backgrounds: white text, light buttons and pills. */
const isDark = (theme?: string) => theme === "navy" || theme === "customdark";

const themeOf = (banner: StoryBanner) => THEME[banner.theme as keyof typeof THEME] ?? THEME.light;

/** Accent colour for labels, numbers and lines ("" = inherit the theme's text colour). */
const ACCENTS = {
    rose: {
        light: { text: "text-accent-rose", bg: "bg-accent-rose", border: "border-accent-rose" },
        dark: { text: "text-accent-rose-light", bg: "bg-accent-rose-light", border: "border-accent-rose-light" },
    },
    orange: {
        light: { text: "text-accent-orange", bg: "bg-accent-orange", border: "border-accent-orange" },
        dark: { text: "text-accent-orange-light", bg: "bg-accent-orange-light", border: "border-accent-orange-light" },
    },
    gold: {
        light: { text: "text-accent-gold-deep", bg: "bg-accent-gold-deep", border: "border-accent-gold-deep" },
        dark: { text: "text-accent-gold-light", bg: "bg-accent-gold-light", border: "border-accent-gold-light" },
    },
    emerald: {
        light: { text: "text-accent-emerald", bg: "bg-accent-emerald", border: "border-accent-emerald" },
        dark: { text: "text-accent-emerald-light", bg: "bg-accent-emerald-light", border: "border-accent-emerald-light" },
    },
    wine: {
        light: { text: "text-accent-wine", bg: "bg-accent-wine", border: "border-accent-wine" },
        dark: { text: "text-accent-wine-light", bg: "bg-accent-wine-light", border: "border-accent-wine-light" },
    },
    deepteal: {
        light: { text: "text-accent-deepteal", bg: "bg-accent-deepteal", border: "border-accent-deepteal" },
        dark: { text: "text-accent-deepteal-light", bg: "bg-accent-deepteal-light", border: "border-accent-deepteal-light" },
    },
    // Dark brown (Boss pack).
    brown: {
        light: { text: "text-accent-brown", bg: "bg-accent-brown", border: "border-accent-brown" },
        dark: { text: "text-accent-brown-light", bg: "bg-accent-brown-light", border: "border-accent-brown-light" },
    },
    // Product page accent set to a colour code (admin).
    custom: {
        light: { text: "text-(--page-accent)", bg: "bg-(--page-accent)", border: "border-(--page-accent)" },
        dark: { text: "text-(--page-accent-light)", bg: "bg-(--page-accent-light)", border: "border-(--page-accent-light)" },
    },
} as const;

function accentOf(banner: StoryBanner) {
    const accent = ACCENTS[banner.accent as keyof typeof ACCENTS];
    if (!accent) return { text: "", bg: "bg-current", border: "border-current" };
    return isDark(banner.theme) ? accent.dark : accent.light;
}

/** Short centred rule under a title. */
function Divider({ className }: { className: string }) {
    return <span aria-hidden="true" className={`mx-auto mt-5 block h-px w-14 opacity-60 ${className}`} />;
}

/** Optional banner button. No link = scroll to the buy box (#buy). */
function BannerCta({ banner, className }: { banner: StoryBanner; className: string }) {
    if (!banner.ctaLabel) return null;
    const href = banner.ctaHref || "#buy";
    const classes = `inline-flex min-h-11 items-center justify-center rounded-full px-7 font-body text-[11px] font-bold uppercase tracking-[0.18em] transition ${className}`;
    if (href.startsWith("#")) {
        return <a href={href} className={classes}>{banner.ctaLabel}</a>;
    }
    if (/^https?:/i.test(href)) {
        return <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>{banner.ctaLabel}</a>;
    }
    return <Link href={href} className={classes}>{banner.ctaLabel}</Link>;
}

// The one label style for every banner (and the heading above them): 10px on
// phones like the other product-page labels, 12px from tablets up.
const eyebrowClass = "font-body text-[10px] font-semibold uppercase tracking-[0.22em] sm:text-[12px]";

/** Big decorative number, e.g. "01" (the banner title carries the meaning). */
function BannerNumber({ value, className }: { value?: string; className: string }) {
    if (!value) return null;
    return (
        <p aria-hidden="true" className={`font-heading text-4xl font-normal leading-none sm:text-6xl ${className}`}>
            {value}
        </p>
    );
}

/** 01 layout: image card on the left, text + stats row on the right. */
function FeatureBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    return (
        <div className="pdp-container grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
            {banner.image && (
                // Image keeps its own shape (no fixed box), so nothing is cropped or zoomed.
                <div className="relative overflow-hidden rounded-3xl bg-pale-gray shadow-[0_18px_40px_rgba(33,46,73,0.18)]">
                    <Image unoptimized={!canOptimizeImage(banner.image)} src={banner.image}
                        alt={banner.imageAlt || ""}
                        width={1200}
                        height={900}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="block h-auto w-full"
                    />
                    {banner.imageBadge && (
                        <span className={`absolute bottom-4 left-4 rounded-full bg-white px-3.5 py-1.5 text-brand-navy shadow ${eyebrowClass} tracking-[0.16em]`}>
                            {banner.imageBadge}
                        </span>
                    )}
                </div>
            )}
            {/* Phones/tablets (stacked): centred like the rest of the page */}
            <div className="max-lg:text-center">
                <BannerNumber value={banner.number} className={theme.number} />
                {banner.eyebrow && <p className={`${eyebrowClass} mt-4 ${accentOf(banner).text}`}>{banner.eyebrow}</p>}
                <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-4xl">{banner.title}</h2>
                {banner.body && <p className={`mt-4 whitespace-pre-line font-body text-sm leading-relaxed sm:text-base ${theme.muted}`}>{banner.body}</p>}
                {banner.items.length > 0 && (
                    <dl className={`mt-7 grid border-y ${theme.line}`} style={{ gridTemplateColumns: `repeat(${banner.items.length}, minmax(0, 1fr))` }}>
                        {banner.items.map((item, index) => (
                            <div key={index} className={`py-4 pr-3 ${index > 0 ? `border-l pl-4 ${theme.line}` : ""}`}>
                                <dt className="font-heading text-lg leading-tight sm:text-xl">{item.title}</dt>
                                <dd className={`mt-1 font-body text-xs ${theme.muted}`}>{item.text}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </div>
        </div>
    );
}

/** 02 layout: centred intro, then round step photos. */
function StepsBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    return (
        <div className="pdp-container text-center">
            <BannerNumber value={banner.number} className={theme.number} />
            {banner.eyebrow && <p className={`${eyebrowClass} mt-4`}>{banner.eyebrow}</p>}
            <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-4xl">{banner.title}</h2>
            {banner.body && <p className={`mx-auto mt-4 max-w-xl whitespace-pre-line font-body text-sm leading-relaxed ${theme.muted}`}>{banner.body}</p>}
            {banner.items.length > 0 && (
                // Phones: steps side by side with small photos (3 per row, 2 when there are 4),
                // so the banner stays short. Tablet/desktop unchanged.
                <ol className={`mt-12 grid gap-12 sm:grid-cols-2 lg:flex lg:justify-center lg:gap-28 xl:gap-36 max-sm:mt-8 max-sm:gap-x-3 max-sm:gap-y-7 ${banner.items.length === 4 ? "max-sm:grid-cols-2" : "max-sm:grid-cols-3"}`}>
                    {banner.items.map((item, index) => (
                        <li key={index} className="flex min-w-0 flex-col items-center">
                            {/* Old look: white ring (border + white glow) + layered shadow
                            <span
                                className={`relative h-36 w-36 overflow-hidden rounded-full border-4 border-white bg-white sm:h-44 sm:w-44 max-sm:h-[5.5rem] max-sm:w-[5.5rem] max-sm:border-[3px] ${isDark(banner.theme)
                                    ? "shadow-[0_6px_14px_rgba(0,0,0,0.35),0_22px_48px_rgba(0,0,0,0.5),0_0_0_8px_rgba(255,255,255,0.06)]"
                                    : "shadow-[0_6px_14px_rgba(33,46,73,0.14),0_22px_48px_rgba(33,46,73,0.22),0_0_0_8px_rgba(255,255,255,0.7)]"
                                    }`}
                            > */}
                            {/* Round photo, no white ring: just the soft drop shadow */}
                            <span
                                className={`relative h-36 w-36 overflow-hidden rounded-full sm:h-44 sm:w-44 max-sm:h-[5.5rem] max-sm:w-[5.5rem] ${isDark(banner.theme)
                                    ? "shadow-[0_6px_14px_rgba(0,0,0,0.35),0_22px_48px_rgba(0,0,0,0.5)]"
                                    : "shadow-[0_6px_14px_rgba(33,46,73,0.14),0_22px_48px_rgba(33,46,73,0.22)]"
                                    }`}
                            >
                                {/* Zoomed a little so the circle edge trims the white frame
                                    some step photos have built in. */}
                                {item.image && <Image unoptimized={!canOptimizeImage(item.image)} src={item.image} alt="" fill sizes="200px" className="scale-[1.26] object-cover" />}
                            </span>
                            {/* Pill flips colours on navy so it stays visible */}
                            <span
                                className={`mt-6 rounded-full px-3 py-1 ${eyebrowClass} tracking-[0.16em] max-sm:mt-4 max-sm:px-2 max-sm:py-0.5 max-sm:text-[8px] ${isDark(banner.theme) ? "bg-white text-brand-navy" : "bg-brand-navy text-white"}`}
                            >
                                Step {index + 1}
                            </span>
                            {/* Cinzel step titles, matching the design */}
                            {item.title && <h3 className="mt-4 font-heading text-lg font-semibold leading-tight max-sm:mt-2 max-sm:text-sm">{item.title}</h3>}
                            {item.text && <p className={`mt-1.5 font-body text-xs ${theme.muted} max-sm:mt-1 max-sm:text-[11px] max-sm:leading-snug`}>{item.text}</p>}
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}

// Where the floating tags sit on the split image.
const TAG_POSITIONS = [
    "left-2 top-[12%] sm:left-0 sm:-translate-x-1/4",
    "bottom-[12%] right-2 sm:right-0 sm:translate-x-1/4",
    "right-2 top-1/2 sm:right-0 sm:translate-x-1/4",
];

/** 03 layout: text + points on the left, image with floating tags on the right. */
function SplitBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    return (
        <div className="pdp-container grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
            {/* Phones/tablets (stacked): centred like the rest of the page */}
            <div className="max-lg:text-center">
                <BannerNumber value={banner.number} className={theme.number} />
                {banner.eyebrow && <p className={`${eyebrowClass} mt-4`}>{banner.eyebrow}</p>}
                <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-4xl">{banner.title}</h2>
                {banner.body && <p className={`mt-4 whitespace-pre-line font-body text-sm leading-relaxed sm:text-base ${theme.muted}`}>{banner.body}</p>}
                {banner.items.length > 0 && (
                    // Points stay left-aligned on phones too, so the dot lines up with wrapped text.
                    <ul className={`mt-6 border-t text-left ${theme.line}`}>
                        {banner.items.map((item, index) => (
                            <li key={index} className={`flex items-baseline gap-3 border-b py-3 font-body text-[13px] leading-snug sm:py-3.5 sm:text-sm ${theme.line}`}>
                                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
                                <span>
                                    {item.title && <strong className="font-semibold">{item.title}</strong>}
                                    {item.title && item.text && " - "}
                                    {item.text && <span className={theme.muted}>{item.text}</span>}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            {banner.image && (
                <div className="relative mx-auto w-fit">
                    {/* Image keeps its own shape (no fixed box), so nothing is cropped.
                        Height capped at 70% of the screen so a tall photo never fills it. */}
                    <div className="relative overflow-hidden rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
                        <Image unoptimized={!canOptimizeImage(banner.image)} src={banner.image}
                            alt={banner.imageAlt || ""}
                            width={600}
                            height={1000}
                            sizes="(max-width: 1024px) 80vw, 384px"
                            className="block h-auto max-h-[70vh] w-auto max-w-[min(24rem,85vw)]"
                        />
                    </div>
                    {banner.tags.map((tag, index) => (
                        <span
                            key={index}
                            className={`absolute rounded-xl bg-white px-3.5 py-2 font-body text-xs font-semibold text-brand-navy shadow-lg ${TAG_POSITIONS[index] ?? ""}`}
                        >
                            {tag}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

/** 04 layout: full-width photo with the text over its left side (stacked on phones). */
function HeroBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);

    // Same text block for phones (above the photo) and desktop (on the photo).
    const text = (desktop: boolean) => (
        <>
            {banner.eyebrow && (
                // Phones: the shared label style. Desktop (over the photo): same
                // look, scaled with the photo, never above the shared 12px.
                <p className={desktop ? "font-body text-[clamp(9px,0.85cqw,12px)] font-semibold uppercase tracking-[0.22em]" : eyebrowClass}>
                    {banner.eyebrow}
                </p>
            )}
            <h2 className={`font-heading leading-[1.12] ${desktop ? "mt-[0.6em] text-[clamp(1.25rem,2.9cqw,2.6rem)]" : "mt-3 text-2xl sm:text-4xl"}`}>
                {banner.title}
            </h2>
            {banner.subtitle && (
                <p className={`flex items-center justify-center gap-3 font-body font-medium ${desktop ? "mt-[0.9em] text-[clamp(0.75rem,1.2cqw,1.05rem)]" : "mt-4 text-sm sm:text-base"}`}>
                    <span aria-hidden="true" className={`w-[2.2em] border-t ${theme.line} border-current opacity-50`} />
                    <span className="whitespace-pre-line">{banner.subtitle}</span>
                    <span aria-hidden="true" className={`w-[2.2em] border-t ${theme.line} border-current opacity-50`} />
                </p>
            )}
            {banner.body && (
                <p className={`whitespace-pre-line font-body leading-relaxed ${theme.muted} ${desktop ? "mt-[0.9em] text-[clamp(0.7rem,1cqw,0.95rem)]" : "mt-4 text-sm"}`}>
                    {banner.body}
                </p>
            )}
        </>
    );

    return (
        <div className="pdp-container">
            {/* Phones/tablets: text above the photo */}
            <div className="pb-6 text-center lg:hidden">{text(false)}</div>

            {banner.image ? (
                // A card inside the page width (not full screen). The photo keeps
                // its own shape; on desktop the text sits in its empty top-left
                // area and scales with the card (container units).
                <div className="@container relative overflow-hidden rounded-3xl shadow-[0_18px_40px_rgba(33,46,73,0.18)]">
                    <Image unoptimized={!canOptimizeImage(banner.image)} src={banner.image}
                        alt={banner.imageAlt || ""}
                        width={2140}
                        height={1200}
                        sizes="(max-width: 1200px) 100vw, 1200px"
                        className="block h-auto w-full"
                    />
                    <div className="absolute left-[8%] top-[7%] hidden w-[40%] text-center lg:block">{text(true)}</div>
                </div>
            ) : (
                <div className="hidden text-center lg:block">{text(true)}</div>
            )}
        </div>
    );
}

/** Intro: centred label, title, short rule and text (e.g. "In the mood for closer?"). */
function IntroBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    return (
        <div className="pdp-container text-center">
            {banner.eyebrow && <p className={`${eyebrowClass} ${accent.text}`}>{banner.eyebrow} </p>}
            <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-5xl">{banner.title}</h2>
            {/* <Divider className={accent.bg} /> */}
            {banner.subtitle && <p className="mx-auto mt-5 max-w-2xl whitespace-pre-line font-body text-sm font-medium sm:text-base">{banner.subtitle}</p>}
            {banner.body && (
                <p className={`mx-auto mt-5 max-w-2xl whitespace-pre-line font-body text-sm leading-7 sm:text-base sm:leading-8 ${theme.muted}`}>
                    {banner.body}
                </p>
            )}
            <BannerCta banner={banner} className={isDark(banner.theme) ? "mt-8 bg-white text-brand-navy hover:bg-olympus" : "mt-8 bg-brand-navy text-white hover:bg-[#14284d]"} />
        </div>
    );
}

/** Features: heading on the left, then one row per feature with its picture on alternating sides. */
function FeaturesBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    return (
        // Phones/tablets: heading and row text centred like the rest of the page.
        <div className="pdp-container max-lg:text-center">
            {banner.eyebrow && <p className={`${eyebrowClass} ${accent.text}`}>{banner.eyebrow}</p>}
            <h2 className={`mt-2 font-heading text-[1.75rem] leading-tight sm:text-5xl ${accent.text}`}>{banner.title}</h2>
            {banner.subtitle && <p className="mt-2 whitespace-pre-line font-heading text-base uppercase tracking-[0.06em] sm:text-lg">{banner.subtitle}</p>}
            {banner.body && <p className={`mt-4 max-w-2xl whitespace-pre-line font-body text-sm leading-relaxed max-lg:mx-auto sm:text-base ${theme.muted}`}>{banner.body}</p>}

            {banner.items.length > 0 && (
                <ol className="mx-auto mt-10 max-w-4xl space-y-10 sm:mt-14 sm:space-y-14">
                    {banner.items.map((item, index) => {
                        const flip = index % 2 === 1;
                        return (
                            <li key={index} className={`flex items-center gap-4 sm:gap-6 ${flip ? "flex-row-reverse" : ""}`}>
                                <span className="relative flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#f4f5f8] sm:h-40 sm:w-32">
                                    {item.image && (
                                        <Image unoptimized={!canOptimizeImage(item.image)} src={item.image} alt="" fill sizes="128px" className="object-contain p-2" />
                                    )}
                                </span>
                                {/* Connector: line ending in a dot, pointing at the text */}
                                <span aria-hidden="true" className={`hidden w-12 shrink-0 items-center sm:flex lg:w-20 ${flip ? "flex-row-reverse" : ""}`}>
                                    <span className={`h-2 w-2 rounded-full ${accent.bg}`} />
                                    <span className={`flex-1 border-t opacity-40 ${accent.border}`} />
                                    <span className={`h-1.5 w-1.5 rounded-full ${accent.bg} opacity-70`} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className={`${eyebrowClass} ${accent.text}`}>
                                        {String(index + 1).padStart(2, "0")}
                                        {item.label && ` · ${item.label}`}
                                    </p>
                                    {item.title && <h3 className="mt-1.5 font-heading text-lg leading-snug sm:text-2xl">{item.title}</h3>}
                                    {item.text && <p className={`mt-1.5 font-body text-xs leading-relaxed sm:text-sm ${theme.muted}`}>{item.text}</p>}
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </div>
    );
}

/** Showcase: centred label, title and text over a big photo (own phone photo optional), then a button. */
function ShowcaseBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    const navy = isDark(banner.theme);
    const photo = (src: string, className: string, mobile: boolean) => (
        <div className={`relative overflow-hidden rounded-3xl ${navy ? "shadow-[0_24px_60px_rgba(0,0,0,0.35)] ring-1 ring-white/10" : "shadow-[0_18px_40px_rgba(33,46,73,0.18)]"} ${className}`}>
            <Image unoptimized={!canOptimizeImage(src)} src={src}
                alt={banner.imageAlt || ""}
                width={mobile ? 800 : 1600}
                height={mobile ? 1000 : 900}
                sizes={mobile ? "100vw" : "(max-width: 1200px) 100vw, 1100px"}
                className="block h-auto w-full"
            />
        </div>
    );
    // Optional tilted tag in the banner's top corner, beside the heading
    // (admin: text + left / right), measured from the screen edge so it sits in
    // the empty space beside the 1200px content. Below 1280px wide there is no
    // room beside the title, so it is centred above the label instead.
    const tag = banner.tiltedTag?.trim();
    const tagLeft = banner.tiltedTagSide === "left";
    const hasAccent = Boolean(ACCENTS[banner.accent as keyof typeof ACCENTS]);
    const tagColours = hasAccent
        ? `${accent.bg} ${navy ? "text-brand-navy" : "text-white"}`
        : navy ? "bg-white text-brand-navy" : "bg-brand-navy text-white";
    const tiltedTag = tag ? (
        <span
            className={`pointer-events-none relative z-20 mb-5 inline-block max-w-[85%] rounded-md px-3 py-1.5 text-center font-body text-[10px] font-bold uppercase leading-snug tracking-[0.16em] shadow-[0_10px_24px_rgba(33,46,73,0.28)] ring-2 ring-white/70 sm:px-4 sm:py-2 sm:text-xs xl:absolute xl:top-16 xl:mb-0 xl:max-w-[13rem] 2xl:top-20 2xl:max-w-[18rem] ${tagColours} ${tagLeft ? "-rotate-6 xl:left-[calc((1200px_-_100vw)/2_+_2.5rem)]" : "rotate-6 xl:right-[calc((1200px_-_100vw)/2_+_2.5rem)]"}`}
        >
            {tag}
        </span>
    ) : null;
    return (
        <div className="pdp-container relative text-center">
            {tiltedTag}
            {banner.eyebrow && <p className={`${eyebrowClass} ${accent.text}`}>{banner.eyebrow}</p>}
            <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-4xl">{banner.title}</h2>
            {/* Short line under the title, removed: <Divider className={accent.bg} /> */}
            {banner.body && <p className={`mx-auto mt-5 max-w-2xl whitespace-pre-line font-body text-sm leading-relaxed sm:text-base ${theme.muted}`}>{banner.body}</p>}
            {/* Extra photos added: main photo + those slide every 2 seconds */}
            {banner.image && (banner.slides?.length ?? 0) > 0 ? (
                <div className="mx-auto mt-8 max-w-5xl sm:mt-10">
                    <ShowcaseSlider
                        slides={[{ image: banner.image, mobileImage: banner.mobileImage }, ...(banner.slides ?? [])]}
                        alt={banner.imageAlt || ""}
                        navy={navy}
                    />
                </div>
            ) : banner.image && (
                <div className="mx-auto mt-8 max-w-5xl sm:mt-10">
                    {banner.mobileImage ? (
                        <>
                            {photo(banner.mobileImage, "sm:hidden", true)}
                            {photo(banner.image, "hidden sm:block", false)}
                        </>
                    ) : (
                        photo(banner.image, "", false)
                    )}
                </div>
            )}
            <BannerCta banner={banner} className={navy ? "mt-8 bg-white text-brand-navy hover:bg-olympus" : "mt-8 bg-brand-navy text-white hover:bg-[#14284d]"} />
        </div>
    );
}

/** Cards: label + title on the left, short note on the right, then numbered cards (e.g. how-to steps). */
/*
 * Old cards design (label + title left, note right, plain numbered cards):
 * replaced by the centred how-to layout below.
 */

/** Cards: centred label, title and line, then numbered cards with optional pictures (e.g. how-to steps), then an optional navy strip. */
function CardsBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    const navy = isDark(banner.theme);
    const items = (banner.items ?? []).filter((item) => item?.title?.trim() || item?.text?.trim() || item?.image?.trim() || item?.icon?.trim());
    const count = items.length;
    // Phones: 2 per row. Desktop: 4 in a row for 4 cards, else up to 3 per row.
    const desktopColumns = count >= 5 || count === 3 ? "lg:grid-cols-3" : count === 4 ? "md:grid-cols-4" : "";
    const stripTitle = banner.subtitle?.trim();
    const points = (banner.tags ?? []).map((tag) => tag?.trim()).filter(Boolean);
    const stripImage = banner.image?.trim();
    // The strip shows once it has anything: a pack photo, a headline or points.
    const showStrip = Boolean(stripTitle || stripImage || points.length);
    const card = navy ? "bg-white/[0.06] ring-1 ring-white/12" : "bg-white shadow-[0_10px_28px_rgba(33,46,73,0.08)] ring-1 ring-black/[0.04]";
    const pictureBox = navy ? "bg-white/[0.06]" : "bg-[#f7f4f2]";
    const badge = navy ? "bg-white text-brand-navy" : "bg-brand-navy text-white";

    return (
        <div className="pdp-container">
            <div className="mx-auto max-w-2xl text-center">
                {banner.eyebrow && <p className={`${eyebrowClass} ${accent.text}`}>{banner.eyebrow}</p>}
                <h2 className="mt-2 font-heading text-2xl leading-tight sm:mt-3 sm:text-4xl">{banner.title}</h2>
                {banner.body && <p className={`mt-2 whitespace-pre-line font-body text-sm leading-relaxed sm:mt-3 sm:text-base ${theme.muted}`}>{banner.body}</p>}
            </div>

            {count > 0 && (
                <ol className={`mx-auto mt-7 grid max-w-6xl grid-cols-2 gap-3 sm:mt-10 sm:gap-5 ${desktopColumns}`}>
                    {items.map((item, index) => {
                        const image = item.image?.trim();
                        return (
                            <li key={index} className={`flex flex-col rounded-2xl p-2.5 sm:p-3.5 ${card}`}>
                                {/* No photo but an icon (e.g. how-to steps): the icon in the same picture box */}
                                {!image && item.icon?.trim() && (
                                    <div aria-hidden="true" className={`flex aspect-[16/9] items-center justify-center rounded-xl ${pictureBox} ${navy ? "text-white" : "text-brand-navy"}`}>
                                        <StoryPointIcon name={item.icon.trim()} size={30} circleClassName="bg-current" />
                                    </div>
                                )}
                                {image && (
                                    <div className={`relative aspect-[4/3] overflow-hidden rounded-xl ${pictureBox}`}>
                                        <Image
                                            unoptimized={!canOptimizeImage(image)}
                                            src={image}
                                            alt=""
                                            fill
                                            sizes="(max-width: 1024px) 50vw, 360px"
                                            className="object-cover"
                                        />
                                    </div>
                                )}
                                <div className={`flex items-start gap-2 sm:gap-2.5 ${image || item.icon?.trim() ? "mt-3 sm:mt-4" : "mt-1"} px-0.5`}>
                                    <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-body text-[10px] font-bold sm:h-7 sm:w-7 sm:text-xs ${badge}`}>
                                        {index + 1}
                                    </span>
                                    {item.title && <h3 className="font-heading text-[13px] leading-snug sm:text-lg">{item.title}</h3>}
                                </div>
                                {item.text && <p className={`mt-1.5 px-0.5 font-body text-[11px] leading-relaxed sm:mt-2 sm:text-sm ${theme.muted}`}>{item.text}</p>}
                            </li>
                        );
                    })}
                </ol>
            )}

            {showStrip && (
                <div className={`mx-auto mt-6 flex max-w-6xl items-center gap-3 rounded-2xl p-3 sm:mt-8 sm:gap-5 sm:p-4 ${navy ? "bg-white/10 text-white ring-1 ring-white/15" : "bg-brand-navy text-white"}`}>
                    {stripImage && (
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white/10 sm:h-20 sm:w-20">
                            <Image
                                unoptimized={!canOptimizeImage(stripImage)}
                                src={stripImage}
                                alt={banner.imageAlt || ""}
                                fill
                                sizes="80px"
                                className="object-cover"
                            />
                        </div>
                    )}
                    <div className="min-w-0">
                        {stripTitle && <p className="font-heading text-sm leading-snug text-white sm:text-xl">{stripTitle}</p>}
                        {points.length > 0 && (
                            <p className={`font-body text-[11px] leading-relaxed text-white/75 sm:text-sm ${stripTitle ? "mt-1" : ""}`}>{points.join(" · ")}</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/**
 * Pull to reveal: label, title, text and feature chips on the left; on the
 * right, a picture visitors press and pull up to slide the second image out
 * from behind the first (e.g. a strip out of the sachet). Stacked and centred
 * on phones.
 */
function RevealBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    const dark = isDark(banner.theme);
    const points = (banner.items ?? []).filter((item) => item?.title?.trim());
    const chip = dark ? "bg-white/[0.06] ring-1 ring-white/12" : "bg-white/70 ring-1 ring-brand-navy/[0.06]";
    const dot = dark ? "bg-white text-brand-navy" : "bg-brand-navy text-white";
    // Tear-open style: the points stay faint until the item is pulled out of
    // the packet, then fade in one after another.
    const tearStyle = Boolean(banner.tearImage?.trim());
    const pointReveal = tearStyle
        ? "opacity-20 translate-y-1.5 transition-[opacity,translate] duration-500 ease-out group-has-[[data-pulled=true]]:translate-y-0 group-has-[[data-pulled=true]]:opacity-100 motion-reduce:transition-none"
        : "";
    const hasStage = Boolean(banner.image || banner.revealImage);
    const sideBySide = hasStage && points.length > 0;
    return (
        // Phones/tablets: heading on top, then the points (one column, left) beside
        // the picture (right), so the banner fits the screen. Desktop: heading +
        // points on the left, the picture on the right.
        <div
            className={`group pdp-container grid items-center gap-x-3 gap-y-5 sm:gap-x-6 lg:grid-cols-2 lg:gap-x-14 lg:gap-y-6 ${sideBySide ? "grid-cols-[1fr_48%]" : "grid-cols-1"}`}
        >
            <div className={`max-lg:text-center lg:self-end ${sideBySide ? "col-span-2 lg:col-span-1" : ""}`}>
                {banner.eyebrow && (
                    <p className={`${eyebrowClass} ${accent.text || (dark ? "text-accent-wine-light" : "text-accent-wine")}`}>{banner.eyebrow}</p>
                )}
                <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-4xl">{banner.title}</h2>
                {banner.body && <p className={`mt-3 whitespace-pre-line font-body text-sm leading-relaxed sm:text-base ${theme.muted}`}>{banner.body}</p>}
            </div>
            {points.length > 0 && (
                <ul className="grid grid-cols-1 gap-2 text-left sm:gap-2.5 lg:col-start-1 lg:max-w-md lg:grid-cols-2 lg:self-start">
                    {points.map((item, index) => (
                        <li
                            key={index}
                            className={`flex items-start gap-2 rounded-xl px-2.5 py-2 sm:gap-2.5 sm:px-3 sm:py-2.5 ${chip} ${pointReveal}`}
                            style={tearStyle ? { transitionDelay: `${index * 90}ms` } : undefined}
                        >
                            <span aria-hidden="true" className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full sm:h-5 sm:w-5 ${dot}`}>
                                <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 sm:h-3 sm:w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </span>
                            <span className="min-w-0">
                                <span className="block font-body text-xs font-semibold leading-snug sm:text-[13px]">{item.title}</span>
                                {item.text && <span className={`mt-0.5 block font-body text-[10px] leading-snug sm:text-[11px] ${theme.muted}`}>{item.text}</span>}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            {hasStage && (
                <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
                    {/* With a tear strip: tear the packet open first, then pull out (e.g. condoms). */}
                    {banner.tearImage?.trim() ? (
                        <TearPullStage
                            packetImage={banner.image}
                            tearImage={banner.tearImage.trim()}
                            revealImage={banner.revealImage ?? ""}
                            alt={banner.imageAlt || ""}
                            hint={banner.imageBadge}
                            dark={dark}
                        />
                    ) : (
                        <PullRevealStage
                            frontImage={banner.image}
                            revealImage={banner.revealImage ?? ""}
                            alt={banner.imageAlt || ""}
                            hint={banner.imageBadge}
                            dark={dark}
                        />
                    )}
                </div>
            )}
        </div>
    );
}

/** Left-aligned section heading used by the benefit / ingredients layouts (centred on phones). */
function SectionHeading({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    return (
        <div className="max-w-2xl max-lg:mx-auto max-lg:text-center">
            {banner.eyebrow && <p className={`${eyebrowClass} ${accent.text}`}>{banner.eyebrow}</p>}
            <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-4xl">{banner.title}</h2>
            {banner.body && <p className={`mt-3 whitespace-pre-line font-body text-sm leading-relaxed sm:text-base ${theme.muted}`}>{banner.body}</p>}
        </div>
    );
}

/**
 * Benefit cards: heading, then up to 6 cards (icon tile, small label, title,
 * text). 3 per row on desktop, 2 on tablets, 1 on phones.
 */
function BenefitsBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    const dark = isDark(banner.theme);
    const items = (banner.items ?? []).filter((item) => item?.title?.trim() || item?.text?.trim());
    const card = dark ? "bg-white/[0.06] ring-1 ring-white/12" : "bg-white ring-1 ring-brand-navy/[0.06] shadow-[0_10px_28px_rgba(33,46,73,0.08)]";
    const tile = dark ? "bg-white text-brand-navy" : "bg-brand-navy text-white";
    return (
        <div className="pdp-container">
            <SectionHeading banner={banner} />
            {items.length > 0 && (
                <ul className="mt-7 grid grid-cols-1 gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                    {items.map((item, index) => (
                        // Phones: icon beside the text (compact); tablet up: icon on top.
                        <li key={index} className={`flex gap-3.5 rounded-2xl p-4 sm:block sm:p-6 ${card}`}>
                            <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${tile}`}>
                                {item.icon?.trim() ? (
                                    <StoryPointIcon name={item.icon.trim()} size={20} circleClassName="bg-current" />
                                ) : (
                                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                )}
                            </span>
                            <div className="min-w-0">
                                {item.label && <p className={`${eyebrowClass} tracking-[0.18em] sm:mt-4 ${accent.text || theme.muted}`}>{item.label}</p>}
                                {item.title && <h3 className={`font-heading text-base leading-snug sm:text-xl ${item.label ? "mt-1 sm:mt-1.5" : "sm:mt-4"}`}>{item.title}</h3>}
                                {item.text && <p className={`mt-1 font-body text-[13px] leading-relaxed sm:mt-2 sm:text-sm ${theme.muted}`}>{item.text}</p>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/**
 * Stats strip: up to 4 big numbers with a small caption each (e.g. "20 GM" /
 * "Net quantity"). The banner title isn't shown (screen readers only).
 * 2 per row on phones, 4 across from tablets.
 */
function StatsBanner({ banner }: { banner: StoryBanner }) {
    const dark = isDark(banner.theme);
    const items = (banner.items ?? []).filter((item) => item?.title?.trim());
    // Big Cinzel numbers in a silver gradient (navy gradient on light backgrounds).
    const gradient = dark
        ? "bg-[linear-gradient(180deg,#ffffff_0%,#dfe2e8_50%,#aab0bc_100%)]"
        : "bg-[linear-gradient(180deg,#2a4275_0%,#13213f_55%,#0b1530_100%)]";
    const divider = dark ? "border-white/15" : "border-brand-navy/15";
    return (
        <div className="pdp-container">
            <h2 className="sr-only">{banner.title}</h2>
            <dl
                className={`mx-auto grid max-w-6xl grid-cols-2 rounded-2xl ring-1 ${dark ? "ring-white/[0.06]" : "ring-brand-navy/[0.06]"} ${items.length >= 4 ? "sm:grid-cols-4" : items.length === 3 ? "sm:grid-cols-3" : ""}`}
            >
                {items.map((item, index) => {
                    // "20 GM" = big "20" + smaller unit "GM"; "~100" / "10–15" stay whole.
                    const match = item.title.trim().match(/^(.*\d\S*)\s+([A-Za-z]+\.?)$/);
                    const value = match ? match[1] : item.title.trim();
                    const unit = match ? match[2] : "";
                    return (
                        <div
                            key={index}
                            className={`flex flex-col-reverse px-5 py-6 sm:px-6 sm:py-8 ${index > 0 ? `sm:border-l ${divider}` : ""} ${index % 2 === 1 ? `max-sm:border-l ${divider}` : ""} ${index >= 2 ? `max-sm:border-t ${divider}` : ""}`}
                        >
                            <dt className={`mt-3 font-body text-[11px] font-semibold uppercase tracking-[0.2em] sm:text-sm ${dark ? "text-white" : "text-brand-navy"}`}>{item.text}</dt>
                            <dd className={`bg-clip-text pb-[0.08em] font-heading text-4xl font-semibold leading-none text-transparent sm:text-5xl lg:text-6xl ${gradient}`}>
                                {value}
                                {unit && <span className="ml-[0.18em] text-[0.48em] tracking-[0.02em]">{unit}</span>}
                            </dd>
                        </div>
                    );
                })}
            </dl>
        </div>
    );
}

/**
 * Ingredients: heading; a list of ingredients (name, short line, amount) on
 * the left; a dark "Formulated without" card with chips on the right.
 * Fields: items = ingredients (title = name, text = line, label = amount);
 * imageBadge = card label, subtitle = card title, tags = chips.
 */
function IngredientsBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const dark = isDark(banner.theme);
    const items = (banner.items ?? []).filter((item) => item?.title?.trim());
    const chips = (banner.tags ?? []).map((tag) => tag?.trim()).filter(Boolean);
    const hasCard = Boolean(banner.imageBadge?.trim() || banner.subtitle?.trim() || chips.length);
    const list = dark ? "bg-white/[0.06] ring-1 ring-white/12" : "bg-white ring-1 ring-brand-navy/[0.08] shadow-[0_10px_28px_rgba(33,46,73,0.06)]";
    return (
        <div className="pdp-container">
            <SectionHeading banner={banner} />
            <div className={`mt-8 grid gap-4 sm:mt-10 ${hasCard && items.length ? "lg:grid-cols-[1.15fr_0.85fr]" : ""}`}>
                {items.length > 0 && (
                    <ul className={`divide-y overflow-hidden rounded-2xl ${dark ? "divide-white/10" : "divide-brand-navy/[0.08]"} ${list}`}>
                        {items.map((item, index) => (
                            <li key={index} className="flex items-start justify-between gap-4 px-4 py-3.5 sm:px-5 sm:py-4">
                                <span className="min-w-0">
                                    <span className="block font-body text-sm font-semibold">{item.title}</span>
                                    {item.text && <span className={`mt-0.5 block font-body text-xs ${theme.muted}`}>{item.text}</span>}
                                </span>
                                {item.label && <span className="shrink-0 font-body text-sm font-semibold tabular-nums">{item.label}</span>}
                            </li>
                        ))}
                    </ul>
                )}
                {hasCard && (
                    <div className="rounded-2xl bg-brand-navy p-5 text-white sm:p-6">
                        {banner.imageBadge && <p className={`${eyebrowClass} text-olympus`}>{banner.imageBadge}</p>}
                        {banner.subtitle && <h3 className="mt-2 font-heading text-xl leading-snug sm:text-2xl">{banner.subtitle}</h3>}
                        {chips.length > 0 && (
                            <ul className="mt-4 flex flex-wrap gap-2">
                                {chips.map((chip, index) => (
                                    <li key={index} className="rounded-full px-3 py-1.5 font-body text-xs font-semibold ring-1 ring-white/25">{chip}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * Statement: label, a very large gradient title (a line break typed in admin
 * starts a new line, e.g. "Stay in" / "control."), text, and the photo in a
 * contained rounded card on the right, so the banner stays about one
 * screen tall. Silver gradient on navy, navy gradient on light backgrounds.
 * Stacked and centred on phones.
 */
function SpotlightBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    const dark = isDark(banner.theme);
    // Last line of the title (e.g. "Control.") gets a soft silver gradient,
    // the lines before it (e.g. "Stay in") stay solid. Same font and size.
    const gradient = dark
        ? "bg-[linear-gradient(180deg,#eef0f4_0%,#c3c8d0_55%,#9aa1ae_100%)]"
        : "bg-[linear-gradient(180deg,#2a4275_0%,#13213f_55%,#0b1530_100%)]";
    const titleLines = banner.title.split("\n").map((line) => line.trim()).filter(Boolean);
    const lastLine = titleLines.pop() ?? "";
    return (
        <div className="pdp-container grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="max-lg:text-center">
                {banner.eyebrow && <p className={`${eyebrowClass} ${accent.text}`}>{banner.eyebrow}</p>}
                <h2 className="mt-3 font-heading text-[2.6rem] font-semibold leading-[1.02] tracking-[0.01em] sm:text-6xl lg:text-7xl">
                    {titleLines.map((line, index) => (
                        <span key={index} className={`block ${dark ? "text-white" : "text-brand-navy"}`}>{line}</span>
                    ))}
                    <span className={`block bg-clip-text pb-[0.06em] text-transparent ${gradient}`}>{lastLine}</span>
                </h2>
                {banner.body && (
                    <p className={`mt-5 max-w-xl whitespace-pre-line font-body text-sm leading-relaxed max-lg:mx-auto sm:text-base ${theme.muted}`}>
                        {banner.body}
                    </p>
                )}
            </div>
            {banner.image && (
                // Contained card with a capped height, so the photo never fills the screen.
                <div
                    className={`relative mx-auto aspect-[4/5] w-full max-w-[300px] overflow-hidden rounded-3xl sm:max-w-[380px] lg:max-w-[420px] ${dark
                        ? "shadow-[0_24px_60px_rgba(0,0,0,0.35)] ring-1 ring-white/10"
                        : "shadow-[0_18px_40px_rgba(33,46,73,0.18)]"
                        }`}
                >
                    <Image
                        unoptimized={!canOptimizeImage(banner.image)}
                        src={banner.image}
                        alt={banner.imageAlt || ""}
                        fill
                        sizes="(max-width: 640px) 300px, (max-width: 1024px) 380px, 420px"
                        className="object-cover"
                    />
                </div>
            )}
        </div>
    );
}

/**
 * Tap to spray: heading, then the bottle (left) and up to 4 numbered points
 * (right; below on phones). Each spray presses the nozzle, sends a mist to
 * the next point and highlights it.
 */
function SprayBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const points = (banner.items ?? [])
        .filter((item) => item?.title?.trim())
        .map((item) => ({ title: item.title.trim(), text: item.text?.trim() }));
    return (
        <div className="pdp-container">
            <SectionHeading banner={banner} />
            <div className="mt-6 sm:mt-8">
                <SprayStage
                    image={banner.image}
                    pressedImage={banner.revealImage ?? ""}
                    alt={banner.imageAlt || ""}
                    hint={banner.imageBadge}
                    points={points}
                    dark={isDark(banner.theme)}
                    mutedClass={theme.muted}
                />
            </div>
        </div>
    );
}

/**
 * Tear, squeeze, discover (lube sachet): heading, then the sachet card (left)
 * and up to 4 highlight cards (right). The first tap tears the sachet open;
 * each squeeze after that drops gel into a pool and reveals the next card.
 */
function SqueezeBanner({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = ACCENTS[banner.accent as keyof typeof ACCENTS] ? accentOf(banner) : null;
    const points = (banner.items ?? [])
        .filter((item) => item?.title?.trim())
        .map((item) => ({ label: item.label?.trim(), title: item.title.trim(), text: item.text?.trim() }));
    // Heading sits above the points (right column); centred on phones.
    const heading = (
        <div className="max-sm:text-center">
            {banner.eyebrow && <p className={`${eyebrowClass} ${accent?.text ?? ""}`}>{banner.eyebrow}</p>}
            <h2 className="mt-2 font-heading text-2xl leading-tight sm:mt-3 sm:text-3xl lg:text-4xl">{banner.title}</h2>
            {banner.body && <p className={`mt-2 whitespace-pre-line font-body text-xs leading-relaxed sm:text-sm ${theme.muted}`}>{banner.body}</p>}
        </div>
    );
    return (
        <div className="pdp-container">
            <SqueezeStage
                image={banner.image}
                tornImage={banner.revealImage ?? ""}
                stripImage={banner.tearImage ?? ""}
                alt={banner.imageAlt || ""}
                hint={banner.imageBadge}
                points={points}
                dark={isDark(banner.theme)}
                mutedClass={theme.muted}
                accentBg={accent?.bg}
                heading={heading}
            />
        </div>
    );
}

/**
 * Phones only, for carousel slides: one compact card for every layout, so
 * all slides are the same size and fit the screen. Photo on the left (fixed
 * shape, cropped to fill), label + title + short text on the right (long
 * text is cut off with "…"). Tablets/desktop use the banner's own layout.
 */
function CompactSlide({ banner }: { banner: StoryBanner }) {
    const theme = themeOf(banner);
    const accent = accentOf(banner);
    const dark = isDark(banner.theme);
    // Steps / cards / benefit banners: show their items (up to 4) as a small row
    // under the text, e.g. all 3 how-to-use steps with their photo or icon.
    const steps = ["steps", "cards", "benefits"].includes(banner.layout)
        ? (banner.items ?? []).filter((item) => item?.title?.trim() || item?.image || item?.icon?.trim()).slice(0, 4)
        : [];
    // Banner photo; with a steps row, the steps' own photos are used there instead.
    const photo =
        banner.mobileImage?.trim() ||
        banner.image?.trim() ||
        banner.slides?.find((slide) => slide.image)?.image ||
        (steps.length ? "" : banner.items?.find((item) => item.image)?.image) ||
        "";
    return (
        <div className="pdp-container">
        <div className="flex items-center gap-4">
            {photo && (
                <div
                    className={`relative aspect-[4/5] w-[40%] shrink-0 overflow-hidden rounded-2xl ${isDark(banner.theme) ? "ring-1 ring-white/10" : "bg-pale-gray shadow-[0_10px_24px_rgba(33,46,73,0.14)]"}`}
                >
                    <Image
                        unoptimized={!canOptimizeImage(photo)}
                        src={photo}
                        alt={banner.imageAlt || ""}
                        fill
                        sizes="40vw"
                        className="object-cover"
                    />
                </div>
            )}
            <div className="min-w-0 flex-1">
                {banner.eyebrow && <p className={`${eyebrowClass} line-clamp-1 ${accent.text}`}>{banner.eyebrow}</p>}
                {/* Title: line breaks typed in admin become spaces here. */}
                <h2 className="mt-1.5 line-clamp-3 font-heading text-lg leading-tight">{banner.title.replace(/\s*\n\s*/g, " ")}</h2>
                {banner.body && <p className={`mt-2 line-clamp-4 font-body text-xs leading-relaxed ${theme.muted}`}>{banner.body}</p>}
            </div>
        </div>
        {steps.length > 0 && (
            <ol className="mt-5 grid gap-2.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
                {steps.map((item, index) => (
                    <li key={index} className="flex min-w-0 flex-col items-center text-center">
                        <span
                            className={`relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full ${item.image
                                ? dark ? "shadow-[0_6px_16px_rgba(0,0,0,0.4)]" : "shadow-[0_6px_16px_rgba(33,46,73,0.18)]"
                                : dark ? "bg-white text-brand-navy" : "bg-brand-navy text-white"
                                }`}
                        >
                            {item.image ? (
                                <Image unoptimized={!canOptimizeImage(item.image)} src={item.image} alt="" fill sizes="56px" className="scale-[1.26] object-cover" />
                            ) : item.icon?.trim() ? (
                                <StoryPointIcon name={item.icon.trim()} size={20} circleClassName="bg-current" />
                            ) : (
                                <span className="font-heading text-sm font-semibold">{index + 1}</span>
                            )}
                        </span>
                        {item.title && <span className="mt-2 line-clamp-2 font-body text-[11px] font-semibold leading-snug">{item.title}</span>}
                    </li>
                ))}
            </ol>
        )}
        </div>
    );
}

const LAYOUT = {
    feature: FeatureBanner,
    steps: StepsBanner,
    split: SplitBanner,
    hero: HeroBanner,
    intro: IntroBanner,
    features: FeaturesBanner,
    showcase: ShowcaseBanner,
    cards: CardsBanner,
    reveal: RevealBanner,
    benefits: BenefitsBanner,
    stats: StatsBanner,
    ingredients: IngredientsBanner,
    spotlight: SpotlightBanner,
    spray: SprayBanner,
    squeeze: SqueezeBanner,
} as const;

/** Product-page story banners, stacked, with an optional heading above them. */
export default function ProductStoryBanners({ header, banners = [], pageTheme = "", pageAccent = "" }: ProductStoryBannersProps) {
    // A banner's own background / accent wins; "product" = use the page theme.
    // Banners turned off in admin (isVisible: false) are skipped.
    const list = (banners ?? [])
        .filter((banner) => banner?.title?.trim() && banner.isVisible !== false)
        .map((banner) => ({
            ...banner,
            theme: banner.theme === "product" ? pageThemeKey(pageTheme) || "light" : banner.theme,
            accent: banner.accent === "product" ? pageAccentKey(pageAccent) : banner.accent,
        }));
    if (!list.length) return null;

    // Plain-text points (older saves) = the default circle.
    const headerPoints = (header?.points ?? [])
        .map((point) => (typeof point === "string" ? { text: point, icon: "", description: "" } : point))
        .map((point) => ({
            text: point?.text?.trim() ?? "",
            icon: point?.icon?.trim() ?? "",
            description: point?.description?.trim() ?? "",
        }))
        .filter((point) => point.text);
    const hasHeader = Boolean(header && (header.eyebrow || header.title || header.subtitle || headerPoints.length));

    // "Show in carousel" banners slide together in one carousel, placed where
    // the first of them is in the list. A single one is just a normal banner.
    const carouselIndexes = list.flatMap((banner, index) => (banner.inCarousel ? [index] : []));
    const useCarousel = carouselIndexes.length >= 2;
    const inCarousel = (index: number) => useCarousel && carouselIndexes.includes(index);

    // The heading sits inside the first banner, in its colours. If that banner
    // is a carousel slide, it gets its own band above the carousel instead
    // (so it doesn't slide away with slide 1).
    const headerInOwnBand = hasHeader && inCarousel(0);

    const renderHeader = (banner: StoryBanner, theme: ReturnType<typeof themeOf>) =>
        header && (
                            <div className="pdp-container mb-10 text-center sm:mb-12">
                                {/* Label in the banner's accent colour; maroon when none is set (design). */}
                                {header.eyebrow && (
                                    <p className={`${eyebrowClass} ${accentOf(banner).text || (isDark(banner.theme) ? "text-accent-wine-light" : "text-accent-wine")}`}>
                                        {header.eyebrow}
                                    </p>
                                )}
                                {header.title && <h2 className="mt-3 font-heading text-2xl leading-tight sm:text-4xl">{header.title}</h2>}
                                {header.subtitle && <p className={`mt-2 whitespace-pre-line font-body text-xs sm:text-sm ${theme.muted}`}>{header.subtitle}</p>}
                                {/* Old design (points side by side with a small icon):
                                    <ul className="... sm:flex-row sm:flex-wrap ...">{icon} {point.text}</ul> */}
                                {/* Feature cards: round icon badge, title, short description.
                                    2 per row on phones; 3 or 4 across from tablets/desktop. */}
                                {headerPoints.length > 0 && (() => {
                                    const accent = accentOf(banner);
                                    const dark = isDark(banner.theme);
                                    const hasAccent = Boolean(ACCENTS[banner.accent as keyof typeof ACCENTS]);
                                    // Badge: accent colour if one is set, else brand navy (white on navy pages).
                                    const badge = hasAccent
                                        ? `${accent.bg} ${dark ? "text-brand-navy" : "text-white"}`
                                        : dark ? "bg-white text-brand-navy" : "bg-brand-navy text-white";
                                    // Card: white with a soft shadow on light pages (a light tint on
                                    // coloured ones), glassy on navy. (Old: grey card + navy top edge.)
                                    const card = dark
                                        ? "bg-white/[0.06] ring-1 ring-white/12 shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
                                        : `${banner.theme === "light" ? "bg-white" : "bg-white/80"} ring-1 ring-brand-navy/[0.06] shadow-[0_10px_28px_rgba(33,46,73,0.10)]`;
                                    const count = headerPoints.length;
                                    const columns = count === 3 || count >= 5 ? "sm:grid-cols-3" : count === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "";
                                    return (
                                        // Phones: wider gaps and padding so the cards breathe.
                                        <ul className={`mx-auto mt-7 grid max-w-5xl grid-cols-2 gap-4 text-left sm:mt-8 sm:gap-5 ${columns}`}>
                                            {headerPoints.map((point, pointIndex) => (
                                                <li key={pointIndex} className={`flex flex-col rounded-2xl p-4 sm:p-5 ${card}`}>
                                                    {/* Icon badge (the 01-04 numbers beside it were removed) */}
                                                    <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-10 sm:w-10 ${badge}`}>
                                                        {point.icon ? (
                                                            <StoryPointIcon name={point.icon} size={16} circleClassName="bg-current" />
                                                        ) : (
                                                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                                        )}
                                                    </span>
                                                    {/* Same title space in every card (3 lines on phones, 2 from
                                                        tablets up; shorter titles centred in it), so titles and
                                                        descriptions line up across the cards. */}
                                                    <h3 className="mt-3.5 flex min-h-[4.125em] items-center font-body text-[13px] font-bold leading-snug sm:mt-4 sm:min-h-[2.75em] sm:text-sm">{point.text}</h3>
                                                    {point.description && (
                                                        <p className={`mt-1.5 font-body text-xs leading-relaxed sm:text-sm ${theme.muted}`}>{point.description}</p>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    );
                                })()}
                            </div>
        );

    const renderSection = (banner: StoryBanner, index: number, slide = false) => {
        const Layout = LAYOUT[banner.layout as keyof typeof LAYOUT] ?? FeatureBanner;
        const theme = themeOf(banner);
        return (
            <section
                key={index}
                aria-label={banner.title}
                // Carousel slides on phones: less padding, and room at the bottom for the dots.
                className={`w-full overflow-hidden ${slide ? "pt-7 pb-14" : "py-10"} ${theme.section} sm:py-16`}
            >
                {index === 0 && hasHeader && !headerInOwnBand && renderHeader(banner, theme)}
                {slide ? (
                    <>
                        {/* Phones: the same compact card for every slide */}
                        <div className="sm:hidden">
                            <CompactSlide banner={banner} />
                        </div>
                        <div className="max-sm:hidden">
                            <Layout banner={banner} />
                        </div>
                    </>
                ) : (
                    <Layout banner={banner} />
                )}
            </section>
        );
    };

    const firstTheme = themeOf(list[0]);

    return (
        // Custom page colours (colour codes) as CSS variables for the "custom" entries above.
        <div className="w-full" style={pageThemeVars(pageTheme, pageAccent)}>
            {headerInOwnBand && (
                // Own band: keeps the heading's bottom space so the cards (and their
                // shadow) don't touch the carousel below. (Old: -mb-10 pulled it flush.)
                <div className={`w-full overflow-hidden pt-10 sm:pt-16 ${firstTheme.section}`}>
                    {renderHeader(list[0], firstTheme)}
                </div>
            )}
            {list.map((banner, index) => {
                if (!inCarousel(index)) return renderSection(banner, index);
                // Carousel goes where its first banner is; its other banners are slides in it.
                if (index !== carouselIndexes[0]) return null;
                return (
                    <StoryBannerCarousel
                        key={`carousel-${index}`}
                        label={header?.title?.trim() || "Highlights"}
                        slides={carouselIndexes.map((slideIndex) => renderSection(list[slideIndex], slideIndex, true))}
                    />
                );
            })}
        </div>
    );
}
