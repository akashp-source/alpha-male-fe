import { ImageResponse } from "next/og";

/**
 * Share image for link previews (WhatsApp, Facebook, LinkedIn, X):
 * 1200×630 PNG, the size and format every platform shows reliably.
 * GET /og               -> brand card
 * GET /og?title=About%20Us -> brand card with the page title
 * Used as the default og:image (lib/seo.ts shareImage) and as the fallback
 * for products, posts and campaigns without their own image.
 */

const NAVY = "#212e49";
const OLYMPUS = "#d5d5d7";
const PALLADIUM = "#b0b1b0";

export function GET(request: Request) {
    const raw = new URL(request.url).searchParams.get("title") ?? "";
    // Plain text only, kept short so it fits on two lines.
    const title = raw.replace(/\s+/g, " ").trim().slice(0, 70);

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "72px 80px",
                    background: `radial-gradient(ellipse at 30% 20%, #2c3b5c 0%, ${NAVY} 70%)`,
                    color: OLYMPUS,
                }}
            >
                <div style={{ display: "flex", flexDirection: "column" }}>
                    <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: 10, color: "#ffffff" }}>ALPHA MALE</div>
                    <div style={{ marginTop: 12, fontSize: 24, letterSpacing: 8, color: PALLADIUM }}>DRIVE · STAMINA · ENERGY</div>
                </div>

                {title ? (
                    <div style={{ display: "flex", fontSize: 60, fontWeight: 700, lineHeight: 1.15, color: "#ffffff", maxWidth: 1000 }}>
                        {title}
                    </div>
                ) : (
                    <div style={{ display: "flex", fontSize: 48, fontWeight: 700, lineHeight: 1.2, color: "#ffffff", maxWidth: 1000 }}>
                        Condoms, lube, delay spray & oral strips
                    </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26, color: OLYMPUS }}>
                    <span>Genuine products · Discreet delivery across India</span>
                    <span style={{ color: "#ffffff", fontWeight: 700 }}>alphamale.co.in</span>
                </div>
            </div>
        ),
        {
            width: 1200,
            height: 630,
            headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" },
        },
    );
}
