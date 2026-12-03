"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Clock3, CreditCard, CircleX, Loader2, RefreshCw, ShoppingBag } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";
const OBJECT_ID = /^[a-f\d]{24}$/i;

/**
 * Where the backend sends the customer when a Razorpay payment didn't go
 * through (POST /payments/callback):
 *   /payment-failed?status=failed&orderId=…   Razorpay reported the failure
 *   /payment-failed?status=pending&orderId=…  not confirmed yet (may still succeed)
 * "Retry payment" reopens Razorpay for the same order while its items are
 * still reserved (logged-in token or guest ID, same as My Orders).
 */
export default function PaymentFailedPage() {
    return (
        <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" />}>
            <PaymentFailed />
        </Suspense>
    );
}

function PaymentFailed() {
    const params = useSearchParams();
    const router = useRouter();
    const pending = params.get("status") === "pending";
    const rawOrderId = params.get("orderId") ?? "";
    const orderId = OBJECT_ID.test(rawOrderId) ? rawOrderId : "";

    const [retrying, setRetrying] = useState(false);
    const [error, setError] = useState("");

    const retry = async () => {
        if (!orderId || retrying) return;
        if (pending && !window.confirm("Your last payment may still be processing. If money was deducted, don't pay again; it will be confirmed shortly. Retry anyway?")) return;

        const token = window.localStorage.getItem("token");
        const guestId = window.localStorage.getItem("guestId");
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        else if (guestId) headers["X-Guest-Id"] = guestId;
        else {
            router.push("/user/login");
            return;
        }

        setRetrying(true);
        setError("");
        try {
            const response = await fetch(`${API_URL}/payments/orders/${encodeURIComponent(orderId)}/retry`, { method: "POST", headers });
            const result = await response.json().catch(() => ({}));
            if (response.status === 401 && token) {
                window.localStorage.removeItem("token");
                window.localStorage.removeItem("user");
                router.push("/user/login");
                return;
            }
            if (!response.ok) {
                const message = Array.isArray(result.message) ? result.message.join(" ") : result.message;
                throw new Error(message || "We couldn't reopen the payment. Please try again.");
            }
            if (result.status === "PAID") {
                // It went through after all.
                const query = new URLSearchParams({ orderId: String(result.orderId || orderId), orderNumber: String(result.orderNumber || "") });
                router.push(`/order-success?${query.toString()}`);
                return;
            }
            if (result.payment_url) {
                window.location.assign(result.payment_url);
                return;
            }
            throw new Error("We couldn't reopen the payment. Please try again.");
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "We couldn't reopen the payment. Please try again.");
            setRetrying(false);
        }
    };

    const tone = pending ? "text-[#a06b12]" : "text-[#c45a2b]";

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa] px-4 py-10 sm:px-6">
            <div className="w-full max-w-xl">
                <Link href="/" className="mx-auto mb-7 flex w-fit items-center gap-2 font-heading text-sm font-bold tracking-[0.16em] text-brand-navy">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-navy text-white"><CreditCard size={16} /></span>
                    ALPHA MALE
                </Link>

                <section className="overflow-hidden rounded-[28px] border border-[#e1e6ee] bg-white shadow-sm">
                    <div className="px-5 py-10 text-center sm:px-10 sm:py-12">
                        <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full sm:h-[72px] sm:w-[72px] ${pending ? "bg-[#fff7e6]" : "bg-[#fff3eb]"} ${tone}`}>
                            {pending ? <Clock3 size={34} strokeWidth={1.8} /> : <CircleX size={34} strokeWidth={1.8} />}
                        </div>
                        <p className={`mt-6 text-[10px] font-bold uppercase tracking-[0.25em] ${tone}`}>
                            {pending ? "Payment not confirmed yet" : "Payment failed"}
                        </p>
                        <h1 className="mt-2 font-heading text-2xl font-semibold text-brand-navy sm:text-3xl">
                            {pending ? "We're checking your payment" : "We couldn't complete your payment"}
                        </h1>
                        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-brand-navy-muted">
                            {pending
                                ? "We haven't received confirmation from the bank yet. If money was deducted, your order will be confirmed automatically within a few minutes, so please don't pay twice."
                                : "The payment didn't go through. If any amount was deducted, your bank refunds it automatically. Your items are held for a short time, so you can try again with the same or a different payment method."}
                        </p>
                    </div>

                    <div className="border-t border-[#e8ebef] bg-[#fbfcfd] px-5 py-6 sm:px-8">
                        <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row">
                            {orderId && (
                                <button
                                    type="button"
                                    onClick={() => void retry()}
                                    disabled={retrying}
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-navy px-5 py-3 text-sm font-bold text-white transition hover:bg-[#12294b] disabled:opacity-60"
                                >
                                    {retrying ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Retry payment
                                </button>
                            )}
                            <Link
                                href="/user/orders"
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d7dde8] bg-white px-5 py-3 text-sm font-bold text-brand-navy transition hover:bg-gray-50"
                            >
                                My Orders <ArrowRight size={15} />
                            </Link>
                        </div>
                        {error && <p role="alert" className="mx-auto mt-3 max-w-md text-center text-sm text-red-600">{error}</p>}
                        <Link href="/shop" className="mx-auto mt-4 flex w-fit items-center gap-1.5 text-xs font-semibold text-brand-navy-muted hover:text-brand-navy">
                            <ShoppingBag size={14} /> Continue shopping
                        </Link>
                    </div>
                </section>

                <p className="mt-5 text-center text-xs leading-5 text-[#8b94a3]">
                    Charged but no confirmation? <Link href="/contact" className="font-semibold underline">Contact us</Link> with your payment details and we&apos;ll sort it out.
                </p>
            </div>
        </main>
    );
}
