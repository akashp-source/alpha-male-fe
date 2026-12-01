"use client";

import { useState } from "react";

import ImageComparison from "./ImageComparison";

type Side = { productId: string; image: string; label: string; href: string };
export type HomeComparisonBlock = { _id: string; title: string; description: string; left: Side; right: Side };

/**
 * "Find Your Alpha" blocks from admin: one comparison at a time (not stacked).
 * A button on the right switches to the next one; dots / arrows below too.
 */
export default function HomeComparisons({ comparisons }: { comparisons: HomeComparisonBlock[] }) {
    const [active, setActive] = useState(0);
    const total = comparisons.length;
    if (!total) return null;

    const index = Math.min(active, total - 1);
    const current = comparisons[index];
    const next = comparisons[(index + 1) % total];
    const go = (to: number) => setActive((to + total) % total);

    return (
        <ImageComparison
            // New comparison = fresh slider (back to the middle).
            key={current._id}
            leftImage={current.left.image}
            rightImage={current.right.image}
            leftLabel={current.left.label}
            rightLabel={current.right.label}
            leftHref={current.left.href}
            rightHref={current.right.href}
            title={current.title}
            description={current.description || undefined}
            switcher={
                total > 1
                    ? {
                        index,
                        total,
                        nextLabel: `${next.left.label} vs ${next.right.label}`,
                        onNext: () => go(index + 1),
                        onPrev: () => go(index - 1),
                        onSelect: go,
                    }
                    : undefined
            }
        />
    );
}
