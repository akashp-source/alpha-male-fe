import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";

import FooterSection from "@/Components/FooterSection";
import { FacebookIcon, InstagramIcon, LinkedinIcon, YoutubeIcon } from "@/Components/SocialIcons";
import { CALL_LINK, CALL_NUMBER_DISPLAY, WHATSAPP_LINK } from "@/lib/contact";

const SUPPORT_EMAIL = "info@alphamale.co.in";

const SOCIAL_LINKS = [
    // `brand`: each network's own colour behind a white icon.
    { label: "Instagram", href: "https://www.instagram.com/alphamalewellness/", Icon: InstagramIcon, brand: "bg-[radial-gradient(circle_at_30%_107%,#fdf497_0%,#fdf497_5%,#fd5949_45%,#d6249f_60%,#285AEB_90%)]" },
    { label: "YouTube", href: "https://www.youtube.com/@AlphaMale-wellness", Icon: YoutubeIcon, brand: "bg-[#FF0000]" },
    { label: "Facebook", href: "https://www.facebook.com/share/1HmaqhMMam/?mibextid=wwXIfr", Icon: FacebookIcon, brand: "bg-[#1877F2]" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/alpha-male./", Icon: LinkedinIcon, brand: "bg-[#0A66C2]" },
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

// Payment marks: local SVGs, all shown on identical white chips so the brand colours read on the navy footer.
const PAYMENT_METHODS: { label: string; src: string }[] = [
    { label: "UPI", src: "/images/payments/upi.svg" },
    { label: "Visa", src: "/images/payments/visa.svg" },
    { label: "Mastercard", src: "/images/payments/mastercard.svg" },
    { label: "American Express", src: "/images/payments/amex.svg" },
    { label: "Net banking", src: "/images/payments/netbanking.svg" },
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
                                {SOCIAL_LINKS.map(({ label, href, Icon, brand }) => (
                                    <li key={label}>
                                        <a
                                            href={href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`Alpha Male on ${label}`}
                                            className={`grid size-10 place-items-center rounded-full text-white shadow-[0_4px_12px_-4px_rgba(0,0,0,0.5)] transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${brand}`}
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
                            <ul className="flex flex-wrap gap-1.5">
                                {PAYMENT_METHODS.map(({ label, src }) => (
                                    <li
                                        key={label}
                                        className="flex h-7 w-11 items-center justify-center rounded bg-white px-0.5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.35)]"
                                    >
                                        <Image
                                            src={src}
                                            alt={label}
                                            title={label}
                                            width={110}
                                            height={64}
                                            unoptimized
                                            className="h-full w-full object-contain"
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
