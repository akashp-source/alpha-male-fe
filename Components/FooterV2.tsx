import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";

import FooterSection from "@/Components/FooterSection";
import { CALL_LINK, CALL_NUMBER_DISPLAY, WHATSAPP_LINK } from "@/lib/contact";

const SUPPORT_EMAIL = "info@alphamale.co.in";
// Same support number as the Help page and IT policy.
const SUPPORT_PHONE = "+91 90009 37222";
const SUPPORT_PHONE_LINK = "+919000937222";
const SUPPORT_HOURS = "10 am - 6 pm, Mon - Sat";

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

// const PAYMENT_METHODS = ["UPI", "Cards", "Net banking", "COD"];
// Old lucide icons: UPI Smartphone · Cards CreditCard · Net banking Landmark · COD Banknote.
const PAYMENT_ICON_BASE = "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b";
const PAYMENT_METHODS = [
    { label: "UPI", icon: `${PAYMENT_ICON_BASE}/2c3590bd-e052-40fd-9483-b9e55aca040a.webp` },
    { label: "Cards", icon: `${PAYMENT_ICON_BASE}/83c44d49-a842-41ad-9391-c48bb20e3435.jpg` },
    { label: "Net banking", icon: `${PAYMENT_ICON_BASE}/ee243c1e-e800-4dbd-9ed5-c2b2bd6e597f.webp` },
    { label: "COD", icon: `${PAYMENT_ICON_BASE}/8115f8de-ad22-49fd-9e35-8b54706f45bc.webp` },
];

// Column headings now live in FooterSection (dropdowns on phones).
const linkClass = "font-body text-sm text-olympus transition hover:text-white";

/** Site footer: contact band on top, link columns and legal line below. */
export default function FooterV2() {
    const year = new Date().getFullYear();

    return (
        <footer className="w-full text-olympus">

            {/* Contact band */}
            {/* <div className="border-b border-white/10 bg-brand-navy">
                <div className="pdp-container flex flex-col gap-6 py-12 sm:py-14 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="font-heading text-3xl leading-tight text-white sm:text-4xl">
                            Questions are normal.
                        </h2>
                        <p className="mt-3 font-body text-sm text-olympus sm:text-base">
                            Talk to our team privately · {SUPPORT_HOURS}
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-nowrap">
                        <a
                            href={WHATSAPP_LINK}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-body text-xs font-semibold uppercase tracking-[0.16em] text-brand-navy transition hover:bg-olympus"
                        >
                            <MessageCircle size={16} aria-hidden="true" />
                            WhatsApp us
                        </a>
                       
                        <a
                            href={`tel:${SUPPORT_PHONE_LINK}`}
                            aria-label={`Call us on ${SUPPORT_PHONE}`}
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/40 px-6 font-body text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-white hover:text-brand-navy"
                        >
                            <Phone size={16} aria-hidden="true" />
                            <span className="lg:hidden">Call us</span>
                            <span className="hidden tracking-[0.08em] lg:inline">{SUPPORT_PHONE}</span>
                        </a>
                        <a
                            href={`mailto:${SUPPORT_EMAIL}`}
                            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/40 px-6 font-body text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-white hover:text-brand-navy"
                        >
                            {SUPPORT_EMAIL}
                        </a>
                    </div>
                </div>
            </div> */}

            {/* Link columns (sits on the dark page background).
                Phones: brand + call buttons, then Shop / Policies / Grievance officer /
                We accept as tap-to-open dropdowns, so the footer stays short. */}
            <div className="pdp-container py-8 sm:py-12">
                <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4">
                    <div className="pb-6 sm:pb-0">
                        {/* <p className="font-heading text-lg font-semibold uppercase tracking-[0.18em] text-white">
                            Alpha Male
                        </p> */}
                        <div className="flex items-center gap-4 sm:block">
                            <Link href="/home" aria-label="Alpha Male home" className="inline-block shrink-0">
                                <Image
                                    src="/images/logo-cropped.png"
                                    alt="Alpha Male"
                                    width={120}
                                    height={120}
                                    sizes="120px"
                                    className="h-16 w-16 object-contain sm:h-28 sm:w-28"
                                />
                            </Link>
                            <p className="max-w-[260px] font-body text-xs leading-relaxed text-olympus sm:mt-4 sm:text-sm">
                                India&apos;s premium, science-backed men&apos;s wellness brand.
                            </p>
                        </div>

                        {/* Call (opens the phone app) + WhatsApp */}
                        <div className="mt-5 flex flex-wrap gap-2">
                            <a
                                href={CALL_LINK}
                                aria-label={`Call us on ${CALL_NUMBER_DISPLAY}`}
                                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-4 font-body text-xs font-semibold text-brand-navy transition hover:bg-olympus"
                            >
                                <Phone size={14} aria-hidden="true" />
                                Call {CALL_NUMBER_DISPLAY}
                            </a>
                            <a
                                href={WHATSAPP_LINK}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/30 px-4 font-body text-xs font-semibold text-white transition hover:bg-white hover:text-brand-navy"
                            >
                                <MessageCircle size={14} aria-hidden="true" />
                                WhatsApp
                            </a>
                        </div>
                    </div>

                    <FooterSection title="Shop" as="nav" className="border-t sm:border-t-0">
                        <ul className="space-y-2.5">
                            {SHOP_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link href={link.href} className={linkClass}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </FooterSection>

                    <FooterSection title="Policies" as="nav">
                        <ul className="space-y-2.5">
                            {POLICY_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link href={link.href} className={linkClass}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </FooterSection>

                    <div>
                        <FooterSection title="Grievance officer">
                            <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClass}>
                                {SUPPORT_EMAIL}
                            </a>
                            <p className="mt-1">
                                <Link href="/policies/it-policy" className="font-body text-xs text-palladium underline underline-offset-4 transition hover:text-white">
                                    Full details
                                </Link>
                            </p>
                        </FooterSection>

                        <FooterSection title="We accept" className="sm:mt-7">
                        <ul className="flex flex-wrap gap-2">
                            {PAYMENT_METHODS.map(({ label, icon }) => (
                                <li
                                    key={label}
                                    className="flex items-center gap-1.5 rounded-md border border-white/20 px-2 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.08em] text-olympus"
                                >
                                    {/* Icon image; the label next to it carries the meaning */}
                                    <Image
                                        src={icon}
                                        alt=""
                                        width={40}
                                        height={40}
                                        sizes="20px"
                                        // White tile behind the icon only (the chip stays navy).
                                        className="h-5 w-5 shrink-0 rounded bg-white object-contain p-0.5"
                                    />
                                    {label}
                                </li>
                            ))}
                        </ul>
                        </FooterSection>
                    </div>
                </div>

                {/* Legal line */}
                <div className="mt-6 flex flex-col gap-1.5 pt-2 font-body text-[11px] text-palladium sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:border-t sm:border-white/10 sm:pt-6 sm:text-xs">
                    <p>© {year} Alpha Male. All rights reserved.</p>
                    <p>For adults 18+ only.</p>
                </div>
            </div>

        </footer>
    );
}
