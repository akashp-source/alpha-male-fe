"use client";

/**
 * Hero dissolve: a stack of full-screen banners. The top banner dissolves from
 * the point where it is clicked (ember, smoke or sand, ./hero-dissolve-effect.ts)
 * and reveals the one behind; its text blurs away first, the next banner's text
 * rises in as the image clears and its photo settles from a slight zoom.
 * The Next button and the numbered marks do the same from the keyboard.
 *
 * Fields, limits and validation: ./hero-dissolve-config.ts.
 *
 * Used by campaign sections ("hero_dissolve") and blog blocks
 * ("hero_dissolve"). The SAME file lives in
 *   alpha-male-fe/Components/Creative/HeroDissolve.tsx
 *   alpha-male-admin-fe/Components/Creative/HeroDissolve.tsx (admin preview)
 * Keep both copies identical. The backend validates the same fields in
 * alpha-male-backend/src/common/hero-dissolve.ts.
 *
 * All content comes from the section/block data and every banner's text is in
 * the HTML. Sized from its own box (container queries), so the admin's scaled
 * preview matches the site. No animation library: React state only changes at
 * the start and end of a transition; frames are drawn on a canvas. With
 * prefers-reduced-motion the banners cross-fade instead.
 */

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ElementType, type MouseEvent, type PointerEvent, type ReactNode } from "react";

import { HERO_DISSOLVE_OBJECT_POSITION, normalizeHeroDissolve, type HeroDissolveBanner } from "./hero-dissolve-config";
import { DissolveCanvas } from "./hero-dissolve-effect";

/** Below this container width the section uses the phone layout. */
const COMPACT_WIDTH = 720;
/** Cross-fade length for reduced motion (ms). */
const FADE_MS = 380;

const HEADING_FONT = "var(--font-cinzel, Cinzel), Georgia, serif";
const BODY_FONT = "var(--font-montserrat, Montserrat), Arial, sans-serif";

type Phase = { from: number; to: number; mode: "dissolve" | "fade" };

export type HeroDissolveProps = {
    /** Raw section/block data (validated here). */
    data: Record<string, unknown> | null | undefined;
    /** Link component (next/link on the storefront); defaults to <a>. */
    LinkComponent?: ElementType;
    /** Admin preview: shows a hint instead of nothing when the section is empty. */
    preview?: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");

export default function HeroDissolve({ data, LinkComponent = "a", preview = false }: HeroDissolveProps) {
    const cfg = normalizeHeroDissolve(data);
    const { banners } = cfg;
    const count = banners.length;

    const [topIndex, setTopIndex] = useState(0);
    const [phase, setPhase] = useState<Phase | null>(null);
    const [touched, setTouched] = useState(false);

    const rootRef = useRef<HTMLElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fxRef = useRef<HTMLCanvasElement>(null);
    const effectRef = useRef<DissolveCanvas | null>(null);
    const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
    const fadeTimer = useRef<number>(0);
    const cursorRef = useRef<HTMLSpanElement>(null);

    // Banners can be removed while editing in the admin.
    const top = count ? topIndex % count : 0;
    const busy = phase !== null;
    const atEnd = !cfg.loop && top === count - 1;
    const canAdvance = count > 1 && !busy && !atEnd;

    useEffect(
        () => () => {
            effectRef.current?.cancel();
            window.clearTimeout(fadeTimer.current);
        },
        [],
    );

    /** Dissolve the top banner and reveal `to` (default: the next one). */
    const advance = useCallback(
        (origin?: { x: number; y: number }, to?: number) => {
            const root = rootRef.current;
            if (!root || count < 2 || phase) return;
            const target = to ?? (top + 1) % count;
            if (target === top || (to === undefined && !cfg.loop && top === count - 1)) return;
            setTouched(true);

            const width = root.clientWidth;
            const height = root.clientHeight;
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const finish = () => {
                setTopIndex(target);
                setPhase(null);
            };

            if (!reduce) {
                effectRef.current ??= DissolveCanvas.create(canvasRef.current, fxRef.current);
                const effect = effectRef.current;
                if (effect) {
                    const banner = banners[top];
                    effect.run(
                        {
                            width,
                            height,
                            image: imagesRef.current[top] ?? null,
                            objectPosition: HERO_DISSOLVE_OBJECT_POSITION[banner.imagePosition],
                            backgroundColor: banner.backgroundColor,
                            overlayColor: banner.overlayColor,
                            overlayOpacity: banner.overlayOpacity / 100,
                            origin: origin ?? { x: width / 2, y: height / 2 },
                            effect: cfg.effect,
                            duration: cfg.duration,
                            edgeColor: cfg.edgeColor,
                            compact: width < COMPACT_WIDTH,
                        },
                        finish,
                    );
                    // The canvas now shows the full banner: hide the real one in the same paint.
                    setPhase({ from: top, to: target, mode: "dissolve" });
                    return;
                }
            }
            setPhase({ from: top, to: target, mode: "fade" });
            fadeTimer.current = window.setTimeout(finish, FADE_MS);
        },
        [banners, cfg.duration, cfg.edgeColor, cfg.effect, cfg.loop, count, phase, top],
    );

    /** Section-local point (works in the admin's scaled preview too). */
    const localPoint = (clientX: number, clientY: number) => {
        const root = rootRef.current!;
        const rect = root.getBoundingClientRect();
        return {
            x: ((clientX - rect.left) * root.clientWidth) / (rect.width || 1),
            y: ((clientY - rect.top) * root.clientHeight) / (rect.height || 1),
        };
    };

    const onClick = (event: MouseEvent<HTMLElement>) => {
        if ((event.target as Element).closest("a,button,[data-hdv-ui]")) return;
        advance(localPoint(event.clientX, event.clientY));
    };

    /** From a control: start the dissolve at the control itself. */
    const fromControl = (event: MouseEvent<HTMLButtonElement>, to?: number) => {
        const r = event.currentTarget.getBoundingClientRect();
        advance(localPoint(r.left + r.width / 2, r.top + r.height / 2), to);
    };

    // Cursor badge (fine pointers only, CSS hides it elsewhere): moved with a CSS variable, no re-render.
    const onPointerMove = (event: PointerEvent<HTMLElement>) => {
        const badge = cursorRef.current;
        const root = rootRef.current;
        if (!badge || !root || event.pointerType !== "mouse") return;
        const p = localPoint(event.clientX, event.clientY);
        badge.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
        const overControl = !!(event.target as Element).closest("a,button,[data-hdv-ui]");
        root.dataset.cursor = overControl ? "off" : "on";
    };
    const onPointerLeave = () => {
        if (rootRef.current) rootRef.current.dataset.cursor = "off";
    };

    if (!count) {
        if (!preview) return null;
        return (
            <div style={{ padding: 48, textAlign: "center", fontFamily: BODY_FONT, color: "#4a5568", border: "2px dashed #d5d5d7", margin: 24 }}>
                Hero dissolve: add banners with an image or a heading.
            </div>
        );
    }

    const stateOf = (index: number): "current" | "leaving" | "entering" | "hidden" => {
        if (phase) return index === phase.from ? "leaving" : index === phase.to ? "entering" : "hidden";
        return index === top ? "current" : "hidden";
    };
    // UI colours follow the banner being revealed.
    const shown = banners[phase ? phase.to : top];
    const rootStyle = {
        "--hdv-d": `${phase?.mode === "fade" ? FADE_MS : cfg.duration}ms`,
        "--hdv-ui": shown.textColor,
        "--hdv-ui-bg": shown.backgroundColor,
    } as CSSProperties;
    const label = banners.find((b) => b.heading)?.heading.replace(/\s+/g, " ") || "Banners";
    const interactive = count > 1;

    return (
        <div className="hdv-host">
            <style>{CSS}</style>
            <section
                ref={rootRef}
                className="hdv"
                aria-label={label}
                aria-roledescription={interactive ? "carousel" : undefined}
                style={rootStyle}
                data-interactive={canAdvance ? "true" : undefined}
                data-mode={phase?.mode}
                data-cursor="off"
                onClick={interactive ? onClick : undefined}
                onPointerMove={interactive ? onPointerMove : undefined}
                onPointerLeave={interactive ? onPointerLeave : undefined}
            >
                {/* Images (bottom layer) */}
                {banners.map((banner, index) => (
                    <BannerMedia
                        key={banner.key}
                        banner={banner}
                        index={index}
                        state={stateOf(index)}
                        imageRef={(el) => {
                            imagesRef.current[index] = el;
                        }}
                    />
                ))}

                {/* The dissolving banner is drawn here, its sparks or grains just above */}
                <canvas ref={canvasRef} className="hdv-canvas" aria-hidden="true" />
                <canvas ref={fxRef} className="hdv-canvas hdv-fx" aria-hidden="true" />

                {/* Text (above the canvas, so it can blur away on its own) */}
                {banners.map((banner, index) => {
                    const state = stateOf(index);
                    const hidden = state !== "current" && state !== "entering";
                    return (
                        <BannerCopy
                            key={banner.key}
                            banner={banner}
                            state={state}
                            label={interactive ? `${index + 1} of ${count}` : undefined}
                            hidden={hidden}
                            LinkComponent={LinkComponent}
                        />
                    );
                })}

                {interactive && (
                    <div className="hdv-ui" data-hdv-ui="">
                        <div className="hdv-count">
                            <span className="hdv-num" aria-hidden="true">{pad((phase ? phase.to : top) + 1)}</span>
                            <span className="hdv-total" aria-hidden="true">/ {pad(count)}</span>
                            <div className="hdv-marks">
                                {banners.map((banner, index) => {
                                    const active = index === (phase ? phase.to : top);
                                    return (
                                        <button
                                            key={banner.key}
                                            type="button"
                                            className="hdv-mark"
                                            aria-label={`Show banner ${index + 1}${banner.heading ? `: ${banner.heading.replace(/\s+/g, " ")}` : ""}`}
                                            aria-current={active ? "true" : undefined}
                                            disabled={busy || index === top}
                                            onClick={(event) => fromControl(event, index)}
                                        >
                                            <span />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {cfg.hintText && (
                            <p className="hdv-hint" data-hidden={touched || atEnd ? "true" : undefined} aria-hidden="true">
                                <span className="hdv-hint-dot" />
                                {cfg.hintText}
                            </p>
                        )}

                        <button type="button" className="hdv-next" aria-label="Next banner" disabled={!canAdvance} onClick={(event) => fromControl(event)}>
                            <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true">
                                <path d="M0 6h20M15 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                            </svg>
                        </button>
                    </div>
                )}

                {interactive && (
                    <span ref={cursorRef} className="hdv-cursor" aria-hidden="true">
                        <span>
                            <svg width="18" height="10" viewBox="0 0 22 12">
                                <path d="M0 6h20M15 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                            </svg>
                        </span>
                    </span>
                )}

                {interactive && (
                    <p className="hdv-sr" aria-live="polite">
                        {phase ? "" : `Banner ${top + 1} of ${count}${banners[top].heading ? `: ${banners[top].heading.replace(/\s+/g, " ")}` : ""}`}
                    </p>
                )}
            </section>
        </div>
    );
}

function BannerMedia({
    banner,
    index,
    state,
    imageRef,
}: {
    banner: HeroDissolveBanner;
    index: number;
    state: string;
    imageRef: (el: HTMLImageElement | null) => void;
}) {
    const [px, py] = HERO_DISSOLVE_OBJECT_POSITION[banner.imagePosition];
    const src = banner.image || banner.mobileImage;
    return (
        <div className="hdv-media" data-state={state} aria-hidden={state === "current" ? undefined : true} style={{ background: banner.backgroundColor }}>
            {src && (
                <picture>
                    {banner.mobileImage && banner.image && <source media={`(max-width: ${COMPACT_WIDTH - 1}px)`} srcSet={banner.mobileImage} />}
                    <img
                        ref={imageRef}
                        src={src}
                        alt={banner.imageAlt}
                        decoding="async"
                        // The first two are needed right away; the rest load as the page settles.
                        loading={index < 2 ? "eager" : "lazy"}
                        fetchPriority={index === 0 ? "high" : undefined}
                        draggable={false}
                        style={{ objectPosition: `${px * 100}% ${py * 100}%` }}
                    />
                </picture>
            )}
            {banner.overlayOpacity > 0 && <span className="hdv-overlay" style={{ background: banner.overlayColor, opacity: banner.overlayOpacity / 100 }} />}
        </div>
    );
}

function BannerCopy({
    banner,
    state,
    label,
    hidden,
    LinkComponent,
}: {
    banner: HeroDissolveBanner;
    state: string;
    label?: string;
    hidden: boolean;
    LinkComponent: ElementType;
}) {
    const hasCta = banner.ctaLabel && banner.ctaUrl;
    if (!banner.eyebrow && !banner.heading && !banner.description && !hasCta) return null;
    let i = 0;
    return (
        <div
            className="hdv-copy"
            data-state={state}
            data-pos={banner.textPosition}
            role={label ? "group" : undefined}
            aria-roledescription={label ? "slide" : undefined}
            aria-label={label}
            aria-hidden={hidden || undefined}
            inert={hidden || undefined}
            style={{ "--hdv-ink": banner.textColor, "--hdv-paper": banner.backgroundColor } as CSSProperties}
        >
            <div className="hdv-copy-in">
                {banner.eyebrow && <p className="hdv-r hdv-eyebrow" style={{ "--i": i++ } as CSSProperties}>{banner.eyebrow}</p>}
                {banner.heading && <h2 className="hdv-r hdv-heading" style={{ "--i": i++ } as CSSProperties}>{banner.heading}</h2>}
                {banner.description && <p className="hdv-r hdv-desc" style={{ "--i": i++ } as CSSProperties}>{banner.description}</p>}
                {hasCta && (
                    <div className="hdv-r" style={{ "--i": i++ } as CSSProperties}>
                        <Cta href={banner.ctaUrl} LinkComponent={LinkComponent}>{banner.ctaLabel}</Cta>
                    </div>
                )}
            </div>
        </div>
    );
}

function Cta({ href, LinkComponent, children }: { href: string; LinkComponent: ElementType; children: ReactNode }) {
    const internal = href.startsWith("/") || href.startsWith("#");
    const A: ElementType = internal ? LinkComponent : "a";
    return (
        <A href={href} className="hdv-cta">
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
.hdv-host{container-type:inline-size;container-name:hdv;width:100%}
.hdv{position:relative;width:100%;height:100vh;height:100dvh;min-height:560px;overflow:hidden;isolation:isolate;background:#212e49;font-family:${BODY_FONT};text-align:left;-webkit-tap-highlight-color:transparent}
.hdv *{box-sizing:border-box}
.hdv[data-interactive="true"]{cursor:pointer}

/* Images */
.hdv-media{position:absolute;inset:0;z-index:1;visibility:hidden;overflow:hidden}
.hdv-media[data-state="current"],.hdv-media[data-state="entering"]{visibility:visible}
.hdv-media picture{display:contents}
.hdv-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.07);transition:transform calc(var(--hdv-d) * 1.25) cubic-bezier(.16,.84,.3,1);-webkit-user-drag:none;user-select:none}
.hdv-media[data-state="current"] img,.hdv-media[data-state="entering"] img{transform:none}
.hdv-overlay{position:absolute;inset:0;pointer-events:none}
.hdv-canvas{position:absolute;inset:0;z-index:2;width:100%;height:100%;pointer-events:none;transform-origin:50% 50%}

/* Text */
.hdv-copy{position:absolute;inset:0;z-index:3;display:flex;padding:clamp(96px,13%,150px) clamp(24px,6cqw,110px) clamp(128px,17%,180px);pointer-events:none;visibility:hidden;color:var(--hdv-ink)}
.hdv-copy[data-state="current"],.hdv-copy[data-state="entering"],.hdv-copy[data-state="leaving"]{visibility:visible}
.hdv-copy[data-pos$="left"]{justify-content:flex-start}
.hdv-copy[data-pos$="right"]{justify-content:flex-end;text-align:right}
.hdv-copy[data-pos="center"],.hdv-copy[data-pos="bottom-center"]{justify-content:center;text-align:center}
.hdv-copy[data-pos^="bottom"]{align-items:flex-end}
.hdv-copy[data-pos^="center"]{align-items:center}
.hdv-copy-in{max-width:min(48cqw,640px)}
.hdv-copy[data-pos="center"] .hdv-copy-in,.hdv-copy[data-pos="bottom-center"] .hdv-copy-in{max-width:min(70cqw,820px)}
.hdv-copy[data-state="current"] .hdv-cta{pointer-events:auto}
.hdv-r{opacity:0;transform:translate3d(0,28px,0);filter:blur(8px)}
.hdv-copy[data-state="current"] .hdv-r{opacity:1;transform:none;filter:none}
.hdv-copy[data-state="entering"] .hdv-r{opacity:1;transform:none;filter:none;transition:opacity calc(var(--hdv-d) * .5) ease,transform calc(var(--hdv-d) * .55) cubic-bezier(.16,.84,.3,1),filter calc(var(--hdv-d) * .45) ease;transition-delay:calc(var(--hdv-d) * .42 + var(--i, 0) * 90ms)}
.hdv-copy[data-state="leaving"] .hdv-r{opacity:0;transform:translate3d(0,-18px,0);filter:blur(7px);transition:opacity calc(var(--hdv-d) * .28) ease,transform calc(var(--hdv-d) * .3) ease-in,filter calc(var(--hdv-d) * .28) ease;transition-delay:calc(var(--i, 0) * 40ms)}
.hdv-eyebrow{margin:0 0 18px;font-size:12px;font-weight:600;letter-spacing:.34em;text-transform:uppercase;opacity:.85}
.hdv-heading{margin:0;font-family:${HEADING_FONT};font-weight:600;font-size:clamp(34px,5.4cqw,88px);line-height:1.02;letter-spacing:.01em;white-space:pre-line;text-wrap:balance;text-shadow:0 2px 24px rgba(0,0,0,.18)}
.hdv-desc{margin:22px 0 0;font-size:clamp(14px,1.15cqw,18px);line-height:1.7;opacity:.9;white-space:pre-line;max-width:520px}
.hdv-copy[data-pos$="right"] .hdv-desc{margin-left:auto}
.hdv-copy[data-pos="center"] .hdv-desc,.hdv-copy[data-pos="bottom-center"] .hdv-desc{margin-left:auto;margin-right:auto}
.hdv-cta{display:inline-flex;align-items:center;gap:14px;margin-top:30px;padding:15px 26px;border:1px solid currentColor;color:var(--hdv-ink);font-size:12px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:background-color .3s ease,color .3s ease}
.hdv-cta svg{transition:transform .3s ease}
.hdv-cta:hover{background:var(--hdv-ink);color:var(--hdv-paper)}
.hdv-cta:hover svg{transform:translateX(4px)}
.hdv-cta:focus-visible{outline:2px solid var(--hdv-ink);outline-offset:4px}

/* Controls */
.hdv-ui{position:absolute;left:clamp(24px,6cqw,110px);right:clamp(24px,6cqw,110px);bottom:clamp(24px,5%,48px);z-index:4;display:flex;align-items:center;justify-content:space-between;gap:16px;color:var(--hdv-ui);pointer-events:none;transition:color .6s ease;cursor:auto}
.hdv-ui button{pointer-events:auto;font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.hdv-ui button:disabled{cursor:default}
.hdv-ui button:focus-visible{outline:2px solid currentColor;outline-offset:4px}
.hdv-count{display:flex;align-items:baseline;gap:10px}
.hdv-num{font-family:${HEADING_FONT};font-size:clamp(26px,2.4cqw,36px);font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.hdv-total{font-size:12px;font-weight:600;letter-spacing:.2em;opacity:.7}
.hdv-marks{display:flex;align-items:center;gap:6px;margin-left:12px;align-self:center}
.hdv-mark{position:relative;width:30px;height:24px}
.hdv-mark span{position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:currentColor;opacity:.32;transform-origin:left center;transition:opacity .4s ease,transform .4s ease}
.hdv-mark[aria-current="true"] span{opacity:1}
.hdv-mark:not(:disabled):hover span{opacity:.75;transform:scaleY(2)}
.hdv-next{display:inline-flex;align-items:center;justify-content:center;width:58px;height:58px;border-radius:50%;border:1px solid currentColor!important;transition:background-color .3s ease,color .3s ease,opacity .3s ease}
.hdv-next svg{transition:transform .3s ease}
.hdv-next:not(:disabled):hover{background:var(--hdv-ui)!important;color:var(--hdv-ui-bg)}
.hdv-next:not(:disabled):hover svg{transform:translateX(3px)}
.hdv-next:disabled{opacity:.35}
.hdv-hint{position:absolute;left:50%;bottom:50%;margin:0;transform:translate(-50%,50%);display:inline-flex;align-items:center;gap:10px;font-size:11px;font-weight:600;letter-spacing:.28em;text-transform:uppercase;white-space:nowrap;opacity:.85;transition:opacity .5s ease}
.hdv-hint[data-hidden="true"]{opacity:0}
.hdv-hint-dot{position:relative;width:8px;height:8px;border-radius:50%;background:currentColor}
.hdv-hint-dot::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:1px solid currentColor;opacity:0;animation:hdv-ping 2.2s cubic-bezier(.2,.7,.3,1) infinite}
@keyframes hdv-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.8);opacity:0}}

/* Cursor badge: follows the mouse over the banner, the normal cursor stays visible */
.hdv-cursor{position:absolute;left:0;top:0;z-index:5;pointer-events:none;display:none;will-change:transform}
.hdv-cursor>span{display:flex;align-items:center;justify-content:center;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:1px solid var(--hdv-ui);color:var(--hdv-ui);background:color-mix(in srgb,var(--hdv-ui-bg) 22%,transparent);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;scale:.6;transition:opacity .25s ease,scale .3s cubic-bezier(.2,.8,.2,1)}
@media (hover:hover) and (pointer:fine){.hdv-cursor{display:block}}
.hdv[data-interactive="true"][data-cursor="on"] .hdv-cursor>span{opacity:1;scale:1}

.hdv-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

/* Reduced motion / no canvas: cross-fade */
.hdv[data-mode="fade"] .hdv-media[data-state="leaving"]{visibility:visible;z-index:2;opacity:0;transition:opacity var(--hdv-d) ease}

@container hdv (max-width: ${COMPACT_WIDTH - 1}px){
 .hdv{min-height:600px}
 .hdv-copy{padding:96px 22px 132px}
 .hdv-copy[data-pos]{justify-content:flex-start;text-align:left;align-items:flex-end}
 .hdv-copy[data-pos] .hdv-copy-in{max-width:none}
 .hdv-copy[data-pos] .hdv-desc{margin-left:0}
 .hdv-heading{font-size:clamp(30px,9cqw,44px)}
 .hdv-desc{font-size:14px;margin-top:14px}
 .hdv-eyebrow{margin-bottom:12px;font-size:11px}
 .hdv-cta{margin-top:20px;padding:13px 20px}
 .hdv-ui{left:22px;right:22px;bottom:28px}
 .hdv-marks{display:none}
 .hdv-next{width:52px;height:52px}
 .hdv-hint{bottom:auto;top:-46px;left:0;transform:none}
}

@media (prefers-reduced-motion: reduce){
 .hdv-media img{transform:none!important;transition:none}
 .hdv-r{transform:none!important;filter:none!important}
 .hdv-copy[data-state="entering"] .hdv-r,.hdv-copy[data-state="leaving"] .hdv-r{transition:opacity var(--hdv-d) ease;transition-delay:0s}
 .hdv-hint-dot::after{animation:none}
 .hdv-cursor{display:none}
 .hdv-cta,.hdv-cta svg,.hdv-next,.hdv-mark span{transition:none}
}
`;
