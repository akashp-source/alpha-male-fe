import type { Metadata } from "next";
import ForgotPasswordForm from "./ForgotPasswordForm";

export const metadata: Metadata = {
    title: "Reset your password",
    robots: { index: false, follow: false },
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function ForgotPasswordPage({
    searchParams,
}: {
    searchParams: Promise<{ email?: string | string[] }>;
}) {
    // Email typed on the login page (?email=), if any.
    const { email } = await searchParams;
    const typed = typeof email === "string" ? email.trim().slice(0, 254) : "";
    return <ForgotPasswordForm initialEmail={EMAIL.test(typed) ? typed : ""} />;
}
