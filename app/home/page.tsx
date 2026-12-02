import type { Metadata } from "next";

import HomePage from "@/Components/Home/Homepage";
import GuestSignupPopup from "@/Components/user/GuestSignupPopup";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_KEYWORDS, SITE_LOGO } from "@/lib/seo";
// 18+ popup removed from the homepage. To bring it back, restore this import
// and <AgeVerificationPopup /> below (the component is kept).
// import AgeVerificationPopup from "@/Components/user/AgeVerificationPopup";

// Served at "/" (next.config.ts rewrites "/" to this page and redirects
// "/home" to "/"), so "/" is the homepage's canonical URL.
export const metadata: Metadata = {
    title: { absolute: DEFAULT_TITLE },
    description: DEFAULT_DESCRIPTION,
    keywords: SITE_KEYWORDS,
    alternates: { canonical: "/" },
    openGraph: {
        siteName: "Alpha Male",
        locale: "en_IN",
        type: "website",
        url: "/",
        title: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
        images: [{ url: SITE_LOGO, alt: "Alpha Male – men's sexual wellness" }],
    },
};

export default function Home() {
    return (
        <>
            <GuestSignupPopup />
            <HomePage />
            {/* <AgeVerificationPopup /> */}
        </>
    )
}
