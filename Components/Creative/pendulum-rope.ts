/**
 * Rope pendulum physics for PendulumShowcase (no React, no DOM).
 *
 * A heavy weight hangs from a fixed pivot on a light rope made of short
 * segments (Verlet integration, fixed time step):
 * - gravity pulls the weight and every rope point;
 * - each segment can't stretch but can go slack, so the rope bends and curves
 *   when it isn't under load and snaps taut when the weight pulls it;
 * - "tethers" stop the rope stretching under the heavy weight (rope tension);
 * - inertia and momentum come from the integration itself (the weight keeps
 *   its velocity), damping from air drag (linear + a little quadratic, so fast
 *   throws slow down quicker) and drag on the light rope;
 * - the weight bounces softly off the section's edges.
 *
 * Same file in alpha-male-fe and alpha-male-admin-fe: keep identical.
 */

export type RopeOptions = {
    /** Section size in px. The pivot is at the top centre. */
    width: number;
    height: number;
    /** Rope length in px (pivot to the weight's centre). */
    length: number;
    /** px/s². */
    gravity: number;
    /** Weight radius in px (for the edges). */
    bobRadius: number;
    /** Air drag on the weight (1/s). Amplitude halves every ln2·2/drag seconds. */
    bobDrag: number;
    /** Extra drag that grows with speed (per px/s): fast swings slow down sooner. */
    bobAirDrag: number;
    /**
     * Internal rope damping (1/s): rope waves and wobble die out at this rate. It
     * damps the rope's motion relative to a straight swing, so it doesn't slow the weight.
     */
    ropeDamping: number;
    segments?: number;
    iterations?: number;
};

/** Rope points weigh this much relative to the weight. */
const ROPE_POINT_MASS = 0.012;
/** Bounce off the section edges (0 = dead stop, 1 = perfect bounce). */
const EDGE_BOUNCE = 0.35;
/** How strongly a taut rope is pulled straight each step (0-1). */
const TENSION_STRAIGHTEN = 0.2;

export class RopePendulum {
    readonly count: number;
    readonly x: Float64Array;
    readonly y: Float64Array;
    readonly px: Float64Array;
    readonly py: Float64Array;
    private readonly inverseMass: Float64Array;
    private opts: Required<RopeOptions>;
    private segment = 0;
    held = false;
    private holdX = 0;
    private holdY = 0;

    constructor(options: RopeOptions) {
        this.opts = { segments: 18, iterations: 12, ...options };
        this.count = this.opts.segments + 1;
        this.x = new Float64Array(this.count);
        this.y = new Float64Array(this.count);
        this.px = new Float64Array(this.count);
        this.py = new Float64Array(this.count);
        this.inverseMass = new Float64Array(this.count);
        for (let i = 1; i < this.count; i++) this.inverseMass[i] = 1 / ROPE_POINT_MASS;
        this.inverseMass[this.count - 1] = 1; // the weight
        this.inverseMass[0] = 0; // the pivot never moves
        this.segment = this.opts.length / this.opts.segments;
        this.x[0] = this.px[0] = this.pivotX;
    }

    get pivotX() {
        return this.opts.width / 2;
    }
    get length() {
        return this.opts.length;
    }
    get bob() {
        return this.count - 1;
    }
    get bobX() {
        return this.x[this.bob];
    }
    get bobY() {
        return this.y[this.bob];
    }
    /** Weight's angle from straight down (radians, > 0 = to the right). */
    get angle() {
        return Math.atan2(this.bobX - this.pivotX, Math.max(1e-6, this.bobY));
    }

    /** Straight, taut rope at `angle`, moving sideways at `speed` px/s (at the weight). */
    hangStraight(angle: number, speed: number, dt: number) {
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        for (let i = 0; i < this.count; i++) {
            const r = i * this.segment;
            const v = (speed * i) / this.opts.segments;
            this.x[i] = this.pivotX + r * sin;
            this.y[i] = r * cos;
            this.px[i] = this.x[i] - v * cos * dt;
            this.py[i] = this.y[i] + v * sin * dt;
        }
    }

    /** Weight just under the pivot, rope bunched up, thrown sideways at `speed` px/s. */
    coil(speed: number, dt: number) {
        for (let i = 0; i < this.count; i++) {
            this.x[i] = this.px[i] = this.pivotX;
            this.y[i] = this.py[i] = (i / this.opts.segments) * this.opts.bobRadius * 0.5;
        }
        this.px[this.bob] = this.pivotX - speed * dt;
    }

    hold(x: number, y: number) {
        this.held = true;
        this.holdX = x;
        this.holdY = y;
    }

    /** Let go with the pointer's velocity (px/s): momentum carries on. */
    release(vx: number, vy: number, dt: number) {
        this.held = false;
        this.px[this.bob] = this.x[this.bob] - vx * dt;
        this.py[this.bob] = this.y[this.bob] - vy * dt;
    }

    /** New section size: scale the whole rope with it. */
    resize(width: number, height: number, length: number, bobRadius: number) {
        const sx = width / this.opts.width;
        const sy = length / this.opts.length;
        for (let i = 0; i < this.count; i++) {
            this.x[i] = width / 2 + (this.x[i] - this.opts.width / 2) * sx;
            this.px[i] = width / 2 + (this.px[i] - this.opts.width / 2) * sx;
            this.y[i] *= sy;
            this.py[i] *= sy;
        }
        this.opts = { ...this.opts, width, height, length, bobRadius, gravity: this.opts.gravity * sy };
        this.segment = length / this.opts.segments;
    }

    step(dt: number) {
        const { gravity, bobDrag, bobAirDrag, ropeDamping, iterations, width, height, bobRadius, segments } = this.opts;
        const { x, y, px, py, inverseMass, bob, segment } = this;
        const pull = gravity * dt * dt;
        const bvx = x[bob] - px[bob];
        const bvy = y[bob] - py[bob];
        const settle = Math.min(1, ropeDamping * dt);

        // Integrate (Verlet: position minus previous position is the velocity).
        for (let i = 1; i < this.count; i++) {
            if (i === bob && this.held) {
                // Held: follows the hand quickly but not instantly (it has mass).
                px[i] = x[i];
                py[i] = y[i];
                const follow = 1 - Math.exp(-dt * 30);
                x[i] += (this.holdX - x[i]) * follow;
                y[i] += (this.holdY - y[i]) * follow;
                continue;
            }
            let vx = x[i] - px[i];
            let vy = y[i] - py[i];
            if (i === bob) {
                const keep = Math.max(0, 1 - (bobDrag + (bobAirDrag * Math.hypot(vx, vy)) / dt) * dt);
                vx *= keep;
                vy *= keep;
            } else {
                // Pull the rope point's velocity towards that of a straight swinging rope.
                const share = i / segments;
                vx += (bvx * share - vx) * settle;
                vy += (bvy * share - vy) * settle;
            }
            px[i] = x[i];
            py[i] = y[i];
            x[i] += vx;
            y[i] += vy + pull;
        }

        const bobInverse = this.held ? 0 : inverseMass[bob];
        const pivotX = this.pivotX;
        for (let k = 0; k < iterations; k++) {
            // Rope segments: never longer than their length, free to go slack.
            for (let a = 0; a < bob; a++) {
                const b = a + 1;
                const dx = x[b] - x[a];
                const dy = y[b] - y[a];
                const d = Math.hypot(dx, dy);
                if (d <= segment) continue;
                const wa = inverseMass[a];
                const wb = b === bob ? bobInverse : inverseMass[b];
                const total = wa + wb;
                if (!total) continue;
                const diff = (d - segment) / d / total;
                x[a] += dx * diff * wa;
                y[a] += dy * diff * wa;
                x[b] -= dx * diff * wb;
                y[b] -= dy * diff * wb;
            }
            // Tension: no point further from the pivot than the rope above it allows.
            for (let i = 1; i < this.count; i++) {
                const dx = x[i] - pivotX;
                const dy = y[i];
                const d = Math.hypot(dx, dy);
                const max = i * segment;
                if (d > max) {
                    x[i] = pivotX + (dx * max) / d;
                    y[i] = (dy * max) / d;
                }
            }
        }

        // Tension: when the weight pulls the rope to full length its tension is far
        // greater than the rope's own weight, so the rope lies straight; a slack rope
        // (falling, held close) is left free to curve. A little lag keeps it flexing.
        const reach = Math.hypot(x[bob] - pivotX, y[bob]);
        const taut = Math.min(1, Math.max(0, (reach / this.opts.length - 0.985) / 0.012));
        if (taut > 0) {
            const pullStraight = taut * TENSION_STRAIGHTEN;
            for (let i = 1; i < bob; i++) {
                const share = i / segments;
                x[i] += (pivotX + (x[bob] - pivotX) * share - x[i]) * pullStraight;
                y[i] += (y[bob] * share - y[i]) * pullStraight;
            }
        }

        // Soft bounce off the section edges.
        const r = bobRadius;
        if (x[bob] < r || x[bob] > width - r) {
            const v = x[bob] - px[bob];
            x[bob] = x[bob] < r ? r : width - r;
            px[bob] = x[bob] + v * EDGE_BOUNCE;
        }
        if (y[bob] < r || y[bob] > height - r) {
            const v = y[bob] - py[bob];
            y[bob] = y[bob] < r ? r : height - r;
            py[bob] = y[bob] + v * EDGE_BOUNCE;
        }
    }

    /** Weight speed in px/s. */
    bobSpeed(dt: number) {
        return Math.hypot(this.x[this.bob] - this.px[this.bob], this.y[this.bob] - this.py[this.bob]) / dt;
    }

    /** Hanging still (to stop the animation loop). */
    isAtRest(dt: number) {
        if (this.held || this.bobSpeed(dt) > 2.5 || Math.abs(this.bobX - this.pivotX) > 0.8) return false;
        for (let i = 1; i < this.bob; i++) {
            if (Math.hypot(this.x[i] - this.px[i], this.y[i] - this.py[i]) / dt > 4) return false;
        }
        return true;
    }

    /** How far the rope bows away from the straight pivot-weight line, as a share of its length. */
    slack() {
        const ax = this.pivotX;
        const bx = this.bobX - ax;
        const by = this.bobY;
        const chord = Math.hypot(bx, by) || 1;
        let most = 0;
        for (let i = 1; i < this.bob; i++) {
            const d = Math.abs((this.x[i] - ax) * by - this.y[i] * bx) / chord;
            if (d > most) most = d;
        }
        return most / this.opts.length;
    }
}

/**
 * Sideways speed to throw the weight from the pivot at so its first full
 * swing reaches about `angle` (radians). Found by simulating a coarse copy of
 * the rope (a few ms, once per start).
 */
export function tossSpeedFor(angle: number, options: RopeOptions): number {
    const dt = 1 / 120;
    const period = 2 * Math.PI * Math.sqrt(options.length / options.gravity);
    const firstSwing = (speed: number) => {
        const rope = new RopePendulum({ ...options, segments: 10, iterations: 6 });
        rope.coil(speed, dt);
        let tautAt = -1;
        let widest = 0;
        for (let t = 0; t < period * 3; t += dt) {
            rope.step(dt);
            if (tautAt < 0 && Math.hypot(rope.bobX - rope.pivotX, rope.bobY) > options.length * 0.98) tautAt = t;
            if (tautAt < 0) continue;
            if (t > tautAt + period * 0.15) widest = Math.max(widest, Math.abs(rope.angle));
            if (t > tautAt + period * 1.1) break;
        }
        return widest;
    };
    // No faster than reaches the side edge during the fall (it would slam into it).
    const fall = Math.sqrt((2 * options.length) / options.gravity);
    let low = 0;
    let high = Math.min(3 * Math.sqrt(options.gravity * options.length), (options.width / 2 - options.bobRadius) / fall);
    if (firstSwing(high) < angle) return high;
    for (let i = 0; i < 8; i++) {
        const mid = (low + high) / 2;
        if (firstSwing(mid) < angle) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}
