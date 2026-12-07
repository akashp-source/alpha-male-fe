
import type { Metadata } from "next";
import { Cinzel, Montserrat } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import ClarityAnalytics from "@/Components/Clarity";
import AttributionCapture from "@/Components/AttributionCapture";
import WhatsAppFloat from "@/Components/WhatsAppFloat";
import FooterV2 from "@/Components/FooterV2";
import GoogleTagManager from "@/Components/GoogleTagManager";
import MetaPixel from "@/Components/MetaPixel";
import TripleWhale from "@/Components/TripleWhale";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  SITE_JSON_LD,
  SITE_KEYWORDS,
  shareImage,
  SITE_NAME,
  SITE_URL,
  jsonLdString,
} from "@/lib/seo";
// Cinzel and Montserrat are variable fonts: one file per font covers every
// weight (listing weights downloaded a separate file for each one).
const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | Alpha Male",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  // Google Search Console ownership. Keep it after verification, or the site
  // becomes unverified.
  verification: {
    google: "bY5zfMTayI-oqwtZim0SNhK_DBI9ef1KBa6iuxgMA9A",
    // Bing Webmaster Tools: Add site -> HTML Meta Tag -> copy the content
    // value into NEXT_PUBLIC_BING_SITE_VERIFICATION. Keep it after verifying.
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
      : {}),
  },
  category: "Health & Wellness",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  openGraph: {
    siteName: SITE_NAME,
    locale: "en_IN",
    type: "website",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [shareImage()],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [shareImage().url],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-IN"
      className={`${cinzel.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-body">
        {/* Organization + WebSite structured data (search engines) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(SITE_JSON_LD) }}
        />
        <ClarityAnalytics />
        {/* Remembers utm_* tags from landing URLs for order attribution */}
        <Suspense fallback={null}>
          <AttributionCapture />
        </Suspense>
        <GoogleTagManager />
        {/* Meta (Facebook) Pixel: PageView on load and on route changes */}
        <Suspense fallback={null}>
          <MetaPixel />
        </Suspense>
        {/* Triple Whale pixel (attribution) */}
        <TripleWhale />
        {children}
        {/* Site footer on every page */}
        <FooterV2 />
        <WhatsAppFloat />
      </body>
    </html>
  );
}
