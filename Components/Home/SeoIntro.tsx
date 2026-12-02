import Link from "next/link";

/**
 * Short, crawlable text about the range for search engines and shoppers:
 * names the things people search for (condoms, lube, delay spray, oral strips,
 * men's / sexual wellness) and links to each category page.
 * Category slugs must match admin → Categories ("delay-spary" is the stored slug, sic).
 */
const LINKS = [
    { label: "Condoms", href: "/shop?category=condoms" },
    { label: "Lubricants", href: "/shop?category=lube" },
    { label: "Delay spray", href: "/shop?category=delay-spary" },
    { label: "Oral strips", href: "/shop?category=oral-strips" },
    { label: "All products", href: "/shop" },
];

export default function SeoIntro() {
    return (
        <section aria-labelledby="seo-intro-heading" className="w-full bg-white py-12 sm:py-16">
            <div className="pdp-container">
                <div className="max-w-3xl">
                <p className="font-body text-[10px] font-semibold uppercase tracking-[0.3em] text-brand-navy-muted sm:text-xs">
                    Men&apos;s wellness
                </p>
                <h2 id="seo-intro-heading" className="mt-2 font-heading text-2xl leading-tight text-brand-navy sm:text-3xl">
                    Condoms &amp; Sexual Wellness for Men, Delivered Discreetly
                </h2>
                <div className="mt-5 space-y-4 font-body text-sm leading-relaxed text-brand-navy-muted sm:text-base">
                    <p>
                        Alpha Male is a men&apos;s wellness brand from India. Shop condoms, personal lubricants, delay
                        spray and oral strips online, made for confidence, comfort and better sexual health.
                    </p>
                    <p>
                        Every order ships in plain packaging with no product name on the box and discreet billing, so
                        buying sexual wellness products online stays private, from checkout to your door, anywhere in India.
                    </p>
                </div>
                <nav aria-label="Shop by category" className="mt-6 flex flex-wrap gap-2">
                    {LINKS.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="rounded-full border border-olympus px-4 py-2 font-body text-xs font-semibold text-brand-navy transition hover:border-brand-navy hover:bg-brand-navy hover:text-white sm:text-sm"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
                </div>
            </div>
        </section>
    );
}
