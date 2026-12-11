---
name: creative-motion
description: Physics-based and interactive motion for the Alpha Male Next.js storefront - pendulums, gravity, inertia, springs, floating objects, natural movement, interactive/morphing SVG, magnetic buttons, cursor interactions, hover effects, animated masks and clip-paths, split-screen animated storytelling and seamless section transitions, using Motion (motion/react), GSAP and Matter.js. Use with frontend-design, scroll-animation and threejs-webgl whenever the user asks for a creative/animated/Awwwards-style page, section or component.
---

# Creative motion and physics

## When to use

- Motion that should feel physical: springs, inertia, swinging, falling, colliding, floating.
- Pointer-driven interaction: magnetic CTAs, cursor followers, tilt, hover reveals.
- Shape work: SVG morphs, masks, clip-path wipes, split-screen storytelling.
- Scroll-driven timelines and pinning belong to `scroll-animation`; combine the two (e.g.
  pendulum left, scroll-driven copy right).

## Read first

`.claude/creative/dynamic-sections.md`, `.claude/creative/art-direction.md`,
`BRAND_GUIDELINES.md`.

## Choosing the tool (avoid overlap)

| Need | Use | Why |
|---|---|---|
| React state-driven enter/exit, layout, hover/press, springs on UI | `motion` 15 (`import { motion, useSpring, useMotionValue, useTransform, useReducedMotion, AnimatePresence } from "motion/react"`) | Declarative, spring physics, `AnimatePresence` for exits. For lean bundles use `LazyMotion` + `domAnimation` + `import * as m from "motion/react-m"`. |
| Timelines, scroll-linked sequences, SVG morph/draw, motion paths | `gsap` (+ `MorphSVGPlugin`, `DrawSVGPlugin`, `MotionPathPlugin`) | See `scroll-animation`. |
| Rigid bodies, collisions, gravity with many objects, draggable physics | `matter-js` 0.20 (+ `@types/matter-js`) | Real 2D physics; code-split, only mount when visible. |
| A single pendulum / spring / float | **Hand-written integrator** (below) | A few lines, no engine needed. |
| 3D physics | Not installed. Rapier (`@react-three/rapier`) only if a real 3D physics need is approved. |

Don't animate the same property with two libraries.

## Implementation rules

1. Client leaf components (`"use client"`), content and config from props (validated).
2. Per-frame work writes to refs, `MotionValue`s or CSS variables, never React state.
3. Fixed-timestep integration (e.g. 1/120 s substeps) so motion looks the same at 60 and
   120 Hz; clamp `dt` after tab switches (`Math.min(dt, 1/30)`).
4. Every `requestAnimationFrame`, listener, observer, Matter runner/engine is cleaned up in the
   effect's return. Pause loops when offscreen (`IntersectionObserver`) or `document.hidden`.
5. Physics parameters (gravity, length, damping, stiffness, amplitude) come from the backend
   only as **clamped numbers**; defaults live in the component.
6. Transforms/opacity/clip-path only; no layout properties per frame.

## Reusable patterns

**Damped pendulum (no library)**

```ts
// θ'' = -(g / L)·sin θ − c·θ'
export function usePendulum(el: React.RefObject<HTMLElement | null>, cfg: { length: number; gravity: number; damping: number; startAngle: number }) {
  useEffect(() => {
    const node = el.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let theta = cfg.startAngle, omega = 0, last = performance.now(), raf = 0, acc = 0;
    const STEP = 1 / 120;
    const tick = (now: number) => {
      acc += Math.min((now - last) / 1000, 1 / 30); last = now;
      while (acc >= STEP) {
        const alpha = -(cfg.gravity / cfg.length) * Math.sin(theta) - cfg.damping * omega;
        omega += alpha * STEP; theta += omega * STEP; acc -= STEP; // semi-implicit Euler
      }
      node.style.transform = `rotate(${theta}rad)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [el, cfg.length, cfg.gravity, cfg.damping, cfg.startAngle]);
}
```

Expose an `impulse(v)` (add to `omega`) for scroll velocity or click "nudges". Set
`transform-origin` to the pivot (top centre of the rod).

**Spring follow / magnetic button (Motion)**

```tsx
"use client";
import { motion, useMotionValue, useSpring, useReducedMotion } from "motion/react";

export function MagneticButton({ href, label, strength = 0.25 }: { href: string; label: string; strength?: number }) {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.6 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.6 });
  return (
    <motion.a href={href} style={{ x, y }} className="inline-flex px-8 py-4 bg-brand-navy text-white font-body"
      onPointerMove={(e) => { if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength); y.set((e.clientY - r.top - r.height / 2) * strength); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>
      {label}
    </motion.a>
  );
}
```

`href` and `label` come from validated backend CTAs (`safeHref`). Internal links use `next/link`
(wrap with `motion.create(Link)`).

**Floating objects**: `animate` a `y` MotionValue with
`{ repeat: Infinity, repeatType: "mirror", duration: 3 + i * 0.7, ease: "easeInOut" }` and phase
offsets, or a sine in a shared rAF; amplitude ≤ 12px; stop on reduced motion.

**Inertia / drag**: `<motion.div drag dragConstraints={ref} dragElastic={0.2} dragTransition={{ power: 0.3, timeConstant: 200 }} />`.

**Cursor interactions**: one fixed cursor element per page (not per section), position via
spring MotionValues, size/state via `data-cursor` attributes on hover targets. Hidden for touch
(`(pointer: coarse)`) and reduced motion. Never hide the native cursor without a visible replacement.

**Morphing SVG**: GSAP `MorphSVGPlugin` between shapes defined in the repo; backend picks a
preset key. **Masks/clip-path**: animate `clipPath: inset()/circle()` or an SVG `<mask>` rect's
transform; keep text outside masks crawlable.

**Matter.js bodies driving DOM elements**

```ts
import Matter from "matter-js";

useEffect(() => {
  const root = rootRef.current; if (!root) return;
  const { Engine, Bodies, Composite } = Matter;
  const engine = Engine.create({ gravity: { y: cfg.gravity } });
  const items = [...root.querySelectorAll<HTMLElement>("[data-body]")];
  const bodies = items.map((el, i) => Bodies.rectangle(40 + i * 60, -100 * i, el.offsetWidth, el.offsetHeight, { restitution: 0.4 }));
  const floor = Bodies.rectangle(root.clientWidth / 2, root.clientHeight + 25, root.clientWidth, 50, { isStatic: true });
  Composite.add(engine.world, [...bodies, floor]);
  let raf = 0;
  const loop = () => {
    Engine.update(engine, 1000 / 60);
    bodies.forEach((b, i) => { items[i].style.transform =
      `translate(${b.position.x - items[i].offsetWidth / 2}px, ${b.position.y - items[i].offsetHeight / 2}px) rotate(${b.angle}rad)`; });
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); Composite.clear(engine.world, false); Engine.clear(engine); };
}, [cfg.gravity, itemsKey]);
```

Cache element sizes once (not `offsetWidth` per frame in production code); add walls; use
`Matter.Mouse`/`MouseConstraint` only on desktop and remove it in cleanup.

## Example: pendulum + split-screen story

Backend section `type: "pendulum"`: `content.items[]` (heading/body/media per beat),
`motion` (`gravity`, `length`, `damping`, `startAngle` clamped), `theme`, desktop/mobile layout.

- Desktop: `grid lg:grid-cols-2`; left column `sticky top-0 h-svh` holds the pendulum (SVG rod +
  bob, `aria-hidden`); right column holds one block per beat (`min-h-svh`, real headings).
- `ScrollTrigger.create` per beat (`onToggle`) sets the active index on a ref + `data-active`
  attribute, and calls `impulse()` with a velocity derived from `self.getVelocity()` (clamped),
  so the pendulum reacts to the reader's pace. The bob's media/colour (token-based) cross-fades
  per beat.
- Mobile: pendulum becomes a small header element above each beat, or a static illustration
  if the backend mobile config says so; beats stack normally.
- Reduced motion: pendulum rests at its equilibrium angle; beats are plain stacked content.

## Seamless section transitions

Shared element feel without route hacks: the outgoing section's key visual scales/clips into
the next section's background colour (CSS variable tween), the next heading reveals with
SplitText. For route transitions, use the View Transitions API only if supported by this Next
version (check `node_modules/next/dist/docs/`) and fall back to an instant navigation.

## Dynamic API integration

- Props in, no fetching. Physics/spring params, colours (preset/`#rrggbb`), CTAs, media from
  validated `section` + `motion`.
- Rebuild engines/loops when `section.id` or item count changes (effect deps), not on every render.
- Empty items → render nothing; missing media → keep motion on the shape, hide the media slot.

## Performance

- One rAF loop per section at most (prefer a shared ticker: `gsap.ticker` if GSAP is already
  on the page). Pause offscreen.
- Matter.js: ≤ 60 bodies on desktop, ≤ 20 on mobile, sleeping enabled (`enableSleeping: true`).
- Code-split Matter.js sections via the registry (`next/dynamic`).
- `LazyMotion` for pages that only need simple Motion features.

## Accessibility

- `useReducedMotion()` / `prefers-reduced-motion`: no physics loops, no cursor follower, no
  floating; final states shown.
- Magnetic/hover effects never move the hit area away from the pointer more than a few px;
  keyboard focus gets an equivalent visible state.
- Draggable or physics objects that carry meaning have a non-drag alternative.
- No flashing; motion amplitude modest; decorative motion `aria-hidden`.

## Testing checklist

Follow `.claude/creative/browser-testing.md`, plus:

- [ ] Physics looks stable at 60 Hz and 120 Hz (no explosion after tab switch).
- [ ] Loops stop after leaving the route (no rAF callbacks referencing unmounted nodes; no console errors).
- [ ] Touch devices: no magnetic/cursor effects; tap targets ≥ 44px.
- [ ] Reduced motion: static, complete content.
- [ ] Backend param changes (gravity, damping, items) apply after refresh without reload.
- [ ] `npm run lint` and `npm run build` pass.

## Common mistakes

- `useState` per frame (re-render storms). Use refs/MotionValues.
- Variable-timestep physics that blows up on frame drops.
- Mixing Motion and GSAP on the same element/property.
- Physics engines for something a spring or a sine wave does.
- Cursor effects on touch devices; hiding the native cursor.
- Hardcoding copy or colours inside the animated component.
