---
name: scroll-animation
description: GSAP + ScrollTrigger + Lenis scroll animation for the Alpha Male Next.js storefront. Use when building or changing scroll-driven or timeline animation - pinned sections, horizontal scroll, parallax, SVG motion paths, text reveals (SplitText), scroll-scrubbed video or image sequences, cinematic page/section transitions, scroll storytelling (e.g. an object diving deeper as the user scrolls), or smooth scrolling. Also use with frontend-design, threejs-webgl and creative-motion whenever the user asks for a creative/animated/Awwwards-style page, section or component.
---

# Scroll animation (GSAP, ScrollTrigger, Lenis)

## When to use

- Anything whose progress is tied to scroll position, or a multi-step timeline.
- Smooth scrolling for a creative page.
- Section/page transitions with sequenced elements.
- Not for: simple hover/press feedback or layout transitions in React state (use `motion`, see
  `creative-motion`), physics (see `creative-motion`), 3D scenes (see `threejs-webgl`; scroll
  can still drive them through this skill).

## Read first

1. `.claude/creative/dynamic-sections.md` — registry, config contract, validation, lifecycle.
2. `.claude/creative/art-direction.md` and `BRAND_GUIDELINES.md` — visual rules.
3. The Next 16 docs in `node_modules/next/dist/docs/01-app/` for anything route/RSC related.

## Stack in this repo

| Package | Import | Use |
|---|---|---|
| `gsap` 3.15 | `import { gsap } from "gsap"` | Tweens, timelines, `gsap.matchMedia`, ticker. All plugins are free and bundled. |
| ScrollTrigger | `import { ScrollTrigger } from "gsap/ScrollTrigger"` | Scroll-linked progress, pin, scrub, snap. |
| SplitText | `import { SplitText } from "gsap/SplitText"` | Line/word/char reveals (`mask`, `autoSplit`). |
| MotionPathPlugin | `import { MotionPathPlugin } from "gsap/MotionPathPlugin"` | Move along an SVG path. |
| DrawSVG / MorphSVG | `gsap/DrawSVGPlugin`, `gsap/MorphSVGPlugin` | Stroke drawing, shape morphs. |
| `@gsap/react` | `import { useGSAP } from "@gsap/react"` | Scoped setup + automatic revert on unmount. **Always use this, not raw `useEffect`.** |
| `lenis` 1.3 | `import { ReactLenis, useLenis } from "lenis/react"` + `import "lenis/dist/lenis.css"` | Smooth scroll, synced to GSAP's ticker. |

Register plugins once per client module: `gsap.registerPlugin(ScrollTrigger, useGSAP, SplitText)`.
GSAP touches `window`; files using it start with `"use client"`.

## Implementation rules

1. **Server fetches, client animates.** The route (server component) fetches and validates
   content; animation components are small `"use client"` leaves that receive props. Never
   fetch inside an animation component.
2. **Scope + cleanup.** Every animation is created inside
   `useGSAP(() => {...}, { scope: rootRef, dependencies: [contentKey], revertOnUpdate: true })`.
   Selector strings are then scoped to the section. Event listeners added inside use
   `contextSafe`. Nothing is created at module level.
3. **One Lenis instance**, owned by a client provider placed only in the layout/route that
   needs smooth scrolling (don't force it on checkout/account pages). Drive it from GSAP's ticker:

   ```tsx
   "use client";
   import { useEffect, useRef } from "react";
   import { ReactLenis, type LenisRef } from "lenis/react";
   import { gsap } from "gsap";
   import { ScrollTrigger } from "gsap/ScrollTrigger";
   import "lenis/dist/lenis.css";

   gsap.registerPlugin(ScrollTrigger);

   export function SmoothScroll({ children }: { children: React.ReactNode }) {
     const lenisRef = useRef<LenisRef>(null);
     useEffect(() => {
       const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
       const lenis = lenisRef.current?.lenis;
       if (!lenis) return;
       if (reduce) { lenis.destroy(); return; }
       const update = (time: number) => lenis.raf(time * 1000);
       lenis.on("scroll", ScrollTrigger.update);
       gsap.ticker.add(update);
       gsap.ticker.lagSmoothing(0);
       return () => { gsap.ticker.remove(update); lenis.off("scroll", ScrollTrigger.update); };
     }, []);
     return <ReactLenis root ref={lenisRef} options={{ autoRaf: false, lerp: 0.1 }}>{children}</ReactLenis>;
   }
   ```

   On route change, scroll to top through Lenis (`lenis.scrollTo(0, { immediate: true })`)
   and let each new section create its own triggers.
4. **Responsive + reduced motion via `gsap.matchMedia()`**, which reverts automatically:

   ```ts
   const mm = gsap.matchMedia();
   mm.add({ desktop: "(min-width: 1024px)", mobile: "(max-width: 1023px)",
            reduce: "(prefers-reduced-motion: reduce)" }, (ctx) => {
     const { desktop, reduce } = ctx.conditions!;
     if (reduce) { gsap.set(".reveal", { opacity: 1, y: 0 }); return; }
     // build desktop / mobile variants from the validated config
   });
   ```

   (Inside `useGSAP` the matchMedia is reverted with the context.)
5. **Config, not constants.** Duration, ease, direction, scrub, pin, start/end come from a
   validated `MotionConfig` (see shared reference). Map allowlisted `start`/`end` keys to
   ScrollTrigger strings (e.g. `"top-top" → "top top"`); never pass backend strings through.
6. **Refresh correctly.** Use function-based values (`x: () => -distance()`) with
   `invalidateOnRefresh: true`. After content-dependent layout changes (images loaded with
   unknown size, fonts), call `ScrollTrigger.refresh()` once, debounced. Reserve media space
   to avoid it.
7. **Pinning in React.** Pin a wrapper `div` whose parent React never re-orders; ScrollTrigger
   inserts a pin-spacer. Create pins in DOM order (top to bottom) or set `refreshPriority`.
   Don't conditionally unmount a pinned element without reverting its trigger first (useGSAP
   does this).
8. **Animate transforms and opacity only** (`x`, `y`, `scale`, `rotate`, `opacity`,
   `clipPath`). Never animate `top/left/width/height/margin`. Add `will-change: transform`
   only during long pinned sequences.
9. **SEO.** Text exists in server HTML and is visible without JS. Initial hidden states are
   applied by GSAP on the client (`gsap.from` / `autoAlpha`), or by a class that only applies
   when JS + motion are allowed. Never ship content as `opacity-0` in SSR markup.

## Reusable patterns

**Text reveal (lines with mask)**

```ts
SplitText.create(".js-heading", {
  type: "lines", mask: "lines", autoSplit: true,
  onSplit: (self) => gsap.from(self.lines, {
    yPercent: 110, duration: cfg.duration, stagger: cfg.stagger, ease: cfg.ease,
    scrollTrigger: { trigger: self.elements[0], start: "top 85%" },
  }),
});
```

Keep the original heading element (`h1`/`h2`) as the split target so semantics and fonts
stay intact; SplitText adds `aria-label` handling.

**Pinned scroll story (scrubbed timeline)**

```ts
const tl = gsap.timeline({
  scrollTrigger: { trigger: root, start: "top top", end: () => `+=${steps.length * innerHeight}`,
                   pin: ".js-pin", scrub: 1, snap: { snapTo: 1 / (steps.length - 1), duration: 0.4 },
                   invalidateOnRefresh: true },
});
steps.forEach((_, i) => tl.to(`.js-step-${i}`, { autoAlpha: 1, y: 0 }).to(`.js-step-${i}`, { autoAlpha: 0, y: -40 }, "+=0.5"));
```

**Horizontal gallery**

```ts
const distance = () => track.scrollWidth - root.clientWidth;
gsap.to(track, { x: () => -distance(), ease: "none",
  scrollTrigger: { trigger: root, pin: true, scrub: 1, end: () => `+=${distance()}`, invalidateOnRefresh: true } });
```

Mobile: replace with a native `overflow-x-auto snap-x` row.

**Parallax layer**: `gsap.to(layer, { yPercent: -depth * 20, ease: "none", scrollTrigger: { trigger: root, scrub: true } })`,
with `depth` from config (clamped 0–1).

**SVG motion path**

```ts
gsap.to(".js-diver", { ease: "none",
  motionPath: { path: ".js-path", align: ".js-path", autoRotate: true, alignOrigin: [0.5, 0.5] },
  scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.6 } });
```

**Image sequence on canvas** (preferred over scrubbing `<video>`, which stutters on iOS)

```ts
const state = { frame: 0 };
const frames = urls.map((src) => Object.assign(new Image(), { src, decoding: "async" }));
const draw = () => { const img = frames[state.frame]; if (img?.complete) ctx.drawImage(img, 0, 0, w, h); };
gsap.to(state, { frame: frames.length - 1, snap: "frame", ease: "none", onUpdate: draw,
  scrollTrigger: { trigger: root, pin: true, scrub: 0.5, end: "+=300%" } });
```

Frame URLs come from the backend (validated hosts), load progressively (first frame eagerly,
rest when the section is near the viewport), and mobile gets fewer/smaller frames or a poster.

**Scroll-scrubbed video**: only for short, all-keyframe encoded MP4s; set `video.currentTime`
in `onUpdate`, `muted playsInline preload="auto"`, poster from backend.

**Cinematic section transition**: a clip-path wipe
(`clipPath: "inset(100% 0 0 0)" → "inset(0% 0 0 0)"`) scrubbed between two sections, with
the outgoing section scaling to 0.94 and dimming with a token-based overlay.

## Example: ocean dive (scroll-driven storytelling)

Backend section `type: "ocean-dive"` provides `items[]` (depth stages: heading, body, media),
`theme` and `motion`. Component sketch:

```tsx
"use client";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";
import type { CreativeSectionProps } from "../types";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, useGSAP);

export default function OceanDive({ section, motion }: CreativeSectionProps) {
  const root = useRef<HTMLElement>(null);
  const stages = section.content.items ?? [];

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ ok: "(prefers-reduced-motion: no-preference)" }, () => {
      const tl = gsap.timeline({ defaults: { ease: "none" },
        scrollTrigger: { trigger: root.current, start: "top top", end: `+=${stages.length * 100}%`,
                         pin: ".js-stage", scrub: motion.scroll.scrub || 1 } });
      tl.to(".js-diver", { motionPath: { path: ".js-path", align: ".js-path", autoRotate: true, alignOrigin: [0.5, 0.5] } }, 0)
        // lighting: from surface (brand neutrals) to depth (brand navy) via CSS variables
        .to(root.current, { "--depth": 1 }, 0)
        .to(".js-rays", { autoAlpha: 0, yPercent: 30 }, 0);
      stages.forEach((_, i) =>
        tl.fromTo(`.js-copy-${i}`, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.3 }, i / stages.length)
          .to(`.js-copy-${i}`, { autoAlpha: 0, y: -40, duration: 0.3 }, (i + 0.8) / stages.length));
    });
  }, { scope: root, dependencies: [section.id, stages.length], revertOnUpdate: true });

  if (!stages.length) return null;
  return (
    <section ref={root} aria-label={section.content.heading} className="relative"
             style={{ "--depth": 0 } as React.CSSProperties}>
      <div className="js-stage relative h-svh overflow-hidden bg-[color-mix(in_srgb,var(--color-pale-gray),var(--color-brand-navy)_calc(var(--depth)*100%))]">
        {/* svg path + diver graphic + rays + one copy block per stage, all from props */}
      </div>
    </section>
  );
}
```

Copy blocks are real headings/paragraphs in the DOM (readable when JS is off or motion is
reduced: render them stacked).

## Dynamic API integration

- Props: `{ section, motion, layout, device }`, already validated; content only from `section.content`.
- `dependencies` include `section.id` and anything that changes element count/size, so a
  backend edit (revalidation / `router.refresh()`) rebuilds triggers cleanly.
- Empty `items` → return `null`. Missing media → poster or static layout, no trigger.
- Sections render in backend `order`; triggers are created in that DOM order.

## Performance

- 60fps target: transforms/opacity only, `scrub` numbers (0.5–1) for smoothing instead of
  heavy `onUpdate` work, no layout reads inside `onUpdate`.
- Lazy-load heavy sections via the registry's `next/dynamic`; preload image-sequence frames
  only near the viewport.
- Limit simultaneous pinned sections; avoid nested pins.
- Don't use `ScrollTrigger.normalizeScroll` unless there is a measured mobile problem.
- No React state updates per scroll frame; write to refs / CSS variables instead.

## Accessibility

- `prefers-reduced-motion: reduce` → no scrubbed pins, no parallax, no smooth scroll; content
  shown in its final state.
- Never trap scroll; keyboard (Space/PageDown/Tab) must work with Lenis.
- Focusable elements inside pinned/hidden steps must not be reachable while invisible
  (`inert` or `autoAlpha` which sets `visibility: hidden`).
- Video: muted, no autoplay sound, captions if it has speech; decorative graphics `aria-hidden`.
- Text over moving imagery still meets WCAG AA.

## Testing checklist

Follow `.claude/creative/browser-testing.md`, plus:

- [ ] Each pinned section pins and releases at the right place on desktop/tablet/mobile.
- [ ] Resize and orientation change: positions recalculate (`invalidateOnRefresh`).
- [ ] Client navigation away and back: no duplicate pin-spacers, `ScrollTrigger.getAll()` returns to baseline.
- [ ] Changing backend content (refresh) rebuilds the timeline without stale elements.
- [ ] Reduced motion shows all content, no pin.
- [ ] Lighthouse/DevTools: no long tasks during scroll, CLS ≈ 0.
- [ ] `npm run lint` and `npm run build` pass.

## Common mistakes

- Using `useEffect` + forgetting `ctx.revert()` → duplicated triggers after navigation.
- Creating triggers before content exists (fetching on the client then animating once).
- Hardcoding copy, frame counts, colours or durations in the component.
- Pinning the element React re-renders/reorders → "removeChild" errors.
- Two scroll engines (Lenis + ScrollSmoother, or Lenis + CSS `scroll-behavior: smooth`).
- `scroll-behavior: smooth` in CSS fighting Lenis (Lenis CSS handles it).
- Hidden-by-default SSR content (`opacity-0` classes) that never appears if JS fails.
- Animating every element with the same fade-up.
