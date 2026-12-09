"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

/**
 * Forgot password:
 *   1. email -> POST /user/forgot-password/request (6-digit code by email)
 *   2. code + new password -> POST /user/forgot-password/reset
 *   3. done -> log in with the new password
 * The backend gives the same answer whether or not the email is registered.
 */

type Step = "email" | "reset" | "done";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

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

const post = async (path: string, body: unknown) => {
    const response = await fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
};

const inputBox =
    "flex h-10 items-center gap-3 rounded-lg border border-[#dce2ea] bg-[#f5f7fa] px-3 focus-within:border-success-green";
const inputText = "w-full bg-transparent text-xs text-brand-navy outline-none placeholder:text-[#9aa5b5]";
const label = "mb-1.5 block text-[11px] font-semibold text-brand-navy";

export default function ForgotPasswordForm({ initialEmail = "" }: { initialEmail?: string }) {
    const router = useRouter();

    const [step, setStep] = useState<Step>("email");
    const [email, setEmail] = useState(initialEmail);
    const [challengeToken, setChallengeToken] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [resendIn, setResendIn] = useState(0);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const busy = useRef(false);

    // "Resend code" countdown.
    useEffect(() => {
        if (resendIn <= 0) return;
        const timer = window.setTimeout(() => setResendIn((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendIn]);

    const run = async (task: () => Promise<void>) => {
        if (busy.current) return;
        busy.current = true;
        setError("");
        setLoading(true);
        try {
            await task();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
            busy.current = false;
        }
    };

    const sendCode = () =>
        run(async () => {
            const value = email.trim().toLowerCase();
            if (!EMAIL.test(value)) throw new Error("Enter a valid email address.");
            const { response, data } = await post("/user/forgot-password/request", { email: value });
            if (!response.ok) throw new Error(errorMessage(data, "Could not send the code. Please try again."));
            if (!data.challengeToken) throw new Error("Could not send the code. Please try again.");
            setChallengeToken(data.challengeToken);
            setResendIn(data.resendAfter ?? 60);
            setNotice(data.message ?? "");
            setOtp("");
            setStep("reset");
        });

    const resendCode = () => {
        if (resendIn > 0) return;
        run(async () => {
            const { response, data } = await post("/user/forgot-password/resend", { challengeToken });
            if (!response.ok) throw new Error(errorMessage(data, "Could not resend the code."));
            setResendIn(data.resendAfter ?? 60);
            setOtp("");
            setNotice(data.message ?? "A new code was sent.");
        });
    };

    const resetPassword = () =>
        run(async () => {
            if (!/^\d{6}$/.test(otp)) throw new Error("Enter the 6-digit code from the email.");
            if (password.length < MIN_PASSWORD) throw new Error(`Password must be at least ${MIN_PASSWORD} characters long.`);
            if (password.length > MAX_PASSWORD) throw new Error("Password is too long.");
            if (!password.trim()) throw new Error("Password cannot be only spaces.");
            if (password !== confirm) throw new Error("The two passwords don’t match.");

            const { response, data } = await post("/user/forgot-password/reset", { challengeToken, otp, password });
            if (!response.ok) throw new Error(errorMessage(data, "Could not change the password. Please try again."));

            // Every device was logged out; clear this browser's old login too.
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            setPassword("");
            setConfirm("");
            setOtp("");
            setStep("done");
        });

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (step === "email") sendCode();
        else if (step === "reset") resetPassword();
    };

    const changeEmail = () => {
        setStep("email");
        setChallengeToken("");
        setOtp("");
        setNotice("");
        setError("");
    };

    const heading = step === "done" ? "PASSWORD CHANGED" : "RESET YOUR PASSWORD";
    const intro =
        step === "email"
            ? "Enter the email you signed up with. We’ll send you a 6-digit code."
            : step === "reset"
                ? "Enter the code from the email and choose a new password."
                : "You can now log in with your new password. You were logged out on all your other devices.";

    return (
        <main className="flex min-h-[calc(100svh-68px)] items-center justify-center bg-white px-6 py-8 sm:px-12">
            <div className="w-full max-w-[380px]">
                <div className="mb-5 text-center">
                    <Image
                        src="/images/logo2.webp"
                        alt="Alpha Male"
                        width={1254}
                        height={1254}
                        priority
                        className="mx-auto mb-2 h-20 w-20 object-contain sm:h-24 sm:w-24"
                    />
                    <h1 className="font-heading text-xl font-semibold tracking-wide text-brand-navy sm:text-2xl">{heading}</h1>
                    <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-brand-navy-muted">{intro}</p>
                </div>

                {step === "done" ? (
                    <div className="space-y-4">
                        <div className="flex items-start gap-3 rounded-lg bg-success-green/10 px-3 py-3 text-xs text-brand-navy ring-1 ring-success-green/20">
                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success-green" aria-hidden="true" />
                            <p>Your password was changed. We also sent a confirmation to your email.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => router.push("/user/login")}
                            className="flex h-11 w-full items-center justify-center rounded-lg bg-brand-navy text-xs font-bold text-white transition hover:bg-[#10284b]"
                        >
                            Log In
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                        {step === "email" ? (
                            <div>
                                <label htmlFor="reset-email" className={label}>Email</label>
                                <div className={inputBox}>
                                    <Mail size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                    <input
                                        id="reset-email"
                                        type="email"
                                        inputMode="email"
                                        autoComplete="email"
                                        autoFocus
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@example.com"
                                        maxLength={254}
                                        className={inputText}
                                    />
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-start gap-3 rounded-lg bg-success-green/10 px-3 py-3 text-xs text-brand-navy ring-1 ring-success-green/20">
                                    <Mail size={16} className="mt-0.5 shrink-0 text-success-green" aria-hidden="true" />
                                    <p>{notice || "If an account uses this email, we sent a 6-digit code to it."}</p>
                                </div>

                                {/* Hidden username so password managers save the new password for the right account. */}
                                <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />

                                <div>
                                    <label htmlFor="reset-code" className={label}>6-digit code</label>
                                    <input
                                        id="reset-code"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        autoFocus
                                        maxLength={6}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                        placeholder="••••••"
                                        className="h-11 w-full rounded-lg border border-[#dce2ea] bg-[#f5f7fa] px-3 text-center text-lg font-semibold tracking-[0.5em] text-brand-navy outline-none focus:border-success-green"
                                    />
                                    <div className="mt-2 flex items-center justify-between text-[11px]">
                                        <button type="button" onClick={changeEmail} className="font-semibold text-brand-navy-muted underline underline-offset-2 hover:text-brand-navy">
                                            Change email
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

                                <div>
                                    <label htmlFor="reset-password" className={label}>New password</label>
                                    <div className={inputBox}>
                                        <Lock size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                        <input
                                            id="reset-password"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder={`At least ${MIN_PASSWORD} characters`}
                                            maxLength={MAX_PASSWORD}
                                            className={inputText}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((value) => !value)}
                                            className="text-[#718096]"
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="reset-confirm" className={label}>Confirm new password</label>
                                    <div className={inputBox}>
                                        <Lock size={15} className="shrink-0 text-[#718096]" aria-hidden="true" />
                                        <input
                                            id="reset-confirm"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            value={confirm}
                                            onChange={(e) => setConfirm(e.target.value)}
                                            placeholder="Type it again"
                                            maxLength={MAX_PASSWORD}
                                            className={inputText}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {error && (
                            <div role="alert" className="rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-600">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            aria-busy={loading}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-navy text-xs font-bold text-white transition hover:bg-[#10284b] disabled:cursor-not-allowed disabled:opacity-80"
                        >
                            {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                            {loading
                                ? step === "email" ? "Sending code…" : "Saving…"
                                : step === "email" ? "Send code" : "Change password"}
                        </button>
                    </form>
                )}

                <p className="mt-5 text-center text-[11px] text-[#7b8493]">
                    Remembered it?{" "}
                    <Link href="/user/login" className="font-bold text-success-green underline underline-offset-2">
                        Back to log in
                    </Link>
                </p>
            </div>
        </main>
    );
}
