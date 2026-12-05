import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Droplets, Factory, FileText, FlaskConical, MessagesSquare, Package, Plus, RectangleHorizontal, ShieldCheck, Waves } from "lucide-react";

import Navbar from "@/Components/Home/NavBar";
import OurStandard from "@/Components/OurStandard";

export const metadata: Metadata = pageMetadata({
    title: "About Us",
    description:
        "Alpha Male is a premium men's wellness brand for performance, intimacy care and daily wellness: science-backed products, held to a higher standard and delivered discreetly.",
    path: "/about",
});

const heroImage = "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/6504d4b7-a429-41cc-9128-b795f9e3ef59.webp";

const heroStandards = [
    { icon: Factory, title: "Our own factory", description: "No white-labelling" },
    { icon: ShieldCheck, title: "WHO-GMP certified", description: "Pharma-grade standards" },
    { icon: FlaskConical, title: "Every batch tested", description: "Before it’s released" },
    { icon: Package, title: "Discreet delivery", description: "Plain, sealed parcels" },
];

const stripBenefits = [
    { title: "Consistent dose.", description: "What's on the label is in every strip." },
    { title: "No water needed.", description: "No swallowing, no mixing, anywhere." },
    { title: "Pocket-discreet.", description: "Flat, individually sealed sachets." },
];

const stripSteps = [
    { icon: RectangleHorizontal, title: "Precise dose", description: "Cast to exact thickness" },
    { icon: Droplets, title: "Dissolves in seconds", description: "No water, no swallowing" },
    { icon: Waves, title: "Absorbed", description: "Via the oral mucosa" },
];

/** The range: every part of a man's wellness, not just one product. */
const range = {
    performance: {
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/42e9df34-7798-4fc3-96b1-737e150c6a49.webp",
        alt: "Alpha Bold and Alpha Boss oral strip packs",
        label: "Performance",
        title: "Oral strips",
        text: "Alpha Bold, Boss, Legend and Icon: oral strips in four strengths.",
    },
    dailyWellness: {
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/5c6040f4-604a-49ea-9822-ef0cacfd91b2.webp",
        alt: "Alpha Male pack held in hand",
        label: "Daily wellness",
        title: "Everyday energy",
        text: "Shilajit, Caffeine, Ashwagandha, and Biotin & Zinc for energy and focus.",
    },
    intimacyCare: {
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/3f74c41a-efcf-4084-9a9b-537c329167a7.webp",
        alt: "Alpha Male Delay Spray",
        label: "Intimacy care",
        title: "More than intimacy",
        text: "Bare Ultra Thin and Long Play condoms, Delay Spray and lubricants.",
    },
};

const promises = [
    { icon: FlaskConical, title: "Science first", text: "Formulas built on research, with no miracle claims." },
    { icon: ShieldCheck, title: "Tested before it reaches you", text: "Every batch is checked, and products are refined with real users." },
    { icon: FileText, title: "Honest labels", text: "Clear ingredients, strengths and directions on every pack." },
    { icon: Package, title: "Discreet, always", text: "Plain parcels, private support and secure checkout." },
    { icon: MessagesSquare, title: "Respect, no judgement", text: "Men's health deserves straight answers, not silence." },
];

const beforeYouOrder = [
    {
        question: "Who makes Alpha Male products?",
        answer: "We do. Every product is made in our own licensed, WHO-GMP certified facility by the same team behind one of Asia's largest oral thin film manufacturing operations. Nothing is white-labelled.",
    },
    {
        question: "How do I use an oral strip?",
        answer: "Place one strip on your tongue and let it dissolve. You don't need water, and you don't need to swallow or chew it. Always follow the directions and dosage on the pack.",
    },
    {
        question: "Are the products safe?",
        answer: "Every batch is tested before release, and every pack lists its full ingredients and directions. If you have a medical condition, take regular medication or are unsure whether a product is right for you, please speak to a doctor before use.",
    },
    {
        question: "Will anyone know what I ordered?",
        answer: "Orders ship in plain, sealed parcels with no product names or branding visible from outside. Your details stay private.",
    },
    {
        question: "How can I pay?",
        answer: "You can pay by UPI, card or net banking. Cash on delivery is available for eligible orders.",
    },
];

/* Old strip-only principles:
const principles = [
    {
        icon: Leaf,
        title: "Dissolves in seconds",
        text: "Place a strip on your tongue. No water, no swallowing tablets.",
    },
    {
        icon: PackageCheck,
        title: "Wallet-thin, discreet",
        text: "Slim sealed pouches that slip into a wallet or pocket, and plain packaging on every delivery.",
    },
    {
        icon: ShieldCheck,
        title: "Precisely made",
        text: "Every strip is produced in our own licensed facility that follows WHO Good Manufacturing Practice.",
    },
    {
        icon: HeartHandshake,
        title: "Personally guided",
        text: "A short, private consultation with every order, so the right product reaches the right man.",
    },
];
*/

// Public page.
export default function AboutPage() {
    return (
        <>
            <Navbar />
            <main className="w-full bg-white text-brand-navy">
                {/* Hero */}
                <section className="bg-brand-navy bg-linear-to-bl from-white/5 to-transparent py-10 text-white sm:py-14 lg:py-16" aria-labelledby="about-hero-title">
                    <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
                        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12 xl:gap-20">
                            <div>
                                <h1 id="about-hero-title" className="text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[1.12]">
                                    Wellness<br />Made for the<br />Whole Man.
                                </h1>
                                <p className="mt-5 font-heading text-xl uppercase leading-tight text-palladium sm:text-2xl lg:text-3xl">
                                    Made with science.<br />Made for respect.
                                </p>
                                <p className="mt-5 max-w-xl text-sm leading-relaxed text-olympus sm:mt-7 sm:text-base lg:text-lg">
                                    We&apos;re a men&apos;s wellness brand from one of Asia&apos;s largest oral thin film manufacturers. We develop, make and test every product ourselves, in our own licensed facility.
                                </p>
                                <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
                                    <Link href="#about-range" className="inline-flex min-h-11 items-center justify-center rounded-sm bg-white px-5 py-2.5 text-sm font-semibold text-brand-navy transition-colors hover:bg-olympus focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-7">
                                        Explore the range
                                    </Link>
                                    <Link href="#about-questions" className="inline-flex min-h-11 items-center justify-center rounded-sm border border-olympus/70 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-7">
                                        Common questions
                                    </Link>
                                </div>
                            </div>

                            <div className="relative aspect-[4/3] w-full overflow-hidden rounded bg-pale-gray">
                                <Image
                                    src={heroImage}
                                    alt="Alpha Male Bold and Boss oral strips, Bare Ultra Thin condoms, and delay spray"
                                    fill
                                    preload
                                    sizes="(min-width: 1200px) 540px, (min-width: 1024px) 48vw, 100vw"
                                    className="object-cover"
                                />
                            </div>
                        </div>

                        <ul aria-label="Alpha Male standards" className="mt-9 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-white/20 pt-5 sm:mt-12 sm:gap-x-8 sm:pt-7 lg:mt-16 lg:grid-cols-4">
                            {heroStandards.map(({ icon: Icon, title, description }) => (
                                <li key={title} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                                    <Icon aria-hidden="true" className="size-6 shrink-0 text-palladium sm:size-7" strokeWidth={1.5} />
                                    <div className="text-xs leading-snug sm:text-sm">
                                        <p className="font-semibold text-white">{title}</p>
                                        <p className="mt-0.5 text-olympus">{description}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* Story */}
                <section className="pdp-section">
                    <div className="mx-auto grid max-w-[1100px] gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16">
                        <div>
                            <p className="font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-navy-muted">
                                Our story
                            </p>
                            <h2 className="mt-3 font-heading text-3xl leading-tight sm:text-4xl">
                                Born on a factory floor, not in a marketing meeting.
                            </h2>
                            <div className="mt-5 space-y-4 font-body text-sm leading-7 text-brand-navy-muted sm:text-base sm:leading-8">
                                {/* Old strip-only story:
                                Alpha Male is a men&apos;s wellness brand from Hyderabad. We make fast-dissolving,
                                mint-flavoured oral strips: each one individually sealed, in a pack small enough
                                to carry anywhere. Discretion is part of the product. Orders ship in plain packaging,
                                and our team speaks to every customer privately before dispatch. */}
                                <p>
                                    For years, our team has made oral thin films at scale: paper-thin strips that dissolve on the tongue and deliver a precise dose without water.
                                </p>
                                <p>
                                    When we looked at men&apos;s wellness in India, we saw loud promises, unclear ingredients and products men felt awkward buying. So we built Alpha Male, with the same factory, the same scientists and the same testing, made for men.
                                </p>
                            </div>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <Link
                                    href="/shop"
                                    className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand-navy px-7 font-body text-sm font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#14284d]"
                                >
                                    Shop products
                                </Link>
                                <Link
                                    href="/contact"
                                    className="inline-flex min-h-12 items-center justify-center rounded-full border border-brand-navy px-7 font-body text-sm font-semibold uppercase tracking-[0.12em] text-brand-navy transition hover:bg-pale-gray"
                                >
                                    Contact us
                                </Link>
                            </div>
                        </div>

                        {/* Strip-only image, replaced by the three pillars:
                        <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[28px] bg-pale-gray p-8 sm:p-10">
                            <Image src="/images/strip.png" alt="Alpha Male oral strip" width={600} height={600}
                                className="mx-auto h-auto w-full max-w-[340px] object-contain" />
                        </div> */}
                        <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[28px] bg-brand-navy p-6 text-white sm:p-8">
                            <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full border-[24px] border-white/[0.04]" />
                            <ol className="relative space-y-3">
                                {[range.performance, range.intimacyCare, range.dailyWellness].map((item, index) => (
                                    <li key={item.label} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                                        <span aria-hidden="true" className="font-heading text-2xl text-palladium/60">
                                            {String(index + 1).padStart(2, "0")}
                                        </span>
                                        <span>
                                            <span className="block font-heading text-lg text-olympus">{item.label}</span>
                                            <span className="block font-body text-xs text-palladium">{item.title}</span>
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </section>

                <section aria-labelledby="about-strip-title" className="mb-12 bg-pale-gray py-12 sm:mb-16 sm:py-16 lg:py-20">
                    <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-2 lg:gap-12">
                        <div>
                            <p className="text-sm font-semibold text-brand-navy-muted">How it works</p>
                            <h2 id="about-strip-title" className="mt-3 max-w-lg text-3xl uppercase leading-tight sm:text-4xl lg:text-[2.65rem]">
                                Why a strip, and not another pill.
                            </h2>
                            <p className="mt-5 max-w-xl text-sm leading-relaxed text-brand-navy sm:text-base lg:text-lg">
                                Each strip is cast to an exact thickness, so every one carries the same measured dose. Place it on your tongue. It dissolves in seconds and absorbs through the lining of the mouth.
                            </p>
                            <ul className="mt-6 space-y-3 text-sm leading-relaxed text-brand-navy sm:space-y-4 sm:text-base">
                                {stripBenefits.map(({ title, description }) => (
                                    <li key={title} className="flex gap-3 sm:gap-4">
                                        <span aria-hidden="true" className="mt-2 size-2.5 shrink-0 rotate-45 border border-brand-navy" />
                                        <span><strong className="font-semibold">{title}</strong>{" "}{description}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <ol aria-label="How the oral strip works" className="grid grid-cols-3 content-center gap-2 rounded-lg bg-brand-navy px-3 py-8 text-center text-white sm:min-h-72 sm:gap-5 sm:px-6">
                            {stripSteps.map(({ icon: Icon, title, description }, index) => (
                                <li key={title} className="relative min-w-0">
                                    <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-olympus/30 bg-white/10 text-olympus sm:size-18">
                                        <Icon aria-hidden="true" className="size-6 sm:size-10" strokeWidth={1.4} />
                                    </span>
                                    {index < stripSteps.length - 1 && (
                                        <ArrowRight aria-hidden="true" className="absolute -right-4 top-7 hidden size-4 text-palladium sm:block" strokeWidth={1.5} />
                                    )}
                                    <h3 className="mt-3 text-xs leading-snug sm:text-sm">{title}</h3>
                                    <p className="mt-1 text-[11px] leading-snug text-palladium sm:text-xs">{description}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* Range */}
                <section id="about-range" aria-labelledby="about-range-title" className="scroll-mt-24 bg-white pb-14 sm:pb-20">
                    <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
                        <p className="text-sm font-semibold text-brand-navy-muted">What we make</p>
                        <h2 id="about-range-title" className="mt-3 text-3xl uppercase leading-tight sm:text-4xl lg:text-[2.65rem]">
                            Three areas of a man&apos;s wellbeing.
                        </h2>
                        <ul className="mt-7 grid gap-5 sm:mt-10 min-[860px]:grid-cols-3 lg:gap-7">
                            {Object.values(range).map(({ image, alt, label, text }) => (
                                <li key={label}>
                                    <Link href="/shop" className="group flex h-full flex-col overflow-hidden rounded-sm border border-olympus bg-white transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-navy">
                                        <div className="relative aspect-[4/3] overflow-hidden bg-pale-gray">
                                            <Image src={image} alt={alt} fill sizes="(min-width: 1200px) 360px, (min-width: 860px) 33vw, 100vw" className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
                                        </div>
                                        <div className="p-5 sm:p-6">
                                            <h3 className="text-lg leading-tight text-brand-navy">{label}</h3>
                                            <p className="mt-2 text-sm leading-relaxed text-brand-navy-muted sm:text-base">{text}</p>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section aria-labelledby="about-promises-title" className="bg-brand-navy py-12 text-center text-white sm:py-16 lg:py-24">
                    <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
                        <p className="text-sm font-semibold text-palladium">What we believe</p>
                        <h2 id="about-promises-title" className="mt-3 text-3xl uppercase leading-tight sm:text-4xl lg:text-[2.65rem]">
                            Five promises we keep.
                        </h2>

                        <ul className="mt-8 flex flex-wrap justify-center gap-y-7 sm:mt-12 lg:mt-14">
                            {promises.map(({ icon: Icon, title, text }) => (
                                <li key={title} className="flex w-1/2 flex-col items-center px-2 sm:w-1/3 sm:px-3 lg:w-1/5">
                                    <span className="grid size-14 place-items-center rounded-full border border-olympus/30 bg-linear-to-br from-white/10 to-transparent sm:size-20 lg:size-24">
                                        <Icon aria-hidden="true" className="size-7 sm:size-9" strokeWidth={1.5} />
                                    </span>
                                    <h3 className="mt-3 max-w-48 text-sm leading-snug text-white sm:mt-5 sm:text-base">{title}</h3>
                                    <p className="mt-1.5 max-w-52 text-xs leading-relaxed text-olympus sm:text-sm">{text}</p>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-8 inline-block rounded-2xl bg-white px-5 py-3 font-heading text-sm font-semibold leading-relaxed text-brand-navy outline-1 outline-offset-4 outline-palladium sm:mt-12 sm:rounded-full sm:px-9 sm:py-4 sm:text-lg">
                            Because when a man feels certain, confidence follows.
                        </p>
                    </div>
                </section>

                <section id="about-questions" aria-labelledby="about-questions-title" className="scroll-mt-24 bg-pale-gray py-12 sm:py-16 lg:py-24">
                    <div className="mx-auto grid max-w-[1200px] items-start gap-6 px-5 sm:px-8 lg:grid-cols-[0.42fr_0.58fr] lg:gap-12">
                        <div>
                            <p className="text-sm font-semibold text-brand-navy-muted">Common questions</p>
                            <h2 id="about-questions-title" className="mt-3 text-3xl uppercase leading-tight sm:text-4xl lg:text-[2.65rem]">
                                Before you order.
                            </h2>
                        </div>

                        <div className="divide-y divide-olympus border-y border-olympus">
                            {beforeYouOrder.map(({ question, answer }, index) => (
                                <details key={question} open={index === 0} className="group">
                                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy sm:py-6 sm:text-base [&::-webkit-details-marker]:hidden">
                                        {question}
                                        <Plus aria-hidden="true" className="size-4 shrink-0 text-brand-navy-muted transition-transform group-open:rotate-45 motion-reduce:transition-none" />
                                    </summary>
                                    <p className="pb-5 pr-6 text-sm leading-relaxed text-brand-navy-muted sm:pb-6 sm:text-base">{answer}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                {/* "Our standard" badges (same as the homepage) */}
                <OurStandard marquee />

                {/* Closing block: commented out, the footer's "Questions are normal" bar
                    right below already offers WhatsApp / call / email.
                <section className="bg-brand-navy px-5 py-14 text-center text-white sm:py-16">
                    <h2 className="font-heading text-2xl text-olympus sm:text-3xl">Questions? Talk to us privately.</h2>
                    <p className="mx-auto mt-3 max-w-xl font-body text-sm leading-7 text-palladium">
                        Our team is here Monday to Saturday, 10 am to 6 pm IST, on WhatsApp, phone or email.
                    </p>
                    <Link
                        href="/contact"
                        className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-white px-8 font-body text-sm font-semibold uppercase tracking-[0.12em] text-brand-navy transition hover:bg-olympus"
                    >
                        Get in touch
                    </Link>
                </section>
                */}
            </main>
        </>
    );
}
