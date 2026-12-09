"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    Package,
    CreditCard,
    ShieldCheck,
    Smartphone,
    Loader2,
} from "lucide-react";

import { AUTH_EVENT, authHref, getAuthRedirect, useAuthRedirect } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

/** Nest error body -> one readable message. */
const errorMessage = (data: unknown, fallback: string) => {
    const message = (data as { message?: unknown })?.message;
    // Rate limit (429): the raw text is "ThrottlerException: Too Many Requests".
    if (typeof message === "string" && /ThrottlerException|Too Many Requests/i.test(message)) {
        return "Too many attempts. Please wait a few minutes and try again.";
    }
    if (Array.isArray(message)) return message.join(" ");
    return typeof message === "string" && message ? message : fallback;
};

const field = "flex h-10 items-center gap-3 rounded-lg border border-[#dce2ea] bg-[#f5f7fa] px-3 focus-within:border-success-green";
const input = "w-full min-w-0 bg-transparent text-xs text-brand-navy outline-none placeholder:text-[#9aa5b5]";
const label = "mb-1.5 block text-[11px] font-semibold text-brand-navy";

export default function RegisterPage() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
        acceptedTerms: false,
    });

    const [loading, setLoading] = useState(false);
    const [redirecting, setRedirecting] = useState(false);
    const [error, setError] = useState("");
    const busy = useRef(false);
    // Page to open after sign-up: "?redirect=" (e.g. /checkout), else the homepage.
    const redirectTo = useAuthRedirect();

    useEffect(() => {
        router.prefetch(redirectTo);
    }, [router, redirectTo]);

    const updateField = (name: keyof typeof form, value: string | boolean) => {
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (busy.current || redirecting) return;
        setError("");

        const phone = form.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
        const problem = !form.firstName.trim()
            ? "Please enter your first name."
            : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())
                ? "Enter a valid email address."
                : !/^[6-9]\d{9}$/.test(phone)
                    ? "Enter a valid 10-digit mobile number."
                    : form.password.length < 8
                        ? "Password must contain at least 8 characters."
                        : form.password !== form.confirmPassword
                            ? "Passwords do not match."
                            : !form.acceptedTerms
                                ? "Please accept the Terms & Conditions."
                                : "";
        if (problem) {
            setError(problem);
            return;
        }

        busy.current = true;
        setLoading(true);
        let done = false;
        try {
            const response = await fetch(`${API_URL}/user/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    firstName: form.firstName.trim(),
                    lastName: form.lastName.trim(),
                    email: form.email.trim(),
                    number: phone,
                    password: form.password,
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(errorMessage(data, "Could not create your account. Please try again."));

            done = true;
            setRedirecting(true);
            // Signed in straight away (an older backend sends no token: go to log in).
            if (data.accessToken) {
                localStorage.setItem("token", data.accessToken);
                if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
                window.dispatchEvent(new Event(AUTH_EVENT));
                // Guest cart into the new account, then back to e.g. checkout.
                await mergeGuestCart();
                router.replace(getAuthRedirect());
            } else {
                router.replace(authHref("/user/login", getAuthRedirect()));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        } finally {
            if (!done) {
                setLoading(false);
                busy.current = false;
            }
        }
    };

    return (
        <main className="min-h-[calc(100svh-68px)] bg-white lg:grid lg:h-[calc(100svh-68px)] lg:min-h-0 lg:grid-cols-2 lg:overflow-hidden">
            {redirecting && (
                <div role="status" aria-live="polite" className="fixed inset-0 z-[100] flex items-center justify-center bg-white/70 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 shadow-[0_20px_50px_rgba(33,46,73,0.18)] ring-1 ring-brand-navy/5">
                        <Loader2 size={30} className="animate-spin text-brand-navy" aria-hidden="true" />
                        <p className="font-body text-sm font-semibold text-brand-navy">Setting up your account…</p>
                    </div>
                </div>
            )}

            {/* LEFT: REGISTER FORM */}
            <section className="flex min-h-[calc(100svh-68px)] flex-col bg-white px-6 py-4 sm:px-12 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:px-16 xl:px-24">
                <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-4">
                    <div className="mb-4 max-lg:text-center">
                        {/* Phones: the logo (desktop: it's in the right panel) */}
                        <Image
                            src="/images/logo2.webp"
                            alt="Alpha Male"
                            width={1254}
                            height={1254}
                            priority
                            className="mx-auto mb-2 h-20 w-20 object-contain sm:h-24 sm:w-24 lg:hidden"
                        />
                        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-success-green">
                            Join the Alpha community
                        </p>
                        <h1 className="font-heading text-xl font-semibold tracking-wide text-brand-navy sm:text-2xl">
                            CREATE ACCOUNT
                        </h1>
                        <p className="mt-1 text-xs leading-5 text-brand-navy-muted">
                            Faster checkout, easy reordering and private order tracking.
                        </p>
                    </div>

                    <form onSubmit={handleRegister} className="space-y-3" noValidate>
                        {/* First + last name */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="reg-first" className={label}>First name</label>
                                <div className={field}>
                                    <User size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                    <input id="reg-first" type="text" value={form.firstName} onChange={(e) => updateField("firstName", e.target.value)} placeholder="First name" autoComplete="given-name" maxLength={50} required className={input} />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="reg-last" className={label}>Last name</label>
                                <div className={field}>
                                    <input id="reg-last" type="text" value={form.lastName} onChange={(e) => updateField("lastName", e.target.value)} placeholder="Last name" autoComplete="family-name" maxLength={50} className={input} />
                                </div>
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <label htmlFor="reg-email" className={label}>Email</label>
                            <div className={field}>
                                <Mail size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                <input id="reg-email" type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} placeholder="you@example.com" autoComplete="email" maxLength={254} required className={input} />
                            </div>
                        </div>

                        {/* Mobile */}
                        <div>
                            <label htmlFor="reg-phone" className={label}>Mobile number</label>
                            <div className={field}>
                                <Smartphone size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                <span className="text-xs font-semibold text-brand-navy">+91</span>
                                <input id="reg-phone" type="tel" inputMode="numeric" value={form.phone} onChange={(e) => updateField("phone", e.target.value.replace(/[^\d\s+]/g, "").slice(0, 14))} placeholder="98765 43210" autoComplete="tel-national" required className={input} />
                            </div>
                        </div>

                        {/* Password + confirm */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label htmlFor="reg-password" className={label}>Password</label>
                                <div className={field}>
                                    <Lock size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                    <input id="reg-password" type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => updateField("password", e.target.value)} placeholder="8+ characters" autoComplete="new-password" maxLength={128} required className={input} />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-[#718096]" aria-label={showPassword ? "Hide password" : "Show password"}>
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="reg-confirm" className={label}>Confirm password</label>
                                <div className={field}>
                                    <Lock size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                    <input id="reg-confirm" type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={(e) => updateField("confirmPassword", e.target.value)} placeholder="Re-enter" autoComplete="new-password" maxLength={128} required className={input} />
                                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="text-[#718096]" aria-label={showConfirmPassword ? "Hide password" : "Show password"}>
                                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Terms */}
                        <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-5 text-[#657084]">
                            <input
                                type="checkbox"
                                checked={form.acceptedTerms}
                                onChange={(e) => updateField("acceptedTerms", e.target.checked)}
                                className="mt-1 accent-brand-navy"
                            />
                            <span>
                                I agree to the{" "}
                                <Link href="/policies/terms" className="font-semibold text-success-green underline">Terms & Conditions</Link>{" "}
                                and{" "}
                                <Link href="/policies/privacy" className="font-semibold text-success-green underline">Privacy Policy</Link>.
                            </span>
                        </label>

                        {error && (
                            <p role="alert" className="rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-600">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading || redirecting}
                            aria-busy={loading || redirecting}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-navy text-xs font-bold text-white transition hover:bg-[#10284b] disabled:cursor-not-allowed disabled:opacity-80"
                        >
                            {(loading || redirecting) && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                            {loading || redirecting ? "Creating account…" : "CREATE ACCOUNT"}
                        </button>
                    </form>

                    {/* Google / Apple sign-up: not set up yet (see the backend .env notes).
                    <div className="my-5 flex items-center gap-4">
                        <div className="h-px flex-1 bg-[#e8ebef]" />
                        <span className="text-[10px] text-[#a0a8b5]">or sign up with</span>
                        <div className="h-px flex-1 bg-[#e8ebef]" />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <button type="button">Continue with Google</button>
                        <button type="button">Continue with Apple</button>
                    </div> */}

                    {/* "Continue as guest" removed. */}

                    <p className="mt-4 text-center text-[11px] text-[#7b8493]">
                        Already have an account?{" "}
                        <Link href={authHref("/user/login", redirectTo)} className="font-bold text-success-green underline underline-offset-2">
                            Log in
                        </Link>
                    </p>

                    <p className="mt-3 flex items-center justify-center gap-2 text-center text-[10px] text-[#9aa2ae]">
                        <Lock size={11} aria-hidden="true" />
                        Your details stay private and secure.
                    </p>
                </div>
            </section>

            {/* RIGHT: BRAND PANEL (logo), same as the login page */}
            <section className="relative hidden h-full overflow-hidden bg-brand-navy px-10 py-6 text-white lg:flex lg:items-center lg:justify-center xl:px-20">
                <div aria-hidden="true" className="absolute left-1/2 top-[34%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.05]" />
                <div aria-hidden="true" className="absolute left-1/2 top-[34%] h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07]" />
                <div aria-hidden="true" className="absolute left-1/2 top-[34%] h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.06] blur-3xl" />

                <div className="relative z-10 flex w-full max-w-[460px] flex-col items-center text-center">
                    <div className="rounded-[26px] bg-white p-5 shadow-[0_24px_60px_rgba(0,0,0,0.35)] ring-1 ring-white/20">
                        <Image
                            src="/images/logo2.webp"
                            alt="Alpha Male: Drive · Stamina · Energy"
                            width={1254}
                            height={1254}
                            priority
                            className="h-[min(26svh,176px)] w-[min(26svh,176px)] object-contain"
                        />
                    </div>

                    <h2 className="mt-6 font-heading text-2xl font-semibold leading-tight xl:text-[1.75rem]">
                        Own your confidence.
                        <br />
                        Own your wellness.
                    </h2>
                    <p className="mt-2 max-w-sm font-body text-xs leading-relaxed text-white/65 xl:text-sm">
                        Products designed around your confidence, comfort and personal wellness.
                    </p>

                    <ul className="mt-6 grid w-full max-w-[400px] grid-cols-3 gap-2.5">
                        {[
                            { icon: Package, text: "Plain packaging" },
                            { icon: CreditCard, text: "Private billing" },
                            { icon: ShieldCheck, text: "Secure account" },
                        ].map(({ icon: Icon, text }) => (
                            <li key={text} className="flex flex-col items-center gap-1.5 rounded-xl bg-white/[0.06] px-2 py-3 ring-1 ring-white/10">
                                <Icon size={16} className="text-[#c2d0df]" aria-hidden="true" />
                                <span className="text-[10px] font-semibold">{text}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>
        </main>
    );
}
