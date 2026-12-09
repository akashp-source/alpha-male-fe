"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Loader2, ShoppingBag, Sparkles } from "lucide-react";

import { productHref } from "@/lib/productUrl";
import { canOptimizeImage } from "@/lib/image-hosts";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

// Backend limit is 500 characters; the product context below needs some room.
const MAX_QUESTION = 400;

// Shown one after another while the answer is on its way.
const THINKING_STEPS = ["Reading your question…", "Looking through our products…", "Writing your answer…"];
const THINKING_STEP_MS = 1600;

type SuggestedProduct = {
    _id: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice: number | null;
    image: string | null;
};

type AskResponse = { answer: string; products: SuggestedProduct[] };

const formatPrice = (value: number) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

// Frosted glass panel (shared by the card, input, chips and answer).
const glass = "border border-white/70 bg-white/45 backdrop-blur-xl";

interface AskAlphaProps {
    /** On a product page: used in the suggestions and sent as context with the question. */
    productName?: string;
}

/**
 * "Ask Alpha": customers ask about our products in their own words and get
 * an answer + matching products (backend POST /product-ai/ask).
 * Shown just above the FAQs on the homepage and on product pages.
 * Glass card on a mist background; animations live in app/globals.css (ask-alpha-*).
 */
export default function AskAlpha({ productName = "" }: AskAlphaProps) {
    const name = productName.trim().slice(0, 80);
    const inputId = useId();
    const [question, setQuestion] = useState("");
    const [asked, setAsked] = useState("");
    const [result, setResult] = useState<AskResponse | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(0);

    // Move through the "thinking" steps while waiting (stays on the last one).
    useEffect(() => {
        if (!loading) return;
        const timer = window.setInterval(
            () => setStep((current) => Math.min(current + 1, THINKING_STEPS.length - 1)),
            THINKING_STEP_MS,
        );
        return () => window.clearInterval(timer);
    }, [loading]);

    const suggestions = name
        ? [`How do I use ${name}?`, `Is ${name} safe for me?`, `Who is ${name} for?`]
        : ["Which product helps me last longer?", "Is your condom safe?", "Which lube should I choose?"];

    const ask = async (text: string) => {
        const clean = text.trim();
        if (loading) return;
        if (clean.length < 3) {
            setError("Please type a question (at least 3 characters).");
            return;
        }

        setLoading(true);
        setStep(0);
        setError("");
        setResult(null);
        setAsked(clean);

        // On a product page, tell the assistant which product "this" means.
        const withContext = name && !clean.toLowerCase().includes(name.toLowerCase())
            ? `(About ${name}) ${clean}`
            : clean;

        try {
            const response = await fetch(`${API_URL}/product-ai/ask`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ question: withContext }),
            });
            const data = await response.json().catch(() => null);

            if (response.status === 429) {
                throw new Error("You're asking a bit fast. Please wait a minute and try again.");
            }
            if (!response.ok || typeof data?.answer !== "string") {
                throw new Error(
                    typeof data?.message === "string" ? data.message : "Ask Alpha is not available right now. Please try again.",
                );
            }

            setResult({ answer: data.answer, products: Array.isArray(data.products) ? data.products : [] });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void ask(question);
    };

    return (
        <section
            aria-labelledby={`${inputId}-title`}
            className="relative w-full overflow-hidden bg-mist px-4 py-14 text-brand-navy sm:px-6 sm:py-20"
        >
            {/* Soft shapes behind the glass (what the blur shows through) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="ask-alpha-blob absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/80 blur-3xl" />
                <div className="ask-alpha-blob ask-alpha-blob-alt absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-brand-navy/15 blur-3xl" />
                <div className="ask-alpha-blob absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-mist-light blur-3xl" />
            </div>

            <div className={`relative mx-auto max-w-3xl rounded-3xl ${glass} px-5 py-8 shadow-2xl shadow-brand-navy/10 sm:px-10 sm:py-10`}>

                <div className="text-center">
                    <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-3 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-navy">
                        <Sparkles size={13} aria-hidden="true" /> Ask Alpha
                    </p>
                    <h2 id={`${inputId}-title`} className="font-heading text-2xl leading-tight text-brand-navy sm:text-3xl">
                        {name ? `Questions about ${name}?` : "Not sure what to pick?"}
                    </h2>
                    <p className="mx-auto mt-2 max-w-xl font-body text-xs leading-relaxed text-brand-navy-muted sm:text-sm">
                        Ask in your own words, in English or Hinglish. Private and instant.
                    </p>
                </div>

                {/* Question */}
                <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-2 sm:flex-row">
                    <label htmlFor={inputId} className="sr-only">Your question</label>
                    <input
                        id={inputId}
                        type="text"
                        value={question}
                        onChange={(event) => setQuestion(event.target.value)}
                        maxLength={MAX_QUESTION}
                        placeholder={name ? `Ask anything about ${name}…` : "e.g. Which product helps me last longer?"}
                        className="h-12 min-w-0 flex-1 rounded-xl border border-white/80 bg-white/70 px-4 font-body text-sm text-brand-navy shadow-inner shadow-brand-navy/5 outline-none backdrop-blur-md transition placeholder:text-brand-navy-muted focus:border-brand-navy/40 focus:bg-white/90 focus:ring-2 focus:ring-brand-navy/15"
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-navy px-6 font-body text-sm font-semibold text-white shadow-lg shadow-brand-navy/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:translate-y-0 disabled:opacity-70"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
                        {loading ? "Thinking…" : "Ask"}
                    </button>
                </form>

                {/* Suggested questions */}
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {suggestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            type="button"
                            disabled={loading}
                            onClick={() => {
                                setQuestion(suggestion);
                                void ask(suggestion);
                            }}
                            className="rounded-full border border-white/80 bg-white/50 px-3 py-1.5 font-body text-xs text-brand-navy backdrop-blur-md transition hover:border-brand-navy/30 hover:bg-white/90 disabled:opacity-60"
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>

                {/* Thinking / answer */}
                <div aria-live="polite" className="mt-6">
                    {loading && (
                        <div className={`ask-alpha-reveal rounded-2xl ${glass} p-4 sm:p-6`} role="status">
                            <div className="flex items-center gap-3">
                                <span className="ask-alpha-orb flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-navy text-white">
                                    <Sparkles size={18} className="ask-alpha-orb-icon" aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                    <p key={step} className="ask-alpha-step font-body text-sm font-semibold text-brand-navy">
                                        {THINKING_STEPS[step]}
                                    </p>
                                    <span className="mt-1 flex gap-1" aria-hidden="true">
                                        <span className="ask-alpha-dot h-1.5 w-1.5 rounded-full bg-brand-navy" />
                                        <span className="ask-alpha-dot h-1.5 w-1.5 rounded-full bg-brand-navy" />
                                        <span className="ask-alpha-dot h-1.5 w-1.5 rounded-full bg-brand-navy" />
                                    </span>
                                </div>
                            </div>
                            {/* Where the answer will appear */}
                            <div className="mt-5 space-y-2.5" aria-hidden="true">
                                <div className="ask-alpha-shimmer h-3 w-full rounded-full" />
                                <div className="ask-alpha-shimmer h-3 w-11/12 rounded-full" />
                                <div className="ask-alpha-shimmer h-3 w-3/4 rounded-full" />
                            </div>
                        </div>
                    )}

                    {error && !loading && (
                        <p role="alert" className={`ask-alpha-reveal rounded-xl ${glass} px-4 py-3 font-body text-sm text-brand-navy`}>
                            {error}
                        </p>
                    )}

                    {result && !loading && (
                        <div className="ask-alpha-reveal rounded-2xl border border-white/80 bg-white/70 p-4 text-brand-navy shadow-lg shadow-brand-navy/5 backdrop-blur-xl sm:p-6">
                            <p className="font-body text-xs font-semibold text-brand-navy-muted">You asked: {asked}</p>
                            <p className="mt-2 whitespace-pre-line font-body text-sm leading-relaxed">{result.answer}</p>

                            {result.products.length > 0 && (
                                <div className="mt-5">
                                    <h3 className="font-body text-xs uppercase tracking-[0.18em] text-brand-navy-muted">
                                        Suggested for you
                                    </h3>
                                    <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        {result.products.map((product, index) => (
                                            <li
                                                key={product._id}
                                                className="ask-alpha-reveal"
                                                style={{ animationDelay: `${150 + index * 100}ms` }}
                                            >
                                                <Link
                                                    href={productHref(product)}
                                                    className="group flex items-center gap-3 rounded-xl border border-white bg-white/80 p-2.5 transition hover:-translate-y-0.5 hover:border-brand-navy/30 hover:shadow-lg hover:shadow-brand-navy/10"
                                                >
                                                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-pale-gray">
                                                        {product.image ? (
                                                            <Image
                                                                src={product.image}
                                                                alt=""
                                                                width={112}
                                                                height={112}
                                                                unoptimized={!canOptimizeImage(product.image)}
                                                                className="h-full w-full object-contain p-1"
                                                            />
                                                        ) : (
                                                            <ShoppingBag size={20} aria-hidden="true" />
                                                        )}
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate font-body text-sm font-semibold">{product.name}</span>
                                                        <span className="mt-0.5 block font-body text-xs">
                                                            {formatPrice(product.price)}
                                                            {product.compareAtPrice && product.compareAtPrice > product.price && (
                                                                <span className="ml-2 text-brand-navy-muted line-through">
                                                                    {formatPrice(product.compareAtPrice)}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </span>
                                                    <ArrowRight size={16} className="shrink-0 transition group-hover:translate-x-0.5" aria-hidden="true" />
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <p className="mt-5 text-center font-body text-[11px] leading-relaxed text-brand-navy-muted">
                    Ask Alpha shares product information, not medical advice. If you have a health condition or take
                    regular medicines, please talk to a doctor first.
                </p>
            </div>
        </section>
    );
}
