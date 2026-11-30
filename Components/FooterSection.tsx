"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface FooterSectionProps {
    title: string;
    children: ReactNode;
    /** "nav" for link lists (Shop, Policies). */
    as?: "div" | "nav";
    className?: string;
}

const titleClass = "font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-palladium";

/**
 * Footer column. Phones: a tap-to-open dropdown (closed by default) so the
 * footer stays short. Tablet and up: a normal column, always open.
 */
export default function FooterSection({ title, children, as = "div", className = "" }: FooterSectionProps) {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const Tag = as;

    return (
        <Tag aria-label={as === "nav" ? title : undefined} className={`border-b border-white/10 sm:border-0 ${className}`}>
            {/* Phones: dropdown button */}
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                className={`flex min-h-12 w-full items-center justify-between gap-3 text-left sm:hidden ${titleClass}`}
            >
                {title}
                <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`shrink-0 text-olympus transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                />
            </button>

            {/* Tablet up: plain heading */}
            <p className={`mb-4 hidden sm:block ${titleClass}`}>{title}</p>

            <div id={panelId} className={`${open ? "block" : "hidden"} pb-4 sm:block sm:pb-0`}>
                {children}
            </div>
        </Tag>
    );
}
