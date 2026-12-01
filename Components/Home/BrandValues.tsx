import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import AutoScrollRow from "./AutoScrollRow";

/** Phones: each card in the auto-scrolling row (the next one peeks in). */
const phoneCard = "max-sm:w-[82%] max-sm:shrink-0 max-sm:snap-start";

const values = [
    {
        number: "01",
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/93033c71-7232-4ac3-833d-32fb3a45bc4c.webp",
        title: "Thoughtfully formulated",
        description: "Every product is built around carefully selected ingredients and clear, honest usage guidance.",
    },
    {
        number: "02",
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/c835f2ee-686a-4d94-bd76-b06fcf608f8e.webp",
        title: "Privacy by default",
        description: "Plain packaging, private billing and tracking that never shows what’s inside. Order without a second thought.",
    },
    {
        number: "03",
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/d4a87191-493b-4e2a-bd33-cfa381b6ea58.webp",
        title: "Made for real life",
        description: "Fast-dissolving strips, no water needed and compact packs that slip into a pocket.",
    },
    {
        number: "04",
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/69c4f08d-ca46-4f8e-8f49-2f72bf00e3de.webp",
        title: "Straight answers",
        description: "Clear information on what each product does and how to use it, so you can decide with confidence.",
    },
    {
        number: "05",
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/dc7ff08e-3703-421e-bbe0-9330e1701b09.webp",
        title: "Support, minus the judgement",
        description: "Questions are normal. Reach our team on WhatsApp or email, and every conversation stays private.",
    },
];

export default function BrandValues() {
    return (
        <section className="bg-[linear-gradient(125deg,#f7f7f8_0%,#f1f4f8_48%,#f7f5f1_100%)] px-4 py-14 text-brand-navy sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-[1320px]">
                <div className="mb-8 grid gap-4 sm:mb-10 md:grid-cols-[1fr_340px] md:items-end">
                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-[0.28em] text-[#526987]">WHY ALPHA MALE</p>
                        <h2 className="max-w-2xl font-heading text-3xl font-semibold uppercase leading-tight sm:text-4xl lg:text-[46px]">
                            Wellness, without the awkwardness.
                        </h2>
                    </div>
                    <p className="max-w-sm text-xs leading-6 text-slate-500 sm:text-sm sm:leading-6">
                        We keep things simple: good products, clear information and complete privacy, from checkout to your door.
                    </p>
                </div>

                {/* Phones: one swipeable row that moves on every 3 seconds. Tablets/desktop: the grid. */}
                <AutoScrollRow label="Why Alpha Male" className="sm:grid sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 lg:gap-4">
                    {values.map((value) => (
                        <article key={value.number} className={`${phoneCard} group relative min-h-[170px] rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-[#f5f7fa] p-5 shadow-[0_6px_20px_rgba(33,46,73,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-[#cbd4e0] hover:shadow-[0_14px_34px_rgba(33,46,73,0.09)] sm:min-h-[190px] sm:p-6`}>
                            <span className="absolute right-5 top-4 font-heading text-xl font-bold text-slate-200 sm:right-6 sm:top-5 sm:text-2xl">{value.number}</span>
                            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-pale-gray">
                                <Image src={value.image} alt="" width={23} height={23} unoptimized className="h-6 w-6 object-contain" />
                            </div>
                            <h3 className="mb-2 max-w-[85%] font-body text-base font-semibold leading-snug sm:text-lg">{value.title}</h3>
                            <p className="max-w-sm text-xs leading-5 text-slate-500 sm:text-[13px] sm:leading-[1.65]">{value.description}</p>
                        </article>
                    ))}

                    {/* Last card: heading and a button to the products (same card style as 01-05).
                        (Old: photo + "Made for you / Feel good about taking care." on navy.) */}
                    <article className={`${phoneCard} flex min-h-[170px] flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-[#f5f7fa] p-5 text-center shadow-[0_6px_20px_rgba(33,46,73,0.035)] sm:min-h-[190px] sm:p-6`}>
                        <h3 className="mb-4 font-body text-base font-semibold leading-snug sm:text-lg">Find the right fit for you</h3>
                        <Link
                            href="/products"
                            className="group inline-flex items-center gap-2 rounded-xl bg-brand-navy px-6 py-3.5 font-body text-sm font-semibold text-white shadow-[0_10px_24px_rgba(33,46,73,0.22)] transition hover:bg-brand-navy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-2"
                        >
                            Explore our products
                            <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
                        </Link>
                    </article>
                </AutoScrollRow>
            </div>
        </section>
    );
}
