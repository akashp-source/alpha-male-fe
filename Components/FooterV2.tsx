import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";

import FooterSection from "@/Components/FooterSection";
import { FacebookIcon, InstagramIcon, LinkedinIcon, YoutubeIcon } from "@/Components/SocialIcons";
import { CALL_LINK, CALL_NUMBER_DISPLAY, WHATSAPP_LINK } from "@/lib/contact";

const SUPPORT_EMAIL = "info@alphamale.co.in";

const SOCIAL_LINKS = [
    { label: "Instagram", href: "https://www.instagram.com/alphamalewellness/", Icon: InstagramIcon },
    { label: "YouTube", href: "https://www.youtube.com/@AlphaMale-wellness", Icon: YoutubeIcon },
    { label: "Facebook", href: "https://www.facebook.com/share/1HmaqhMMam/?mibextid=wwXIfr", Icon: FacebookIcon },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/alpha-male./", Icon: LinkedinIcon },
];

const SHOP_LINKS = [
    { label: "Alpha Bold (S - 25 mg)", href: "/products/alpha-male-bold-s-25mg" },
    { label: "Alpha Boss (S - 50 mg)", href: "/products/alpha-male-boss-s-50mg" },
    { label: "All products", href: "/shop" },
    { label: "Blog", href: "/blog" },
];

const POLICY_LINKS = [
    { label: "Privacy", href: "/policies/privacy" },
    { label: "Shipping", href: "/policies/shipping" },
    { label: "Returns & refunds", href: "/policies/returns" },
    { label: "Cancellation", href: "/policies/cancellation" },
    { label: "Terms", href: "/policies/terms" },
    { label: "IT policy", href: "/policies/it-policy" },
];

const PAYMENT_IMAGE_BASE = "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b";
// `card`: a card-brand logo (local SVG) on a white chip so its colours read on the navy footer.
const PAYMENT_METHODS: { label: string; src: string; lightBackdrop?: boolean; card?: boolean }[] = [
    { label: "UPI", src: `${PAYMENT_IMAGE_BASE}/2c3590bd-e052-40fd-9483-b9e55aca040a.webp` },
    { label: "Mastercard", src: "/images/payments/mastercard.svg", card: true },
    { label: "American Express", src: "/images/payments/amex.svg", card: true },
    { label: "Net banking", src: `${PAYMENT_IMAGE_BASE}/ee243c1e-e800-4dbd-9ed5-c2b2bd6e597f.webp`, lightBackdrop: true },
    { label: "Cash on delivery", src: `${PAYMENT_IMAGE_BASE}/8115f8de-ad22-49fd-9e35-8b54706f45bc.webp`, lightBackdrop: true },
];

const linkClass = "inline-block font-body text-sm leading-snug text-olympus transition hover:text-white hover:underline";

export default function FooterV2() {
    const year = new Date().getFullYear();

    return (
        <footer className="relative isolate w-full overflow-hidden bg-brand-navy text-olympus">
            <Image
                src="/images/footer-navy-satin.webp"
                alt=""
                fill
                sizes="100vw"
                className="-z-10 object-cover brightness-65"
            />

            <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
                <div className="flex flex-col gap-5 border-b border-white/15 py-8 sm:gap-6 sm:py-10 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <h2 className="text-3xl uppercase leading-none tracking-[0.09em] text-white sm:text-4xl lg:text-5xl">
                            Alpha Male
                        </h2>
                        <p className="mt-2 font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-olympus sm:text-xs sm:tracking-[0.3em]">
                            Drive • Stamina • Energy
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:gap-3">
                        <a
                            href={CALL_LINK}
                            className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-accent-gold px-4 font-body text-xs font-semibold text-brand-navy transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-5"
                        >
                            <Phone size={15} aria-hidden="true" />
                            Call {CALL_NUMBER_DISPLAY}
                        </a>
                        <a
                            href={WHATSAPP_LINK}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-white/30 bg-white/10 px-4 font-body text-xs font-semibold text-white transition hover:bg-white hover:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-5"
                        >
                            <MessageCircle size={15} aria-hidden="true" />
                            WhatsApp us
                        </a>
                    </div>
                </div>

                <div className="grid gap-x-8 py-5 sm:grid-cols-2 sm:gap-y-8 sm:py-9 lg:grid-cols-[1.25fr_1fr_1fr_1.1fr]">
                    <div className="flex items-center gap-4 pb-5 sm:block sm:pb-0">
                        <Link href="/" aria-label="Alpha Male home" className="inline-block shrink-0">
                            <Image
                                src="https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/7dea7f70-17ce-4059-ae58-1e7da21d2220.webp"
                                alt="Alpha Male"
                                width={150}
                                height={150}
                                className="size-16 object-contain sm:size-20"
                            />
                        </Link>
                        <div>
                            <p className="max-w-56 font-body text-xs leading-relaxed text-olympus sm:mt-2 sm:text-sm">
                                India&apos;s premium, science-backed men&apos;s wellness brand.
                            </p>
                            <ul aria-label="Follow Alpha Male" className="mt-3 flex flex-wrap gap-2">
                                {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                                    <li key={label}>
                                        <a
                                            href={href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`Alpha Male on ${label}`}
                                            className="grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white transition hover:bg-white hover:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                                        >
                                            <Icon size={18} aria-hidden="true" />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <FooterSection title="Shop" as="nav" className="border-t sm:border-t-0">
                        <ul className="space-y-1.5">
                            {SHOP_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link href={link.href} className={linkClass}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </FooterSection>

                    <FooterSection title="Policies" as="nav">
                        <ul className="space-y-1.5">
                            {POLICY_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link href={link.href} className={linkClass}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </FooterSection>

                    <div className="min-w-0">
                        <FooterSection title="Grievance officer">
                            <a href={`mailto:${SUPPORT_EMAIL}`} className="wrap-break-word font-body text-sm font-semibold text-white hover:underline">
                                {SUPPORT_EMAIL}
                            </a>
                            <p className="mt-1">
                                <Link href="/policies/it-policy" className={linkClass}>Full details</Link>
                            </p>
                        </FooterSection>

                        <FooterSection title="We accept" className="sm:mt-5">
                            <ul className="grid max-w-44 grid-cols-2 gap-2">
                                {PAYMENT_METHODS.map(({ label, src, lightBackdrop, card }) => (
                                    <li
                                        key={label}
                                        className={`flex h-10 min-w-0 items-center justify-center ${card ? "rounded-md bg-white" : "px-2 py-1"}`}
                                    >
                                        <Image
                                            src={src}
                                            alt={label}
                                            title={label}
                                            width={card ? 110 : 64}
                                            height={card ? 64 : 32}
                                            unoptimized={card}
                                            // Invert the opaque light backgrounds to black so screen blending makes them transparent.
                                            className={`h-full w-full object-contain ${lightBackdrop ? "mix-blend-screen brightness-110 grayscale invert" : ""}`}
                                        />
                                    </li>
                                ))}
                            </ul>
                        </FooterSection>
                    </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-white/15 py-4 font-body text-xs leading-relaxed text-olympus sm:flex-row sm:items-center sm:justify-between">
                    <p>© {year} Alpha Male. All rights reserved.</p>
                    <p><span className="font-semibold text-accent-gold">For adults 18+ only.</span>{" "}Delivered in a plain, sealed parcel.</p>
                </div>
            </div>
        </footer>
    );
}
