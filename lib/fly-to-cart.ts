// "Added to cart" animation: a small parcel flies in an arc from where the
// customer clicked to the navbar cart, which then bumps. Called by addToCart
// (lib/cart.ts) after a successful add, so every Add button gets it.
// Skipped with "reduce motion", or when the navbar cart isn't on screen.

let lastPointer: { x: number; y: number; at: number } | null = null;
let lastFlight = 0;

if (typeof window !== "undefined") {
    // Remember the last click/tap: the add finishes after the server replies.
    document.addEventListener(
        "pointerdown",
        (event) => {
            lastPointer = { x: event.clientX, y: event.clientY, at: Date.now() };
        },
        { capture: true, passive: true },
    );
}

// Package icon (lucide "package"), white on navy.
const PARCEL_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/></svg>';

/** Where the add started: the last tap (within 5 s), else the focused button. */
function origin(): { x: number; y: number } | null {
    if (lastPointer && Date.now() - lastPointer.at < 5000) return lastPointer;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
        const rect = active.getBoundingClientRect();
        if (rect.width > 0) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    return null;
}

export function flyToCart() {
    if (typeof window === "undefined" || typeof document.body.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // One flight at a time (bundles add several items in a row).
    const now = Date.now();
    if (now - lastFlight < 500) return;

    const target = Array.from(document.querySelectorAll<HTMLElement>(".nav-cart")).find((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    });
    const start = origin();
    if (!target || !start) return;
    lastFlight = now;

    const end = target.getBoundingClientRect();
    const dx = end.left + end.width / 2 - start.x;
    const dy = end.top + end.height / 2 - start.y;
    // Higher arc for longer trips.
    const lift = Math.min(180, Math.hypot(dx, dy) * 0.25 + 40);

    const parcel = document.createElement("div");
    parcel.setAttribute("aria-hidden", "true");
    parcel.innerHTML = PARCEL_SVG;
    Object.assign(parcel.style, {
        position: "fixed",
        left: `${start.x - 16}px`,
        top: `${start.y - 16}px`,
        width: "32px",
        height: "32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "9px",
        background: "#212e49",
        border: "2px solid #fff",
        boxShadow: "0 8px 20px rgba(33,46,73,0.35)",
        zIndex: "9999",
        pointerEvents: "none",
        willChange: "transform, opacity",
    });
    document.body.appendChild(parcel);

    const flight = parcel.animate(
        [
            { transform: "translate(0, 0) scale(0.4) rotate(0deg)", opacity: 0 },
            { transform: "translate(0, -28px) scale(1.15) rotate(-6deg)", opacity: 1, offset: 0.18 },
            { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - lift}px) scale(1) rotate(-18deg)`, opacity: 1, offset: 0.58 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.35) rotate(-30deg)`, opacity: 0.85 },
        ],
        { duration: 850, easing: "cubic-bezier(0.45, 0.05, 0.4, 1)" },
    );

    const finish = () => {
        parcel.remove();
        // Cart catches it.
        target.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(0.96)" }, { transform: "scale(1)" }],
            { duration: 420, easing: "ease-out" },
        );
    };
    flight.onfinish = finish;
    flight.oncancel = () => parcel.remove();
}
