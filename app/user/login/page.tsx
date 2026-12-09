
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ShoppingCart,
    Package,
    CreditCard,
    ShieldCheck,
    Smartphone,
    MessageCircle,
    Loader2,
} from "lucide-react";
import { AUTH_EVENT, authHref, getAuthRedirect, getValidToken, useAuthRedirect } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart";

type LoginMode = "password" | "otp";
/** Which code is being entered: "log in with OTP", or 2FA after a password. */
type CodeFlow = "login_phone" | "login_2fa";

const CODE_ENDPOINTS: Record<CodeFlow, { verify: string; resend: string }> = {
    login_phone: { verify: "/user/otp-login/verify", resend: "/user/otp-login/resend" },
    login_2fa: { verify: "/user/verify-otp", resend: "/user/resend-otp" },
};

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

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

export default function LoginPage() {
    const router = useRouter();

    const [mode, setMode] = useState<LoginMode>("password");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [phone, setPhone] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    // Code step (after "Send code", or after a password login with 2FA on).
    const [codeFlow, setCodeFlow] = useState<CodeFlow | null>(null);
    const [challengeToken, setChallengeToken] = useState("");
    const [sentTo, setSentTo] = useState("");
    const [resendIn, setResendIn] = useState(0);
    const [notice, setNotice] = useState("");
    // Logged in, homepage opening: keep the loader up (no second click).
    const [redirecting, setRedirecting] = useState(false);
    // Blocks a second request while one is running (state updates aren't instant).
    const busy = useRef(false);
    const redirectingRef = useRef(false);

    // Page to open after login: "?redirect=" (e.g. /checkout), else the homepage.
    const redirectTo = useAuthRedirect();

    // Load that page in the background so the jump after login is quick.
    useEffect(() => {
        router.prefetch(redirectTo);
    }, [router, redirectTo]);

    // "Resend code" countdown.
    useEffect(() => {
        if (resendIn <= 0) return;
        const timer = window.setTimeout(() => setResendIn((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendIn]);

    // The homepage offer popup sends visitors here with their entered mobile.
    useEffect(() => {
        const mobile = new URLSearchParams(window.location.search).get("mobile") ?? "";
        if (/^[6-9]\d{9}$/.test(mobile)) {
            setEmail(mobile);
            setPhone(mobile);
        }
    }, []);

    // Redirect already authenticated users
    useEffect(() => {
        // Only a login that hasn't expired (an expired one is cleared).
        if (getValidToken()) {
            router.replace(getAuthRedirect());
        }
    }, [router]);

    /**
     * Saves the login like before, tells the navbar, moves the guest cart
     * into the account, then opens "?redirect=" (e.g. back to checkout) or home.
     */
    const finishLogin = async (data: { accessToken?: string; user?: unknown }) => {
        if (!data.accessToken) throw new Error("No access token received from server.");
        localStorage.setItem("token", data.accessToken);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
        window.dispatchEvent(new Event(AUTH_EVENT));
        redirectingRef.current = true;
        setRedirecting(true);
        // Before leaving, so checkout opens with the merged cart.
        await mergeGuestCart();
        router.replace(getAuthRedirect());
    };

    const startCodeStep = (flow: CodeFlow, data: { challengeToken?: string; sentTo?: string; resendAfter?: number; message?: string }) => {
        if (!data.challengeToken) throw new Error("Could not start the code step. Please try again.");
        setCodeFlow(flow);
        setChallengeToken(data.challengeToken);
        setSentTo(data.sentTo ?? "");
        setResendIn(data.resendAfter ?? 60);
        setOtp("");
        setNotice(data.message ?? "");
    };

    const leaveCodeStep = () => {
        setCodeFlow(null);
        setChallengeToken("");
        setOtp("");
        setNotice("");
        setError("");
    };

    const post = async (path: string, body: unknown) => {
        const response = await fetch(`${API_URL}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        const data = await response.json().catch(() => ({}));
        return { response, data };
    };

    const run = async (task: () => Promise<void>) => {
        if (busy.current || redirecting) return;
        busy.current = true;
        setError("");
        setLoading(true);
        try {
            await task();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        } finally {
            // After a successful login the loader stays until the homepage opens.
            if (!redirectingRef.current) {
                setLoading(false);
                busy.current = false;
            }
        }
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        // Code step: verify the 6-digit code.
        if (codeFlow) {
            return run(async () => {
                if (!/^\d{6}$/.test(otp)) throw new Error("Enter the 6-digit code.");
                const { response, data } = await post(CODE_ENDPOINTS[codeFlow].verify, { challengeToken, otp });
                if (!response.ok) throw new Error(errorMessage(data, "Incorrect code. Please try again."));
                await finishLogin(data);
            });
        }

        // Log in with OTP, step 1: send the code on WhatsApp.
        if (mode === "otp") {
            return run(async () => {
                const digits = phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
                if (!/^[6-9]\d{9}$/.test(digits)) throw new Error("Enter a valid 10-digit mobile number.");
                const { response, data } = await post("/user/otp-login/request", { phone: digits });
                if (!response.ok) throw new Error(errorMessage(data, "Could not send the code. Please try again."));
                startCodeStep("login_phone", data);
            });
        }

        // Email / mobile + password.
        return run(async () => {
            const { response, data } = await post("/user/login", { email: email.trim(), password });
            if (!response.ok) throw new Error(errorMessage(data, "Invalid email or password."));
            // Two-step login on: a code was sent on WhatsApp.
            if (data.requiresOtp) {
                startCodeStep("login_2fa", data);
                return;
            }
            await finishLogin(data);
        });
    };

    const resendCode = () => {
        if (!codeFlow || resendIn > 0) return;
        run(async () => {
            const { response, data } = await post(CODE_ENDPOINTS[codeFlow].resend, { challengeToken });
            if (!response.ok) throw new Error(errorMessage(data, "Could not resend the code."));
            setResendIn(data.resendAfter ?? 60);
            setOtp("");
            setNotice(data.message ?? "A new code was sent.");
        });
    };

    // OAuth placeholders
    const handleGoogleLogin = () => {
        setError("Google login integration is not configured yet.");
    };

    const handleAppleLogin = () => {
        setError("Apple login integration is not configured yet.");
    };

    return (
        <main className="min-h-[calc(100svh-68px)] bg-brand-navy lg:grid lg:h-[calc(100svh-68px)] lg:min-h-0 lg:grid-cols-2 lg:overflow-hidden">
            {(redirecting || (loading && codeFlow)) && (
                <div role="status" aria-live="polite" className="fixed inset-0 z-[100] flex items-center justify-center bg-white/70 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 shadow-[0_20px_50px_rgba(33,46,73,0.18)] ring-1 ring-brand-navy/5">
                        <Loader2 size={30} className="animate-spin text-brand-navy" aria-hidden="true" />
                        <p className="font-body text-sm font-semibold text-brand-navy">
                            {redirecting ? "Logging you in…" : "Verifying your code…"}
                        </p>
                    </div>
                </div>
            )}
            {/* LEFT: LOGIN SECTION */}
            <section className="flex min-h-[calc(100svh-68px)] flex-col bg-white px-6 py-4 sm:px-12 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:px-16 lg:py-4 xl:px-24">
                {/* Logo */}
                {/* <Link href="/" className="flex w-fit items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-navy text-white">
                        <ShieldCheck size={19} />
                    </div>

                    <span className="font-heading text-sm font-bold tracking-[0.12em] text-brand-navy">
                        ALPHA MALE
                    </span>
                </Link> */}

                <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-4 sm:py-6 lg:py-4">
                    <div className="mb-5 max-lg:text-center">
                        {/* Phones: the logo (it already says ALPHA MALE · Drive · Stamina · Energy) */}
                        <Image
                            src="/images/logo2.webp"
                            alt="Alpha Male"
                            width={1254}
                            height={1254}
                            priority
                            className="mx-auto mb-2 h-20 w-20 object-contain sm:h-24 sm:w-24 lg:hidden"
                        />
                        {/* Desktop: wordmark (the logo is in the right panel) */}
                        <span className="font-heading text-2xl font-bold tracking-[0.12em] text-brand-navy max-lg:hidden">
                            ALPHA MALE
                        </span>
                        <p className="mb-1.5 text-[8px] font-semibold uppercase tracking-[0.25em] text-success-green max-lg:hidden">
                            Drive · Stamina · Energy
                        </p>

                        <h1 className="font-heading text-xl font-semibold tracking-wide text-brand-navy sm:text-2xl">
                            WELCOME BACK
                        </h1>

                        <p className="mt-1 max-w-xs text-xs leading-5 text-brand-navy-muted max-lg:mx-auto">
                            Log in to track orders, reorder favourites and check out faster.
                        </p>
                    </div>

                    {/* Login mode tabs (hidden while entering a code) */}
                    {!codeFlow && (
                        <div className="mb-4 grid grid-cols-2 rounded-lg bg-pale-gray p-1" role="tablist" aria-label="Log in with">
                            {([
                                { value: "password", label: "Password" },
                                { value: "otp", label: "WhatsApp OTP" },
                            ] as const).map((tab) => (
                                <button
                                    key={tab.value}
                                    type="button"
                                    role="tab"
                                    aria-selected={mode === tab.value}
                                    onClick={() => {
                                        setMode(tab.value);
                                        setError("");
                                    }}
                                    className={`rounded-md py-2 text-xs font-semibold transition ${mode === tab.value ? "bg-brand-navy text-white shadow-sm" : "text-brand-navy hover:bg-white/60"}`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                        {codeFlow ? (
                            /* Code step */
                            <div>
                                <div className="mb-4 flex items-start gap-3 rounded-lg bg-success-green/10 px-3 py-3 text-xs text-brand-navy ring-1 ring-success-green/20">
                                    <MessageCircle size={16} className="mt-0.5 shrink-0 text-success-green" aria-hidden="true" />
                                    <p>
                                        {notice || `We sent a 6-digit code on WhatsApp${sentTo ? ` to ${sentTo}` : ""}.`}
                                        {codeFlow === "login_2fa" && " Two-step login is on for your account."}
                                    </p>
                                </div>

                                <label htmlFor="login-code" className="mb-1.5 block text-[11px] font-semibold text-brand-navy">
                                    6-digit code
                                </label>
                                <input
                                    id="login-code"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    autoFocus
                                    maxLength={6}
                                    value={otp}
                                    readOnly={loading || redirecting}
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                    placeholder="••••••"
                                    className="h-11 w-full rounded-lg border border-[#dce2ea] bg-[#f5f7fa] px-3 text-center text-lg font-semibold tracking-[0.5em] text-brand-navy outline-none focus:border-success-green"
                                />

                                <div className="mt-3 flex items-center justify-between text-[11px]">
                                    <button type="button" onClick={leaveCodeStep} className="font-semibold text-brand-navy-muted underline underline-offset-2 hover:text-brand-navy">
                                        {codeFlow === "login_phone" ? "Change number" : "Back"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={resendCode}
                                        disabled={resendIn > 0 || loading}
                                        className="font-semibold text-success-green underline underline-offset-2 disabled:cursor-not-allowed disabled:text-[#a0a8b5] disabled:no-underline"
                                    >
                                        {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
                                    </button>
                                </div>
                            </div>
                        ) : mode === "otp" ? (
                            /* Log in with OTP: mobile number */
                            <div>
                                <label htmlFor="login-phone" className="mb-1.5 block text-[11px] font-semibold text-brand-navy">
                                    Mobile number
                                </label>
                                <div className="flex h-10 items-center gap-3 rounded-lg border border-[#dce2ea] bg-[#f5f7fa] px-3 focus-within:border-success-green">
                                    <Smartphone size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                    <span className="text-xs font-semibold text-brand-navy">+91</span>
                                    <input
                                        id="login-phone"
                                        type="tel"
                                        inputMode="numeric"
                                        autoComplete="tel-national"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value.replace(/[^\d\s+]/g, "").slice(0, 14))}
                                        placeholder="98765 43210"
                                        className="w-full bg-transparent text-xs text-brand-navy outline-none placeholder:text-[#9aa5b5]"
                                    />
                                </div>
                                <p className="mt-2 text-[11px] text-brand-navy-muted">We&apos;ll send a 6-digit login code on WhatsApp.</p>
                            </div>
                        ) : (
                            <>
                                {/* Email */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold text-brand-navy">
                                        Email or mobile number
                                    </label>

                                    <div className="flex h-10 items-center gap-3 rounded-lg border border-[#dce2ea] bg-[#f5f7fa] px-3 focus-within:border-success-green">
                                        <Mail size={15} className="shrink-0 text-[#718096]" />

                                        <input
                                            type="text"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="you@example.com"
                                            required
                                            autoComplete="username"
                                            className="w-full bg-transparent text-xs text-brand-navy outline-none placeholder:text-[#9aa5b5]"
                                        />
                                    </div>
                                </div>

                                {/* Password */}
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-semibold text-brand-navy">
                                        Password
                                    </label>

                                    <div className="flex h-10 items-center gap-3 rounded-lg border border-[#dce2ea] bg-[#f5f7fa] px-3 focus-within:border-success-green">
                                        <Lock size={15} className="shrink-0 text-[#718096]" />

                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Enter your password"
                                            required
                                            autoComplete="current-password"
                                            className="w-full bg-transparent text-xs text-brand-navy outline-none placeholder:text-[#9aa5b5]"
                                        />

                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="text-[#718096]"
                                            aria-label="Toggle password visibility"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Remember / Forgot */}
                                <div className="flex items-center justify-between gap-3 text-[11px]">
                                    <label className="flex cursor-pointer items-center gap-2 text-brand-navy-muted">
                                        <input
                                            type="checkbox"
                                            checked={rememberMe}
                                            onChange={(e) => setRememberMe(e.target.checked)}
                                            className="accent-brand-navy"
                                        />
                                        Keep me logged in
                                    </label>

                                    <Link
                                        href={email.includes("@") ? `/user/forgot-password?email=${encodeURIComponent(email.trim())}` : "/user/forgot-password"}
                                        className="font-semibold text-success-green underline underline-offset-2"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                            </>
                        )}

                        {/* Error */}
                        {error && (
                            <div role="alert" className="rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-600">
                                {error}
                            </div>
                        )}

                        {/* Main button */}
                        <button
                            type="submit"
                            disabled={loading || redirecting}
                            aria-busy={loading || redirecting}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-navy text-xs font-bold text-white transition hover:bg-[#10284b] disabled:cursor-not-allowed disabled:opacity-80"
                        >
                            {(loading || redirecting) && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                            {redirecting
                                ? "Logging you in…"
                                : loading
                                ? codeFlow
                                    ? "Verifying code…"
                                    : mode === "otp"
                                        ? "Sending code…"
                                        : "Please wait…"
                                : codeFlow
                                    ? "Verify & Log In"
                                    : mode === "otp"
                                        ? "Send code on WhatsApp"
                                        : "Log In"}
                        </button>
                    </form>


                    {/* GOOGLE & APPLE SIGN IN */}
                    {/* <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                       
                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#9aa5b5] text-xs font-semibold text-brand-navy transition hover:border-brand-navy hover:bg-[#f7f8fa]"
                        >
                            <svg
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path
                                    fill="#EA4335"
                                    d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.2 0-.6-.1-1.1-.2-1.6H12z"
                                />
                                <path
                                    fill="#4285F4"
                                    d="M21 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.3-1.1 2.4-2.3 3.1l3.1 2.4c1.8-1.7 2.7-4.2 2.7-7.8z"
                                />
                                <path
                                    fill="#FBBC05"
                                    d="M6.4 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L3.2 7.3C2.5 8.7 2.1 10.3 2.1 12s.4 3.3 1.1 4.7l3.2-2.4z"
                                />
                                <path
                                    fill="#34A853"
                                    d="M12 21.5c2.6 0 4.8-.9 6.3-2.4l-3.1-2.4c-.8.6-1.9 1-3.2 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.4c1.6 3.2 4.9 5.4 8.6 5.4z"
                                />
                            </svg>
                            Continue with Google
                        </button>

                      
                        <button
                            type="button"
                            onClick={handleAppleLogin}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-black text-xs font-semibold text-white transition hover:bg-[#1f1f1f]"
                        >
                            <svg
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.97-3.46-1.07-1.57-2.74-1.78-3.33-1.8-1.42-.14-2.77.83-3.49.83-.72 0-1.83-.81-3.01-.79-1.55.02-2.98.9-3.78 2.29-1.61 2.8-.41 6.94 1.16 9.21.77 1.11 1.68 2.36 2.88 2.31 1.16-.05 1.59-.75 2.99-.75 1.39 0 1.79.75 3.01.73 1.24-.02 2.03-1.13 2.79-2.25.88-1.29 1.24-2.53 1.26-2.6-.03-.01-2.42-.93-2.45-3.72zM14.08 5.85c.64-.77 1.07-1.84.95-2.91-.92.04-2.03.61-2.69 1.38-.59.68-1.11 1.77-.97 2.82 1.03.08 2.07-.52 2.71-1.29z" />
                            </svg>
                            Continue with Apple
                        </button>
                    </div> */}

                    {/* Guest */}
                    {/* <Link
                        href="/"
                        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#9aa5b5] text-xs font-semibold text-brand-navy transition hover:border-brand-navy hover:bg-[#f7f8fa]"
                    >
                        <ShoppingCart size={14} />
                        Continue as guest
                    </Link> */}

                    {/* Register */}
                    <p className="mt-5 text-center text-[11px] text-[#7b8493]">
                        New to Alpha Male?{" "}
                        <Link
                            href={authHref("/user/register", redirectTo)}
                            className="font-bold text-success-green underline underline-offset-2"
                        >
                            Create an account
                        </Link>
                    </p>

                    {/* Privacy */}
                    <p className="mt-3 flex items-center justify-center gap-2 text-center text-[10px] text-[#9aa2ae]">
                        <Lock size={11} />
                        Your details stay private. We never share your purchase history.
                    </p>
                </div>
            </section>

            {/* RIGHT: DESKTOP BRAND PANEL (logo) */}
            <section className="relative hidden h-full overflow-hidden bg-brand-navy px-10 py-6 text-white lg:flex lg:items-center lg:justify-center xl:px-20">
                {/* Soft rings + glow behind the logo */}
                <div aria-hidden="true" className="absolute left-1/2 top-[34%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.05]" />
                <div aria-hidden="true" className="absolute left-1/2 top-[34%] h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07]" />
                <div aria-hidden="true" className="absolute left-1/2 top-[34%] h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.06] blur-3xl" />

                <div className="relative z-10 flex w-full max-w-[460px] flex-col items-center text-center">
                    {/* Logo on a white tile (the logo is navy) */}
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
                        Your wellness,
                        <br />
                        delivered discreetly.
                    </h2>
                    <p className="mt-2 max-w-sm font-body text-xs leading-relaxed text-white/65 xl:text-sm">
                        Track orders, reorder favourites and check out faster.
                    </p>

                    <ul className="mt-6 grid w-full max-w-[400px] grid-cols-3 gap-2.5">
                        {[
                            { icon: Package, label: "Plain packaging" },
                            { icon: CreditCard, label: "Private billing" },
                            { icon: ShieldCheck, label: "Secure login" },
                        ].map(({ icon: Icon, label }) => (
                            <li key={label} className="flex flex-col items-center gap-1.5 rounded-xl bg-white/[0.06] px-2 py-3 ring-1 ring-white/10">
                                <Icon size={16} className="text-[#c2d0df]" aria-hidden="true" />
                                <span className="text-[10px] font-semibold">{label}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* (Old phone brand header removed: it sat on top of the page at the
                top, overlapping the header and cutting off the artwork. The logo
                is now at the top of the form on phones.) */}
        </main>
    );
}
