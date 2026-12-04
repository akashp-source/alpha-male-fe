import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

import Navbar from "@/Components/Home/NavBar";
import HelpCenter from "@/Components/Help/HelpCenter";
// import FooterPage from "@/Components/Footer"; (replaced by FooterV2 in app/layout.tsx)

export const metadata: Metadata = pageMetadata({
    title: "Help & Support",
    description:
        "Answers on orders, tracking, discreet delivery, payments, returns and using Alpha Male products, plus ways to reach our team.",
    path: "/help",
});

// Public page: no sign-in required.
export default function HelpPage() {
    return (
        <>
            <Navbar />
            <HelpCenter />
            {/* <FooterPage /> replaced by FooterV2 in app/layout.tsx */}
        </>
    );
}
