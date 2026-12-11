/**
 * Dissolve effect for HeroDissolve (no React).
 *
 * The top banner (image cover-fitted + its overlay tint) is copied once into
 * an offscreen canvas and onto the visible canvas, then erased through a
 * low-resolution alpha mask: each mask cell has a fixed "burn time" made of
 * fractal noise mixed with its distance from the click, and a threshold sweeps
 * through those times, so the banner dissolves outward from where it was
 * clicked with an organic, noisy front. Upscaling the small mask gives soft
 * edges (or crisp grains with smoothing off). Optional extras: a scorched band
 * just inside the front, a glowing edge and particles shed by it (embers
 * rise, sand falls).
 *
 * The canvas is only drawn to, never read, so cross-origin images work
 * without CORS. Only the tiles the front touched are repainted each frame
 * (a full-screen repaint is too slow without a GPU); particles have their own
 * canvas. One rAF loop per run; cancelled on demand.
 *
 * Same file in alpha-male-fe and alpha-male-admin-fe: keep identical.
 */

import type { HeroDissolveEffect } from "./hero-dissolve-config";

export type DissolveRun = {
    /** Size of the section in CSS px (unscaled). */
    width: number;
    height: number;
    /** The banner's <img> (null or not loaded = colour only). */
    image: HTMLImageElement | null;
    /** object-position as 0-1 fractions. */
    objectPosition: [number, number];
    backgroundColor: string;
    overlayColor: string;
    /** 0-1 */
    overlayOpacity: number;
    /** Where the dissolve starts (CSS px inside the section). */
    origin: { x: number; y: number };
    effect: HeroDissolveEffect;
    /** ms */
    duration: number;
    /** #rgb / #rrggbb */
    edgeColor: string;
    /** Phone-sized section: fewer particles. */
    compact: boolean;
};

type Style = {
    /** Mask cell size in CSS px. */
    cell: number;
    /** Noise feature size in CSS px. */
    feature: number;
    octaves: number;
    /** Share of the burn time made of noise (the rest is distance from the click). */
    noise: number;
    /** Share of pure per-cell randomness (grain). */
    grain: number;
    /** Width of the soft edge (in burn-time units). */
    soft: number;
    /** Width of the glowing band (0 = none). */
    glow: number;
    glowStrength: number;
    /** Width of the scorched (darkened) band just inside the edge (0 = none) and its darkness. */
    char: number;
    charStrength: number;
    smooth: boolean;
    particles: "rise" | "fall" | "none";
    /** Banner drifts up and grows slightly as it goes (px, scale). */
    drift: number;
    grow: number;
};

const STYLES: Record<HeroDissolveEffect, Style> = {
    ember: { cell: 4, feature: 150, octaves: 4, noise: 0.45, grain: 0, soft: 0.012, glow: 0.032, glowStrength: 1, char: 0.07, charStrength: 0.82, smooth: true, particles: "rise", drift: 0, grow: 0 },
    smoke: { cell: 9, feature: 280, octaves: 4, noise: 0.55, grain: 0, soft: 0.16, glow: 0, glowStrength: 0, char: 0, charStrength: 0, smooth: true, particles: "none", drift: 36, grow: 0.035 },
    sand: { cell: 3, feature: 60, octaves: 2, noise: 0.3, grain: 0.28, soft: 0.006, glow: 0.025, glowStrength: 0.35, char: 0, charStrength: 0, smooth: false, particles: "fall", drift: 0, grow: 0 },
};

/** Keep the mask small enough to rebuild every frame (cells). */
const MAX_MASK_CELLS = 150_000;
/** Visible canvas resolution cap (device px). */
const MAX_CANVAS_PIXELS = 4_000_000;
/** Particles live a little after the banner is gone. */
const PARTICLE_TAIL = 900;

type Particle = { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; flicker: number };

/* ------------------------------------------------------------------ */
/* Noise                                                               */
/* ------------------------------------------------------------------ */

function hash(x: number, y: number, seed: number) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = hash(ix, iy, seed);
    const b = hash(ix + 1, iy, seed);
    const c = hash(ix, iy + 1, seed);
    const d = hash(ix + 1, iy + 1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves: number, seed: number) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
        sum += valueNoise(x, y, seed + o * 17) * amp;
        norm += amp;
        x *= 2.03;
        y *= 2.03;
        amp *= 0.5;
    }
    return sum / norm;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function parseColour(hex: string): [number, number, number] {
    let h = hex.trim().replace("#", "");
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h, 16);
    return Number.isFinite(n) && h.length === 6 ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [254, 254, 254];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Draws `image` like CSS object-fit: cover with the given object-position. */
function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number, [px, py]: [number, number]) {
    const iw = image.naturalWidth;
    const ih = image.naturalHeight;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(image, (w - dw) * px, (h - dh) * py, dw, dh);
}

/* ------------------------------------------------------------------ */
/* Effect                                                              */
/* ------------------------------------------------------------------ */

/** Mask cells per tile side: only tiles the front touched are repainted. */
const TILE_CELLS = 16;

export class DissolveCanvas {
    private readonly canvas: HTMLCanvasElement;
    private readonly ctx: CanvasRenderingContext2D;
    private readonly fx: HTMLCanvasElement;
    private readonly fxCtx: CanvasRenderingContext2D;
    private raf = 0;

    /**
     * `canvas` shows the dissolving banner, `fx` (above it) the particles.
     * Null when 2D canvas isn't available (the component then cross-fades).
     */
    static create(canvas: HTMLCanvasElement | null, fx: HTMLCanvasElement | null) {
        const ctx = canvas?.getContext("2d");
        const fxCtx = fx?.getContext("2d");
        return canvas && ctx && fx && fxCtx ? new DissolveCanvas(canvas, ctx, fx, fxCtx) : null;
    }

    private constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, fx: HTMLCanvasElement, fxCtx: CanvasRenderingContext2D) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.fx = fx;
        this.fxCtx = fxCtx;
    }

    /**
     * Starts dissolving. The first (full) frame is drawn before this returns,
     * so the caller can hide the real banner in the same paint.
     * `onDone` runs when the banner is gone (particles may still fade out).
     */
    run(opts: DissolveRun, onDone: () => void) {
        this.cancel();
        const { width: W, height: H } = opts;
        const style = STYLES[opts.effect];
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, W * H)));
        const cw = Math.max(1, Math.round(W * dpr));
        const ch = Math.max(1, Math.round(H * dpr));
        const { canvas, ctx, fx, fxCtx } = this;
        canvas.width = fx.width = cw;
        canvas.height = fx.height = ch;

        // 1. Snapshot of the banner (drawn once), copied to the visible canvas.
        const source = document.createElement("canvas");
        source.width = cw;
        source.height = ch;
        const sctx = source.getContext("2d");
        if (!sctx) {
            onDone();
            return;
        }
        sctx.fillStyle = opts.backgroundColor;
        sctx.fillRect(0, 0, cw, ch);
        if (opts.image && opts.image.complete && opts.image.naturalWidth > 0) {
            try {
                drawCover(sctx, opts.image, cw, ch, opts.objectPosition);
            } catch {
                // Broken image: colour only.
            }
        }
        if (opts.overlayOpacity > 0) {
            sctx.globalAlpha = opts.overlayOpacity;
            sctx.fillStyle = opts.overlayColor;
            sctx.fillRect(0, 0, cw, ch);
            sctx.globalAlpha = 1;
        }
        ctx.drawImage(source, 0, 0);

        // 2. Burn time per mask cell: noise + distance from the click + grain.
        let cell = style.cell;
        while (Math.ceil(W / cell) * Math.ceil(H / cell) > MAX_MASK_CELLS) cell *= 1.25;
        const mw = Math.ceil(W / cell);
        const mh = Math.ceil(H / cell);
        const cells = mw * mh;
        const seed = (Math.random() * 1e6) | 0;
        const burn = new Float32Array(cells);
        const ox = opts.origin.x;
        const oy = opts.origin.y;
        const far = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy)) || 1;
        const distanceShare = 1 - style.noise - style.grain;
        let low = Infinity;
        let high = -Infinity;
        for (let y = 0; y < mh; y++) {
            for (let x = 0; x < mw; x++) {
                const cx = (x + 0.5) * cell;
                const cy = (y + 0.5) * cell;
                const n = fbm(cx / style.feature, cy / style.feature, style.octaves, seed);
                const d = Math.hypot(cx - ox, cy - oy) / far;
                const v = n * style.noise + d * distanceShare + hash(x, y, seed + 99) * style.grain;
                burn[y * mw + x] = v;
                if (v < low) low = v;
                if (v > high) high = v;
            }
        }
        const span = high - low || 1;
        for (let i = 0; i < cells; i++) burn[i] = (burn[i] - low) / span;

        // Masks: "gone" (inverse alpha, erased with destination-out) and the glow band.
        const gone = document.createElement("canvas");
        gone.width = mw;
        gone.height = mh;
        const goneCtx = gone.getContext("2d");
        const glow = style.glow > 0 ? document.createElement("canvas") : null;
        if (glow) {
            glow.width = mw;
            glow.height = mh;
        }
        const glowCtx = glow?.getContext("2d") ?? null;
        const scorch = style.char > 0 ? document.createElement("canvas") : null;
        if (scorch) {
            scorch.width = mw;
            scorch.height = mh;
        }
        const scorchCtx = scorch?.getContext("2d") ?? null;
        if (!goneCtx) {
            onDone();
            return;
        }
        const goneData = goneCtx.createImageData(mw, mh);
        const glowData = glowCtx ? glowCtx.createImageData(mw, mh) : null;
        // Scorch: near-black, so the image darkens before it burns away.
        const scorchData = scorchCtx ? scorchCtx.createImageData(mw, mh) : null;
        if (scorchData) {
            for (let i = 0; i < cells; i++) {
                scorchData.data[i * 4] = 18;
                scorchData.data[i * 4 + 1] = 10;
                scorchData.data[i * 4 + 2] = 6;
            }
        }
        const [er, eg, eb] = parseColour(opts.edgeColor);
        for (let i = 0; i < cells; i++) {
            if (glowData) {
                glowData.data[i * 4] = er;
                glowData.data[i * 4 + 1] = eg;
                glowData.data[i * 4 + 2] = eb;
            }
        }
        const alphaNow = new Uint8Array(cells).fill(255);
        const glowNow = new Uint8Array(cells);
        const scorchNow = new Uint8Array(cells);

        // Tiles: repaint only where something changed.
        const tw = Math.ceil(mw / TILE_CELLS);
        const th = Math.ceil(mh / TILE_CELLS);
        const dirty = new Uint8Array(tw * th);
        const tileMaxAlpha = new Uint8Array(tw * th);
        const tileMinAlpha = new Uint8Array(tw * th);
        const tileMaxGlow = new Uint8Array(tw * th);
        const tileMaxScorch = new Uint8Array(tw * th);
        const cellPx = cell * dpr;
        const markDirty = (x: number, y: number) => {
            const tx = (x / TILE_CELLS) | 0;
            const ty = (y / TILE_CELLS) | 0;
            dirty[ty * tw + tx] = 1;
            // Smoothing reaches across tile edges: repaint the neighbour too.
            const ex = x % TILE_CELLS;
            const ey = y % TILE_CELLS;
            if (ex === 0 && tx > 0) dirty[ty * tw + tx - 1] = 1;
            if (ex === TILE_CELLS - 1 && tx < tw - 1) dirty[ty * tw + tx + 1] = 1;
            if (ey === 0 && ty > 0) dirty[(ty - 1) * tw + tx] = 1;
            if (ey === TILE_CELLS - 1 && ty < th - 1) dirty[(ty + 1) * tw + tx] = 1;
        };

        // 3. Particles shed by the front.
        const particles: Particle[] = [];
        const maxParticles = style.particles === "none" ? 0 : opts.compact ? 140 : 380;
        const spawnTries = opts.compact ? 260 : 700;
        const edgeFill = `rgb(${er},${eg},${eb})`;
        let particlesDrawn = false;

        // The front starts just before the first cell and ends just after the last one.
        const from = -style.soft - style.glow;
        const to = 1 + style.soft;
        let previousThreshold = from;
        const start = performance.now();
        let last = start;
        let finished = false;

        const frame = (now: number) => {
            const t = clamp01((now - start) / opts.duration);
            const eased = easeInOut(t);
            const threshold = from + (to - from) * eased;
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;

            if (!finished) {
                // Masks for this threshold; note which tiles changed.
                dirty.fill(0);
                tileMaxAlpha.fill(0);
                tileMinAlpha.fill(255);
                tileMaxGlow.fill(0);
                tileMaxScorch.fill(0);
                const m = goneData.data;
                const g = glowData?.data;
                const sc = scorchData?.data;
                for (let y = 0; y < mh; y++) {
                    const ty = (y / TILE_CELLS) | 0;
                    for (let x = 0; x < mw; x++) {
                        const i = y * mw + x;
                        const ahead = burn[i] - threshold;
                        const a = ((style.soft > 0 ? clamp01(ahead / style.soft) : ahead > 0 ? 1 : 0) * 255) | 0;
                        let gl = 0;
                        if (g) {
                            // Bright on the edge of what is left, fading quickly into what has gone.
                            const band = clamp01(ahead >= 0 ? 1 - ahead / style.glow : 1 + ahead / (style.glow * 0.35));
                            gl = (band * band * style.glowStrength * 255) | 0;
                            g[i * 4 + 3] = gl;
                        }
                        let ch8 = 0;
                        if (sc && ahead >= 0) {
                            const v = clamp01(1 - ahead / style.char);
                            ch8 = (v * v * style.charStrength * 255) | 0;
                        }
                        if (sc) sc[i * 4 + 3] = ch8;
                        m[i * 4 + 3] = 255 - a;
                        if (a !== alphaNow[i] || gl !== glowNow[i] || ch8 !== scorchNow[i]) {
                            alphaNow[i] = a;
                            glowNow[i] = gl;
                            scorchNow[i] = ch8;
                            markDirty(x, y);
                        }
                        const tile = ty * tw + ((x / TILE_CELLS) | 0);
                        if (a > tileMaxAlpha[tile]) tileMaxAlpha[tile] = a;
                        if (a < tileMinAlpha[tile]) tileMinAlpha[tile] = a;
                        if (gl > tileMaxGlow[tile]) tileMaxGlow[tile] = gl;
                        if (ch8 > tileMaxScorch[tile]) tileMaxScorch[tile] = ch8;
                    }
                }
                goneCtx.putImageData(goneData, 0, 0);
                if (glowCtx && glowData) glowCtx.putImageData(glowData, 0, 0);
                if (scorchCtx && scorchData) scorchCtx.putImageData(scorchData, 0, 0);

                // Repaint changed tiles: banner, minus what has gone, plus the glow.
                for (let ty = 0; ty < th; ty++) {
                    for (let tx = 0; tx < tw; tx++) {
                        const tile = ty * tw + tx;
                        if (!dirty[tile]) continue;
                        const x0 = Math.round(tx * TILE_CELLS * cellPx);
                        const y0 = Math.round(ty * TILE_CELLS * cellPx);
                        const x1 = Math.min(cw, Math.round((tx + 1) * TILE_CELLS * cellPx));
                        const y1 = Math.min(ch, Math.round((ty + 1) * TILE_CELLS * cellPx));
                        ctx.save();
                        ctx.beginPath();
                        ctx.rect(x0, y0, x1 - x0, y1 - y0);
                        ctx.clip();
                        ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
                        // Mask cells for this tile plus one around it (no seams when smoothed).
                        const sx = Math.max(0, tx * TILE_CELLS - 1);
                        const sy = Math.max(0, ty * TILE_CELLS - 1);
                        const sw = Math.min(mw, (tx + 1) * TILE_CELLS + 1) - sx;
                        const sh = Math.min(mh, (ty + 1) * TILE_CELLS + 1) - sy;
                        if (tileMaxAlpha[tile] > 0) {
                            ctx.globalCompositeOperation = "source-over";
                            ctx.drawImage(source, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
                            if (scorch && tileMaxScorch[tile] > 0) {
                                ctx.globalCompositeOperation = "source-atop";
                                ctx.drawImage(scorch, sx, sy, sw, sh, sx * cellPx, sy * cellPx, sw * cellPx, sh * cellPx);
                            }
                            if (tileMinAlpha[tile] < 255) {
                                ctx.globalCompositeOperation = "destination-out";
                                ctx.imageSmoothingEnabled = style.smooth;
                                ctx.drawImage(gone, sx, sy, sw, sh, sx * cellPx, sy * cellPx, sw * cellPx, sh * cellPx);
                                ctx.imageSmoothingEnabled = true;
                            }
                        }
                        if (glow && tileMaxGlow[tile] > 0) {
                            ctx.globalCompositeOperation = "lighter";
                            ctx.drawImage(glow, sx, sy, sw, sh, sx * cellPx, sy * cellPx, sw * cellPx, sh * cellPx);
                        }
                        ctx.restore();
                    }
                }

                // Smoke drifts up and grows a little (GPU transform, no repaint).
                if (style.drift || style.grow) {
                    canvas.style.transform = `translate3d(0, ${(-style.drift * eased).toFixed(2)}px, 0) scale(${(1 + style.grow * eased).toFixed(4)})`;
                }

                // Spawn particles from cells the front just passed.
                if (maxParticles && particles.length < maxParticles) {
                    for (let k = 0; k < spawnTries && particles.length < maxParticles; k++) {
                        const i = (Math.random() * cells) | 0;
                        const b = burn[i];
                        if (b <= previousThreshold || b > threshold) continue;
                        const x = ((i % mw) + Math.random()) * cell;
                        const y = (((i / mw) | 0) + Math.random()) * cell;
                        const away = Math.atan2(y - oy, x - ox);
                        if (style.particles === "rise") {
                            particles.push({
                                x, y,
                                vx: Math.cos(away) * 24 + (Math.random() - 0.5) * 40,
                                vy: -40 - Math.random() * 110,
                                life: 0.6 + Math.random() * 0.9, age: 0,
                                size: 0.8 + Math.random() * 1.8,
                                flicker: Math.random() * 6.28,
                            });
                        } else {
                            particles.push({
                                x, y,
                                vx: Math.cos(away) * 50 + (Math.random() - 0.5) * 30,
                                vy: -20 - Math.random() * 60,
                                life: 0.7 + Math.random() * 0.8, age: 0,
                                size: 1 + Math.random() * 1.8,
                                flicker: 0,
                            });
                        }
                    }
                }
                previousThreshold = threshold;
            }

            // Particles (own canvas: cleared whole, which is cheap).
            if (particles.length || particlesDrawn) {
                fxCtx.setTransform(1, 0, 0, 1, 0, 0);
                fxCtx.clearRect(0, 0, cw, ch);
                fxCtx.globalCompositeOperation = style.particles === "rise" ? "lighter" : "source-over";
                fxCtx.fillStyle = edgeFill;
                for (let p = particles.length - 1; p >= 0; p--) {
                    const q = particles[p];
                    q.age += dt;
                    if (q.age >= q.life) {
                        particles.splice(p, 1);
                        continue;
                    }
                    if (style.particles === "rise") {
                        q.vx += Math.sin(q.age * 5 + q.flicker) * 30 * dt;
                        q.vy -= 20 * dt;
                    } else {
                        q.vy += 900 * dt;
                    }
                    q.x += q.vx * dt;
                    q.y += q.vy * dt;
                    const fade = 1 - q.age / q.life;
                    fxCtx.globalAlpha = style.particles === "rise" ? fade * (0.65 + 0.35 * Math.sin(q.age * 22 + q.flicker)) : fade * 0.9;
                    const size = q.size * dpr;
                    fxCtx.fillRect(q.x * dpr - size / 2, q.y * dpr - size / 2, size, size);
                }
                fxCtx.globalAlpha = 1;
                particlesDrawn = particles.length > 0;
            }

            if (t >= 1 && !finished) {
                finished = true;
                this.clearMain();
                onDone();
            }
            if (finished && (!particles.length || now - start > opts.duration + PARTICLE_TAIL)) {
                this.clearFx();
                this.raf = 0;
                return;
            }
            this.raf = requestAnimationFrame(frame);
        };

        // First frame now (whole banner), so it can replace the real one without a flash.
        frame(start);
    }

    cancel() {
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = 0;
        this.clearMain();
        this.clearFx();
    }

    private clearMain() {
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.globalCompositeOperation = "source-over";
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.canvas.style.transform = "";
    }

    private clearFx() {
        this.fxCtx.setTransform(1, 0, 0, 1, 0, 0);
        this.fxCtx.globalCompositeOperation = "source-over";
        this.fxCtx.globalAlpha = 1;
        this.fxCtx.clearRect(0, 0, this.fx.width, this.fx.height);
    }
}
