import { Clock, House, Package, ShoppingCart, Smartphone, type LucideIcon } from "lucide-react";

import { ONLINE_PAYMENT_DISCOUNT_PERCENT } from "@/lib/offers";

interface ProductAfterOrderProps {
    /** Prescription products get the "A private call" step. */
    requiresPrescription?: boolean;
}

interface Step {
    title: string;
    text: string;
    Icon: LucideIcon;
}

/** Delivery time shown in the pill next to the heading. */
const DELIVERY_TIME = "2–5 working days across India";

/**
 * "What happens after you order": fixed copy, the same 4 steps on every product.
 * (`requiresPrescription` is still accepted but no longer changes the steps.)
 *
 * Desktop: a horizontal timeline, round icon badges joined by a dotted line.
 * Phones: a vertical timeline, badges down the left on a dotted line, each
 * step in a soft card. The last step (delivered) is in the maroon accent.
 *
 * Old design: 4 navy cards in a grid (Step 01 / title / text), 2 per row on phones.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function ProductAfterOrder(_props: ProductAfterOrderProps) {
    const steps: Step[] = [
        {
            title: "Place your order",
            text: `Pay online for ${ONLINE_PAYMENT_DISCOUNT_PERCENT}% off, or choose Cash on Delivery.`,
            Icon: ShoppingCart,
        },
        // Old: only prescription products got this step.
        // ...(requiresPrescription ? [{ title: "Dispatch confirmation", text: "..." }] : []),
        {
            title: "Dispatch confirmation",
            text: "We confirm your order and address before shipping to avoid delays.",
            Icon: Smartphone,
        },
        {
            title: "Packed discreetly",
            text: "Ships in a plain, sealed parcel. Track it via SMS and WhatsApp.",
            Icon: Package,
        },
        {
            title: "Delivered to your door",
            text: "Estimated delivery time is 2–5 working days across India.",
            Icon: House,
        },
    ];

    const last = steps.length - 1;

    return (
        <section className="pdp-section w-full bg-white text-brand-navy">
            <div className="pdp-container">
                {/* Heading, with the delivery-time pill beside it (below it on phones) */}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="mb-2 font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-accent-wine sm:mb-3">
                            No surprises
                        </p>
                        <h2 className="font-heading text-2xl leading-tight text-brand-navy sm:text-4xl">
                            What happens after you order
                        </h2>
                    </div>
                    <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-pale-gray px-3 py-1.5 font-body text-[11px] font-semibold text-brand-navy sm:text-xs">
                        <Clock size={13} aria-hidden="true" />
                        {DELIVERY_TIME}
                    </p>
                </div>

                <ol className="mt-6 flex flex-col gap-3 sm:mt-8 lg:mt-10 lg:grid lg:grid-cols-4 lg:gap-8">
                    {steps.map((step, index) => {
                        const isLast = index === last;
                        const badge = isLast ? "bg-accent-wine" : "bg-brand-navy";
                        return (
                            <li key={step.title} className="relative flex gap-3 lg:block">
                                {/* Dotted line to the next step: down on phones, across on desktop */}
                                {!isLast && (
                                    <>
                                        <span aria-hidden="true" className="absolute bottom-[-12px] left-[21px] top-11 border-l-2 border-dashed border-olympus lg:hidden" />
                                        <span aria-hidden="true" className="absolute left-14 right-[-2rem] top-[22px] hidden border-t-2 border-dashed border-olympus lg:block" />
                                    </>
                                )}

                                {/* Round icon badge */}
                                <span
                                    aria-hidden="true"
                                    className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-[0_6px_16px_rgba(33,46,73,0.22)] ring-4 ring-white ${badge}`}
                                >
                                    <step.Icon size={18} strokeWidth={2} />
                                </span>

                                {/* Step text: soft card on phones, plain on desktop */}
                                <div className="min-w-0 flex-1 rounded-2xl bg-pale-gray p-3.5 lg:mt-4 lg:rounded-none lg:bg-transparent lg:p-0">
                                    <p className="font-body text-[9px] font-semibold uppercase tracking-[0.2em] text-accent-wine sm:text-[10px]">
                                        Step {String(index + 1).padStart(2, "0")}
                                    </p>
                                    <h3 className="mt-1 font-body text-[13px] font-bold leading-snug text-brand-navy sm:text-sm lg:mt-1.5 lg:text-base">
                                        {step.title}
                                    </h3>
                                    <p className="mt-1 font-body text-xs leading-relaxed text-brand-navy-muted lg:mt-1.5 lg:text-sm">
                                        {step.text}
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}
