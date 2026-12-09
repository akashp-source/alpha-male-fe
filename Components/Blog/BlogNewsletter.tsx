"use client";

import { useState, type FormEvent } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

/** Navy "get new articles" card; signs up through the backend's newsletter endpoint. */
export default function BlogNewsletter() {
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setStatus(null);
        try {
            const response = await fetch(`${API_URL}/newsletter/subscribe`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), source: "blog" }),
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok) setEmail("");
            const message = Array.isArray(data?.message) ? data.message[0] : data?.message;
            setStatus({
                ok: response.ok,
                message: response.ok
                    ? "You're subscribed. New articles will come to your inbox."
                    : response.status === 429
                        ? "Too many attempts. Please try again in a minute."
                        : message || "Something went wrong. Please try again.",
            });
        } catch {
            setStatus({ ok: false, message: "Something went wrong. Please try again." });
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className="mx-auto w-full max-w-[1200px] px-5 pb-20 pt-16 sm:px-7">
            <div className="relative overflow-hidden rounded-[28px] bg-brand-navy px-7 py-10 text-white sm:px-12 sm:py-12">
                <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:26px_26px]" />
                <div className="relative grid items-center gap-8 md:grid-cols-[1fr_1.1fr]">
                    <div>
                        <span className="font-body text-xs font-bold uppercase tracking-[0.3em] text-white/60">The Alpha Journal</span>
                        <h2 className="mt-3 font-heading text-2xl font-semibold sm:text-3xl">Straight answers, in your inbox.</h2>
                        <p className="mt-2 font-body text-sm text-white/70">New guides on wellness and our products. No spam.</p>
                    </div>
                    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
                        <label htmlFor="blog-newsletter-email" className="sr-only">Email address</label>
                        <input
                            id="blog-newsletter-email"
                            type="email"
                            required
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Your email address"
                            className="h-12 flex-1 rounded-full border border-white/25 bg-white/10 px-5 font-body text-sm text-white placeholder:text-white/55 focus:border-white focus:outline-none"
                        />
                        <button type="submit" disabled={busy} className="h-12 rounded-full bg-white px-7 font-body text-xs font-bold uppercase tracking-[0.18em] text-brand-navy transition hover:-translate-y-0.5 disabled:opacity-60">
                            {busy ? "Please wait" : "Subscribe"}
                        </button>
                    </form>
                </div>
                {status && (
                    <p role="status" className={`relative mt-4 font-body text-sm ${status.ok ? "text-white" : "text-accent-rose-light"}`}>{status.message}</p>
                )}
            </div>
        </section>
    );
}
