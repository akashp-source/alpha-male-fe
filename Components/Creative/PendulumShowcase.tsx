"use client";

/* eslint-disable @next/next/no-img-element */

/**
 * Pendulum showcase: a full-screen section split by a swinging pendulum.
 *
 * The wire hangs from a fixed pivot at the top centre and keeps swinging
 * (rope physics in ./pendulum-rope.ts: gravity, rope tension, inertia, air
 * drag). It can drop in from the pivot when the section first comes into view
 * (the slack rope curves behind the falling weight, then snaps taut), swings,
 * slows down and comes to rest. Visitors can grab the weight, pull it either
 * way and let go or throw it: the release position and speed set the new swing. The rope (with its
 * curve) is the divider between two independent sides: when it swings left the right
 * side takes more of the screen, and the other way round. Each side's
 * background, product image and text are clipped to its own area with
 * clip-path polygons traced along the rope every frame, so nothing
 * is ever stretched.
 *
 * Fields, limits and validation: ./pendulum-showcase-config.ts.
 *
 * Used by campaign sections ("pendulum_showcase") and blog blocks
 * ("pendulum_showcase"). The SAME file lives in
 *   alpha-male-fe/Components/Creative/PendulumShowcase.tsx
 *   alphamale-admin-fe/Components/Creative/PendulumShowcase.tsx (admin preview)
 * Keep both copies identical. The backend validates the same fields in
 * alpha-male-backend/src/common/pendulum-showcase.ts.
 *
 * All content comes from the section/block data. Sized from its own box
 * (container queries + ResizeObserver), so the admin's scaled preview matches
 * the site. No animation library: one rAF loop, paused offscreen, stopped once
 * the weight is at rest, cleaned up on unmount, static for prefers-reduced-motion.
 */

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode, type RefObject } from "react";

import {
    normalizePendulumShowcase,
    pendulumSideHasContent,
    type PendulumSide,
    type PendulumSideKey,
} from "./pendulum-showcase-config";
import { RopePendulum, tossSpeedFor, type RopeOptions } from "./pendulum-rope";

/* ------------------------------------------------------------------ */
/* Motion                                                              */
/* ------------------------------------------------------------------ */

/** Swing period (seconds) at speed 100%. */
const BASE_PERIOD = 3.8;
/** Gap between the bottom of the weight and the bottom of the section (share of its height). */
const BOTTOM_GAP = 0.05;
/** Physics step: fixed, so the motion is the same at 60 and 120 Hz. */
const STEP = 1 / 240;
/** Below this container width the section uses the narrow (phone) layout. */
const COMPACT_WIDTH = 720;
/** Air drag on the weight (1/s at speed 100%): each swing is ~10% smaller than the last. */
const BOB_DRAG = 0.2;
/** Extra drag at speed (per rope length per second): hard throws lose their surplus sooner. */
const BOB_AIR_DRAG = 0.12;
/** Rope wobble dies out at this rate (1/s). */
const ROPE_DAMPING = 4;
/** Pointer movement over this window (ms) sets the throw velocity. */
const THROW_WINDOW = 120;
/** Fastest throw (in rope lengths per second). */
const MAX_THROW = 6;

type MotionConfig = { swingAngle: number; speed: number; bobSize: number; dropIn: boolean; grabbable: boolean };

function usePendulum(rootRef: RefObject<HTMLElement | null>, cfg: MotionConfig) {
    const { swingAngle, speed, bobSize, dropIn, grabbable } = cfg;

    useEffect(() => {
        const root = rootRef.current;
        const bob = root?.querySelector<HTMLElement>(".pdl-bob");
        const svg = root?.querySelector<SVGSVGElement>(".pdl-rope");
        const paths = svg ? Array.from(svg.querySelectorAll<SVGPathElement>("path")) : [];
        if (!root || !bob || !svg || paths.length < 3) return;
        const [shadowPath, wirePath, seamPath] = paths;

        const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const period = BASE_PERIOD / (speed / 100);
        const firstAngle = (swingAngle * Math.PI) / 180;
        const radius = bobSize / 2;

        let rope: RopePendulum | null = null;
        let width = 0;
        let height = 0;
        let compact = false;
        let started = false;
        let running = false;
        let resting = false;
        let inView = false;
        let wellInView = false;
        let focusInside = false;
        let pointerId = -1;
        let samples: { t: number; x: number; y: number }[] = [];
        let raf = 0;
        let last = 0;
        let acc = 0;
        let active = "";

        // The rope always reaches down so the weight hangs just above the bottom edge.
        const ropeLength = () => Math.max(radius * 2, height * (1 - BOTTOM_GAP) - radius);
        const options = (): RopeOptions => {
            const length = ropeLength();
            return {
                width,
                height,
                length,
                gravity: length * ((2 * Math.PI) / period) ** 2,
                bobRadius: radius,
                bobDrag: BOB_DRAG * (speed / 100),
                bobAirDrag: (BOB_AIR_DRAG * (speed / 100)) / length,
                ropeDamping: ROPE_DAMPING * (speed / 100),
            };
        };
        /** First swing: as set, but no wider than the screen allows (phones). */
        const startAngle = () => {
            const length = ropeLength();
            const room = Math.asin(Math.min(1, Math.max(0, width / 2 - radius - 8) / length));
            return Math.min(firstAngle, room * 0.9);
        };

        const f = (n: number) => Math.round(n * 10) / 10;

        const draw = () => {
            if (!rope || !width || !height) return;
            const { x, y, count } = rope;
            const bx = f(x[count - 1]);
            const by = f(y[count - 1]);
            // Both masks follow the rope itself (with its curve), then drop straight
            // down from the weight to the bottom edge. 0.5px overlap: no hairline.
            let left = "polygon(0px 0px";
            let right = "polygon(";
            let wire = `M${f(x[0])} ${f(y[0])}`;
            for (let i = 0; i < count; i++) {
                const px = x[i];
                const py = f(y[i]);
                left += `, ${f(px + 0.5)}px ${py}px`;
                right += `${i ? ", " : ""}${f(px - 0.5)}px ${py}px`;
                if (i > 0 && i < count - 1) {
                    // Smooth curve through the rope points (midpoint quadratic segments).
                    wire += ` Q${f(px)} ${py} ${f((px + x[i + 1]) / 2)} ${f((y[i] + y[i + 1]) / 2)}`;
                }
            }
            wire += ` L${bx} ${by}`;
            left += `, ${f(bx + 0.5)}px ${f(height)}px, 0px ${f(height)}px)`;
            right += `, ${f(bx - 0.5)}px ${f(height)}px, ${f(width)}px ${f(height)}px, ${f(width)}px 0px)`;
            root.style.setProperty("--pl-cl", left);
            root.style.setProperty("--pl-cr", right);
            root.style.setProperty("--pl-rot", `${-rope.angle}rad`);
            wirePath.setAttribute("d", wire);
            shadowPath.setAttribute("d", wire);
            seamPath.setAttribute("d", `M${bx} ${by} V${f(height)}`);
            // The weight turns with the end of the rope it hangs from.
            const tilt = -Math.atan2(x[count - 1] - x[count - 2], y[count - 1] - y[count - 2] || 1e-6);
            bob.style.transform = `translate3d(${bx}px, ${by}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(4)}rad)`;

            if (compact && !focusInside && active !== "both") {
                // Narrow screens: the larger side's text shows (and stays when it comes to rest).
                const angle = rope.angle;
                const next = angle > 0.02 ? "left" : angle < -0.02 ? "right" : active || "left";
                if (next !== active) {
                    active = next;
                    root.dataset.active = next;
                }
            }
        };

        const tick = (now: number) => {
            if (!running || !rope) return;
            acc += Math.min((now - last) / 1000, 1 / 20);
            last = now;
            while (acc >= STEP) {
                rope.step(STEP);
                acc -= STEP;
            }
            draw();
            if (rope.isAtRest(STEP)) {
                // Air resistance has brought it to a stop: nothing left to animate.
                resting = true;
                root.dataset.settled = "true";
                stopLoop();
                return;
            }
            raf = requestAnimationFrame(tick);
        };

        const canRun = () =>
            !reduceQuery.matches &&
            !!rope &&
            (!!rope.held || (inView && !document.hidden && !focusInside)) &&
            (started || !dropIn || wellInView);

        const start = () => {
            if (!rope) return;
            started = true;
            const angle = startAngle();
            if (dropIn) {
                // Thrown out from the pivot: the slack rope trails and curves behind the
                // weight as it falls, then snaps taut and the swing takes over.
                rope.coil(tossSpeedFor(angle, options()), STEP);
                delete root.dataset.drop;
            } else {
                // From the centre at full swing speed: no jump from the server-rendered split.
                const o = options();
                rope.hangStraight(0, Math.sqrt(2 * o.gravity * o.length * (1 - Math.cos(angle))), STEP);
            }
        };

        const stopLoop = () => {
            running = false;
            cancelAnimationFrame(raf);
        };

        const play = () => {
            if (running || resting || !canRun()) return;
            if (!started) start();
            running = true;
            last = performance.now();
            acc = 0;
            raf = requestAnimationFrame(tick);
        };

        const pause = () => {
            if (rope?.held) return;
            stopLoop();
        };

        const wake = () => {
            resting = false;
            delete root.dataset.settled;
            play();
        };

        const applyStill = () => {
            // Reduced motion: a still, gently tilted rope (CSS stacks the sides on phones).
            if (rope?.held) rope.held = false;
            pointerId = -1;
            delete root.dataset.dragging;
            stopLoop();
            started = false;
            resting = false;
            delete root.dataset.drop;
            rope?.hangStraight(compact ? 0 : startAngle() * 0.45, 0, STEP);
            root.dataset.active = "both";
            active = "both";
            draw();
        };

        const measure = () => {
            const nextWidth = root.clientWidth;
            const nextHeight = root.clientHeight;
            if (!nextWidth || !nextHeight) return;
            const first = !rope;
            width = nextWidth;
            height = nextHeight;
            svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
            const wasCompact = compact;
            compact = width < COMPACT_WIDTH;
            root.dataset.compact = compact ? "true" : "false";
            if (wasCompact && !compact) {
                delete root.dataset.active;
                active = "";
            }
            const o = options();
            if (first) {
                rope = new RopePendulum(o);
                rope.hangStraight(0, 0, STEP);
                bob.style.left = "0";
                bob.style.top = "0";
            } else rope!.resize(o.width, o.height, o.length, o.bobRadius);
            if (reduceQuery.matches) applyStill();
            else {
                if (!started && dropIn) {
                    // Waiting to drop: keep the server-rendered look (rope hidden by CSS).
                    rope!.hangStraight(0, 0, STEP);
                }
                draw();
                if (resting) wake();
                else play();
            }
        };

        /* Grab, pull, release, throw ------------------------------------ */

        const local = (event: PointerEvent) => {
            // Works in the admin's scaled preview too: rect is scaled, width/height aren't.
            const rect = root.getBoundingClientRect();
            const x = ((event.clientX - rect.left) * width) / (rect.width || 1);
            const y = ((event.clientY - rect.top) * height) / (rect.height || 1);
            return {
                x: Math.min(width - radius, Math.max(radius, x)),
                y: Math.min(height - radius, Math.max(radius, y)),
            };
        };

        const endDrag = (event?: PointerEvent) => {
            if (!rope?.held) return;
            let vx = 0;
            let vy = 0;
            if (event) {
                const now = performance.now();
                const p = local(event);
                const recent = samples.filter((s) => now - s.t <= THROW_WINDOW);
                const from = recent[0];
                if (from) {
                    // Throw: the hand's velocity over the last moments carries into the swing
                    // (at least one frame of time, so a very quick flick isn't lost or infinite).
                    const span = Math.max(16, now - from.t);
                    vx = ((p.x - from.x) * 1000) / span;
                    vy = ((p.y - from.y) * 1000) / span;
                    const fastest = MAX_THROW * rope.length;
                    const v = Math.hypot(vx, vy);
                    if (v > fastest) {
                        vx *= fastest / v;
                        vy *= fastest / v;
                    }
                }
            }
            rope.release(vx, vy, STEP);
            samples = [];
            delete root.dataset.dragging;
            if (pointerId !== -1 && bob.hasPointerCapture(pointerId)) bob.releasePointerCapture(pointerId);
            pointerId = -1;
            if (!canRun()) pause();
        };

        const onPointerDown = (event: PointerEvent) => {
            if (!grabbable || !rope || rope.held || reduceQuery.matches || !started) return;
            if (event.pointerType === "mouse" && event.button !== 0) return;
            event.preventDefault();
            pointerId = event.pointerId;
            bob.setPointerCapture(event.pointerId);
            root.dataset.dragging = "true";
            const p = local(event);
            samples = [{ t: performance.now(), ...p }];
            rope.hold(p.x, p.y);
            wake();
        };
        const onPointerMove = (event: PointerEvent) => {
            if (!rope?.held || event.pointerId !== pointerId) return;
            const p = local(event);
            const now = performance.now();
            samples.push({ t: now, ...p });
            if (samples.length > 24) samples = samples.filter((s) => now - s.t <= THROW_WINDOW * 2);
            rope.hold(p.x, p.y);
        };
        const onPointerUp = (event: PointerEvent) => {
            if (event.pointerId === pointerId) endDrag(event);
        };
        const onLostCapture = (event: PointerEvent) => {
            if (event.pointerId === pointerId) endDrag();
        };

        /* Lifecycle ----------------------------------------------------- */

        const resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(root);

        const intersectionObserver = new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting;
                // The drop waits until a good part of the section is on screen, so it's seen.
                wellInView = entry.intersectionRatio >= 0.35 || entry.intersectionRect.height >= window.innerHeight * 0.6;
                if (inView) play();
                else pause();
            },
            { threshold: [0, 0.15, 0.35, 0.6] },
        );
        intersectionObserver.observe(root);

        const onVisibility = () => {
            if (document.hidden) {
                endDrag();
                pause();
            } else play();
        };
        const onReduceChange = () => {
            if (reduceQuery.matches) {
                applyStill();
                return;
            }
            delete root.dataset.active;
            active = "";
            play();
        };

        // Keyboard users: stop while a link is focused and show that side's text.
        const onFocusIn = (event: FocusEvent) => {
            const sideEl = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-pl-side]");
            if (!sideEl) return;
            focusInside = true;
            pause();
            if (!compact || reduceQuery.matches) return;
            const side = sideEl.dataset.plSide;
            if (side === "left" || side === "right") {
                root.dataset.active = side;
                active = side;
            }
        };
        const onFocusOut = (event: FocusEvent) => {
            const next = event.relatedTarget instanceof HTMLElement ? event.relatedTarget.closest("[data-pl-side]") : null;
            if (next && root.contains(next)) return;
            if (!focusInside) return;
            focusInside = false;
            play();
        };

        if (grabbable) root.dataset.grab = "true";
        document.addEventListener("visibilitychange", onVisibility);
        reduceQuery.addEventListener("change", onReduceChange);
        root.addEventListener("focusin", onFocusIn);
        root.addEventListener("focusout", onFocusOut);
        bob.addEventListener("pointerdown", onPointerDown);
        bob.addEventListener("pointermove", onPointerMove);
        bob.addEventListener("pointerup", onPointerUp);
        bob.addEventListener("pointercancel", onLostCapture);
        bob.addEventListener("lostpointercapture", onLostCapture);

        return () => {
            if (rope) rope.held = false;
            stopLoop();
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            document.removeEventListener("visibilitychange", onVisibility);
            reduceQuery.removeEventListener("change", onReduceChange);
            root.removeEventListener("focusin", onFocusIn);
            root.removeEventListener("focusout", onFocusOut);
            bob.removeEventListener("pointerdown", onPointerDown);
            bob.removeEventListener("pointermove", onPointerMove);
            bob.removeEventListener("pointerup", onPointerUp);
            bob.removeEventListener("pointercancel", onLostCapture);
            bob.removeEventListener("lostpointercapture", onLostCapture);
            bob.style.removeProperty("transform");
            bob.style.removeProperty("left");
            bob.style.removeProperty("top");
            delete root.dataset.grab;
            delete root.dataset.dragging;
            delete root.dataset.settled;
        };
    }, [rootRef, swingAngle, speed, bobSize, dropIn, grabbable]);
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const HEADING_FONT = "var(--font-cinzel, Cinzel), Georgia, serif";
const BODY_FONT = "var(--font-montserrat, Montserrat), Arial, sans-serif";

export type PendulumShowcaseProps = {
    /** Raw section/block data (validated here). */
    data: Record<string, unknown> | null | undefined;
    /** Link component (next/link on the storefront); defaults to <a>. */
    LinkComponent?: ElementType;
    /** Admin preview: shows a hint instead of nothing when the section is empty. */
    preview?: boolean;
};

export default function PendulumShowcase({ data, LinkComponent = "a", preview = false }: PendulumShowcaseProps) {
    const cfg = normalizePendulumShowcase(data);
    const rootRef = useRef<HTMLElement>(null);

    usePendulum(rootRef, cfg);

    const hasLeft = pendulumSideHasContent(cfg.left);
    const hasRight = pendulumSideHasContent(cfg.right);

    if (!hasLeft && !hasRight) {
        if (!preview) return null;
        return (
            <div style={{ padding: 48, textAlign: "center", fontFamily: BODY_FONT, color: "#4a5568", border: "2px dashed #d5d5d7", margin: 24 }}>
                Pendulum showcase: add a heading or image for the left and right sides.
            </div>
        );
    }

    const label = [cfg.left.heading, cfg.right.heading].filter(Boolean).join(" / ") || "Showcase";

    const rootStyle = {
        "--pl-cl": "polygon(0 0, 50% 0, 50% 100%, 0 100%)",
        "--pl-cr": "polygon(50% 0, 100% 0, 100% 100%, 50% 100%)",
        "--pl-rot": "0rad",
        "--pl-ww": `${cfg.wireWidth}px`,
        "--pl-wire": cfg.wireColor,
        "--pl-bob": cfg.bobColor,
        "--pl-bs": `${cfg.bobSize}px`,
    } as CSSProperties;

    return (
        <div className="pdl-host">
            <style>{CSS}</style>
            <section
                ref={rootRef}
                className="pdl"
                aria-label={label}
                style={rootStyle}
                data-compact="false"
                data-drop={cfg.dropIn ? "pending" : undefined}
            >
                <SideView side={cfg.left} sideKey="left" LinkComponent={LinkComponent} />
                <SideView side={cfg.right} sideKey="right" LinkComponent={LinkComponent} />

                <div className="pdl-rig" aria-hidden="true">
                    {/* Server render: a straight rope in a 0-100 box; JS switches to px and draws the real rope. */}
                    <svg className="pdl-rope" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <path className="pdl-wire-shadow" d="M50 0 V90" />
                        <path className="pdl-wire" d="M50 0 V90" />
                        <path className="pdl-seam" d="M50 90 V100" />
                    </svg>
                    <span className="pdl-bob">
                        <span className="pdl-ball">{cfg.bobImage && <img src={cfg.bobImage} alt="" decoding="async" />}</span>
                    </span>
                </div>

            </section>
        </div>
    );
}

function SideView({ side, sideKey, LinkComponent }: { side: PendulumSide; sideKey: PendulumSideKey; LinkComponent: ElementType }) {
    const vars = {
        "--pl-ink": side.textColor,
        "--pl-paper": side.backgroundColor,
    } as CSSProperties;
    const hasCopy = side.eyebrow || side.heading || side.description || (side.ctaLabel && side.ctaUrl);
    return (
        <div className={`pdl-side pdl-${sideKey}`} data-pl-side={sideKey} style={vars}>
            <div className="pdl-art">
                <div className="pdl-bg" style={{ background: side.backgroundColor }}>
                    {side.backgroundImage && <img className="pdl-bgimg" src={side.backgroundImage} alt="" decoding="async" />}
                    {side.overlayOpacity > 0 && (
                        <span className="pdl-overlay" style={{ background: side.overlayColor, opacity: side.overlayOpacity / 100 }} />
                    )}
                </div>
                {side.productImage && (
                    <div className="pdl-product">
                        <img src={side.productImage} alt={side.productAlt} decoding="async" />
                    </div>
                )}
            </div>
            {hasCopy && (
                <div className="pdl-text">
                    <div className="pdl-copy">
                        {side.eyebrow && <p className="pdl-eyebrow">{side.eyebrow}</p>}
                        {side.heading && <h2 className="pdl-heading">{side.heading}</h2>}
                        {side.description && <p className="pdl-desc">{side.description}</p>}
                        {side.ctaLabel && side.ctaUrl && <Cta href={side.ctaUrl} LinkComponent={LinkComponent}>{side.ctaLabel}</Cta>}
                    </div>
                </div>
            )}
        </div>
    );
}

function Cta({ href, LinkComponent, children }: { href: string; LinkComponent: ElementType; children: ReactNode }) {
    const internal = href.startsWith("/") || href.startsWith("#");
    const A: ElementType = internal ? LinkComponent : "a";
    return (
        <A href={href} className="pdl-cta">
            <span>{children}</span>
            <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true">
                <path d="M0 5h20M16 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
        </A>
    );
}

/* ------------------------------------------------------------------ */
/* Styles (scoped by class; container queries, so previews match)      */
/* ------------------------------------------------------------------ */

const CSS = `
.pdl-host{container-type:inline-size;container-name:pdl;width:100%}
.pdl{position:relative;width:100%;height:100vh;height:100dvh;min-height:560px;overflow:hidden;isolation:isolate;font-family:${BODY_FONT};text-align:left;background:#212e49}
.pdl *{box-sizing:border-box}
.pdl-side{position:absolute;inset:0;pointer-events:none}
.pdl-art{position:absolute;inset:0}
.pdl-left .pdl-art{clip-path:var(--pl-cl);z-index:2}
.pdl-right .pdl-art{clip-path:var(--pl-cr);z-index:1}
.pdl-bg{position:absolute;inset:0}
.pdl-bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
.pdl-left .pdl-bgimg{object-position:30% center}
.pdl-right .pdl-bgimg{object-position:70% center}
.pdl-overlay{position:absolute;inset:0}
.pdl-product{position:absolute;bottom:0;height:64%;width:34%;display:flex;align-items:flex-end}
.pdl-product img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 28px 36px rgba(0,0,0,.28))}
.pdl-left .pdl-product{right:53%;justify-content:flex-end}
.pdl-left .pdl-product img{object-position:right bottom}
.pdl-right .pdl-product{left:53%;justify-content:flex-start}
.pdl-right .pdl-product img{object-position:left bottom}
.pdl-text{position:absolute;inset:0;z-index:4}
.pdl-left .pdl-text{clip-path:var(--pl-cl)}
.pdl-right .pdl-text{clip-path:var(--pl-cr)}
.pdl-copy{position:absolute;top:clamp(56px,13%,150px);max-width:min(30cqw,440px);color:var(--pl-ink);pointer-events:auto}
.pdl-left .pdl-copy{left:clamp(24px,6cqw,110px)}
.pdl-right .pdl-copy{right:clamp(24px,6cqw,110px);text-align:right}
.pdl-eyebrow{margin:0 0 18px;font-size:12px;font-weight:600;letter-spacing:.32em;text-transform:uppercase;opacity:.8}
.pdl-heading{margin:0;font-family:${HEADING_FONT};font-weight:600;font-size:clamp(30px,3.6cqw,64px);line-height:1.04;letter-spacing:.01em;white-space:pre-line;text-wrap:balance}
.pdl-desc{margin:22px 0 0;font-size:clamp(14px,1.1cqw,17px);line-height:1.7;opacity:.88;white-space:pre-line}
.pdl-cta{display:inline-flex;align-items:center;gap:14px;margin-top:30px;padding:15px 26px;border:1px solid currentColor;color:var(--pl-ink);font-size:12px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;text-decoration:none;transition:background-color .3s ease,color .3s ease}
.pdl-cta svg{transition:transform .3s ease}
.pdl-cta:hover{background:var(--pl-ink);color:var(--pl-paper)}
.pdl-cta:hover svg{transform:translateX(4px)}
.pdl-cta:focus-visible{outline:2px solid var(--pl-ink,#fefefe);outline-offset:4px}
.pdl-rig{position:absolute;inset:0;z-index:5;pointer-events:none}
.pdl-rope{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.pdl-rope path{fill:none;vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}
.pdl-wire{stroke:var(--pl-wire);stroke-width:var(--pl-ww)}
.pdl-wire-shadow{stroke:rgba(0,0,0,.22);stroke-width:calc(var(--pl-ww) + 4px);filter:blur(3px)}
.pdl-seam{stroke:var(--pl-wire);stroke-width:1px;opacity:.45}
/* Weight: the outer span is a bigger, invisible grab area; JS moves it with transform. */
.pdl-bob{position:absolute;left:50%;top:calc(95% - var(--pl-bs) / 2);padding:14px;transform:translate(-50%,-50%);will-change:transform;-webkit-tap-highlight-color:transparent}
.pdl-ball{display:flex;align-items:center;justify-content:center;width:var(--pl-bs);height:var(--pl-bs);border-radius:50%;overflow:hidden;background:radial-gradient(circle at 34% 30%,#fefefe 0%,var(--pl-bob) 38%,color-mix(in srgb,var(--pl-bob) 45%,#000) 100%);box-shadow:0 22px 44px rgba(0,0,0,.38),inset 0 -6px 14px rgba(0,0,0,.25);transition:scale .25s ease,box-shadow .25s ease}
.pdl-ball img{width:64%;height:64%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
.pdl[data-grab="true"] .pdl-bob{pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.pdl[data-grab="true"] .pdl-bob:hover .pdl-ball{scale:1.06}
.pdl[data-dragging="true"]{user-select:none;-webkit-user-select:none}
.pdl[data-dragging="true"] .pdl-bob{cursor:grabbing}
.pdl[data-dragging="true"] .pdl-ball{scale:1.1;box-shadow:0 30px 60px rgba(0,0,0,.45),inset 0 -6px 14px rgba(0,0,0,.25)}
@media (prefers-reduced-motion: no-preference){.pdl[data-drop="pending"] .pdl-rope,.pdl[data-drop="pending"] .pdl-bob{opacity:0}}

@container pdl (max-width: ${COMPACT_WIDTH - 1}px){
 .pdl{min-height:600px}
 .pdl-product{left:12%!important;right:auto!important;width:76%;top:auto;bottom:6%;height:42%;justify-content:center!important}
 .pdl-product img{object-position:center bottom!important}
 .pdl-left .pdl-text,.pdl-right .pdl-text{clip-path:none}
 /* Text at the top (below the site header), so the weight can hang near the bottom. */
 .pdl-copy{left:0!important;right:0!important;top:0;bottom:auto;max-width:none;text-align:left!important;padding:100px 22px 72px;background:linear-gradient(to bottom,color-mix(in srgb,var(--pl-paper) 94%,transparent) 62%,transparent);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .45s ease,visibility 0s linear .45s}
 .pdl:not([data-active]) .pdl-left .pdl-copy,.pdl[data-active=""] .pdl-left .pdl-copy,.pdl[data-active="left"] .pdl-left .pdl-copy,.pdl[data-active="right"] .pdl-right .pdl-copy,.pdl[data-active="both"] .pdl-copy{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .45s ease}
 .pdl-heading{font-size:clamp(26px,8cqw,38px)}
 .pdl-desc{font-size:14px;margin-top:14px}
 .pdl-eyebrow{margin-bottom:12px;font-size:11px}
 .pdl-cta{margin-top:20px;padding:13px 20px}
}

@media (prefers-reduced-motion: reduce){
 .pdl-bob{will-change:auto}
 .pdl[data-grab="true"] .pdl-bob{pointer-events:none;cursor:auto}
 .pdl-cta,.pdl-cta svg{transition:none}
}

@container pdl (max-width: ${COMPACT_WIDTH - 1}px){
 @media (prefers-reduced-motion: reduce){
  .pdl{height:auto;min-height:0}
  .pdl-rig{display:none}
  .pdl-side{position:relative;inset:auto;min-height:640px}
  .pdl-left .pdl-art,.pdl-right .pdl-art{clip-path:none}
  .pdl-copy{visibility:visible!important;opacity:1!important;pointer-events:auto!important;transition:none}
 }
}
`;
