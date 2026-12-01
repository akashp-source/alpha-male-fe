import { BadgePercent, Banknote, Lock, Package, ShieldCheck, Truck, type LucideIcon } from "lucide-react";

/**
 * Thin sliding strip of store promises (homepage, between the category icons
 * and the hero). Edit the points here. Keep every point true for every order:
 * COD and discreet delivery are confirmed in the FAQ.
 */
const POINTS: { icon: LucideIcon; text: string }[] = [
    { icon: Package, text: "Discreet, Unbranded Packaging" },
    { icon: Banknote, text: "Cash on Delivery Available" },
    { icon: BadgePercent, text: "Extra Savings When You Pay Online" },
    { icon: Truck, text: "Fast Delivery Across India" },
    { icon: Lock, text: "100% Secure Payments" },
    { icon: ShieldCheck, text: "Made in a WHO-GMP Facility" },
];

function PointList({ duplicate = false }: { duplicate?: boolean }) {
    return (
        // The second copy makes the loop seamless; screen readers skip it.
        <ul className="flex shrink-0 items-center" aria-hidden={duplicate || undefined} data-duplicate={duplicate || undefined}>
            {POINTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex shrink-0 items-center gap-2 px-5 sm:px-7">
                    <Icon size={15} aria-hidden="true" className="shrink-0 text-accent-rose" />
                    <span className="whitespace-nowrap font-body text-[11px] font-semibold text-brand-navy sm:text-[13px]">{text}</span>
                </li>
            ))}
        </ul>
    );
}

export default function TrustMarquee() {
    return (
        <section aria-label="Why shop with us" className="w-full bg-white px-3 pb-3 sm:px-6 lg:px-8">
            {/* Pauses on hover; reduced motion = no sliding (see .bestseller-marquee in globals.css). */}
            <div className="bestseller-marquee-wrap mx-auto max-w-[1320px] overflow-hidden rounded-full bg-pale-gray py-2 ring-1 ring-brand-navy/[0.05] [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] sm:py-2.5">
                <div className="bestseller-marquee flex w-max" style={{ ["--marquee-duration" as string]: "32s" }}>
                    <PointList />
                    <PointList duplicate />
                </div>
            </div>
        </section>
    );
}
