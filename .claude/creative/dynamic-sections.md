# Backend-driven creative sections (shared reference)

Used by the `scroll-animation`, `threejs-webgl` and `creative-motion` skills and the
`frontend-design` plugin. Every animated page on this site is **dynamic**: copy, media,
order, theme and animation settings come from the backend. Animation components only
render what they are given.

## 1. What already exists (build on this, don't replace it)

| Piece | Where | Notes |
|---|---|---|
| Section-based pages | `Components/Campaign/config.ts`, `SectionRenderer.tsx`, `CampaignView.tsx`, `app/campaign/[slug]/page.tsx` | `CampaignSection = { id, type, enabled, order, data }`, `SectionStyle` with desktop + mobile fields, `resolveStyle` / `resolveData` / `normalizeCampaign`. **Shared with `alpha-male-admin-fe`: keep both copies in sync.** |
| Section type list | `SectionType` in `config.ts` | Must match `CampaignSectionType` in the backend schema. A new type needs a backend change, which needs approval. |
| Product story content | `types/product.ts` → `storyBanners`, `revealImage`, page theme | Product page sections (`Components/Product/*Stage.tsx`, `ProductRevealExperiences.tsx`). |
| Page themes | `lib/page-theme.ts`, `lib/featured-theme.ts` | Presets or `#rrggbb` colour codes → CSS variables. |
| Data fetching | `lib/product-api.ts`, `lib/campaign-server.ts`, `lib/blog-api.ts` | Server components, `productFetchOptions` (ISR + `products` tag) for public data, `cache: "no-store"` for personal data. `react` `cache()` to share a request between `generateMetadata` and the page. |
| SEO | `generateMetadata` in each route, `lib/seo.ts` (`shareImage`) | Metadata comes from the same backend record as the page. |
| Image hosts | `lib/image-hosts.ts` (`canOptimizeImage`), `next.config.ts` `remotePatterns` | Only S3 hosts listed there are trusted image sources. |

**Reference implementation: `pendulum_showcase`** (campaign section + blog block). Follow it
for new animated section types:

- Contract, admin fields, limits, validation: `Components/Creative/pendulum-showcase-config.ts`
  (not `"use client"`, so server code can import it).
- Renderer: `Components/Creative/PendulumShowcase.tsx` (client; rAF loop, clip-path masks traced along
  the rope, container queries, reduced motion, cleanup) and the rope physics in
  `Components/Creative/pendulum-rope.ts` (Verlet rope, no DOM). All three files are copied
  identically to `alpha-male-admin-fe`.
- Wired into `SectionType`/`SECTION_DEFS` + `SectionRenderer` (campaigns) and `BlogBlockType` +
  `BlogRenderer` (+ admin `blockDefs.ts`) (blogs).
- Backend: enum value in both schemas, data validated by
  `alpha-male-backend/src/common/pendulum-showcase.ts` from `CampaignService` / `BlogService`.
- Browser tests: `e2e/pendulum-showcase.spec.ts` with fixture backend `e2e/fixtures/`.

**Rule: never invent an endpoint or a field.** Before building, read the real response
shape (types in `types/`, `Components/Campaign/config.ts`, or ask). If the feature needs a
new section type or field, stop and propose the backend contract to the user first.

## 2. Layering: content → config → presentation → motion

```
Server component (route)        fetch + validate + SEO; no animation code
  └─ SectionList (server)       sort by order, drop disabled / unknown / invalid
       └─ Registry lookup       type -> component (allowlist)
            └─ Section (client) layout from props; content only from props
                 └─ Motion hook useScrollScene / useSpring / <Scene3D>
                                 reads a validated MotionConfig, owns cleanup
```

- **Content** (`heading`, `body`, `media`, `cta`) is never written inside an animation
  component. Placeholder copy is allowed only in `admin` defaults (`SECTION_DEFS`), never in
  the storefront renderer.
- **Presentation** components take `content`, `style`, `motion`, `device` props.
- **Motion** lives in hooks or small client components that accept refs plus a
  `MotionConfig`. They know nothing about products or copy.

## 3. Component registry

One registry maps backend `type` strings to approved components. Unknown types render
nothing (log once in development only).

```tsx
// Components/Creative/registry.tsx (create only when the first creative section is built)
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { CreativeSectionProps } from "./types";

// Heavy sections (3D, physics) are code-split so they never land in the main bundle.
const Interactive3D = dynamic(() => import("./sections/Interactive3D"));
const Pendulum = dynamic(() => import("./sections/PendulumStory"));

export const CREATIVE_REGISTRY = {
  "animated-hero": dynamic(() => import("./sections/AnimatedHero")),
  "scroll-story": dynamic(() => import("./sections/ScrollStory")),
  "split-screen": dynamic(() => import("./sections/SplitScreen")),
  "pendulum": Pendulum,
  "ocean-dive": dynamic(() => import("./sections/OceanDive")),
  "horizontal-gallery": dynamic(() => import("./sections/HorizontalGallery")),
  "parallax-section": dynamic(() => import("./sections/ParallaxSection")),
  "interactive-3d": Interactive3D,
  "product-showcase": dynamic(() => import("./sections/ProductShowcase")),
  "cinematic-transition": dynamic(() => import("./sections/CinematicTransition")),
  "animated-text": dynamic(() => import("./sections/AnimatedText")),
  "video-scroll": dynamic(() => import("./sections/VideoScroll")),
} satisfies Record<string, ComponentType<CreativeSectionProps>>;

export type CreativeSectionType = keyof typeof CREATIVE_REGISTRY;
export const isCreativeType = (t: unknown): t is CreativeSectionType =>
  typeof t === "string" && Object.hasOwn(CREATIVE_REGISTRY, t);
```

Only add an entry when that component actually exists. If creative types are added to
campaigns, they go into `SectionType` / `SECTION_DEFS` in **both** repos and the backend
enum, with the user's approval.

## 4. The config contract (what the backend may control)

```ts
export type Breakpointed<T> = { desktop: T; mobile?: Partial<T> };

export type MotionConfig = {
  preset: "fade-up" | "reveal-mask" | "parallax" | "pin-scrub" | "horizontal" | "split-text"
        | "motion-path" | "image-sequence" | "pendulum" | "spring-float" | "none";
  duration: number;        // seconds, clamp 0.1–4
  speed: number;           // multiplier, clamp 0.25–3
  delay: number;           // seconds, clamp 0–2
  direction: "up" | "down" | "left" | "right";
  ease: "none" | "power1.out" | "power2.out" | "power3.out" | "power4.out" | "expo.out" | "sine.inOut";
  scroll: { scrub: boolean | number; pin: boolean; start: string; end: string }; // start/end from an allowlist
  stagger: number;         // clamp 0–0.5
};

export type CreativeSection = {
  id: string;
  type: CreativeSectionType;
  enabled: boolean;
  order: number;
  content: {
    eyebrow?: string; heading?: string; body?: string;
    media?: { kind: "image" | "video" | "model" | "sequence"; src: string; mobileSrc?: string;
              poster?: string; alt?: string; width?: number; height?: number; frames?: number };
    ctas?: { label: string; href: string; variant?: "primary" | "ghost" }[];
    items?: { heading?: string; body?: string; media?: CreativeSection["content"]["media"] }[];
    productId?: string;
  };
  theme: { background: string; text?: string; accent?: string }; // preset key or #rrggbb
  layout: Breakpointed<{ variant: string; align: "left" | "center" | "right"; height: "auto" | "screen" | number }>;
  motion: Breakpointed<MotionConfig>;
};
```

## 5. Validation (mandatory, no exceptions)

There is no schema library in this repo; write small type guards (no new dependency
without approval). Validate on the server before rendering.

```ts
const clamp = (v: unknown, min: number, max: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], d: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : d;
const text = (v: unknown, max = 600) => (typeof v === "string" ? v.slice(0, max) : undefined);

// Links: site paths or https only. Blocks javascript:, data:, //evil.com, /\evil.com.
export function safeHref(v: unknown): string | undefined {
  if (typeof v !== "string") return;
  if (v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\")) return v;
  try { const u = new URL(v); return u.protocol === "https:" ? u.toString() : undefined; } catch {}
}

// Media: site paths or the trusted S3 hosts (same list as lib/image-hosts.ts / next.config.ts).
export function safeMediaSrc(v: unknown): string | undefined {
  if (typeof v !== "string") return;
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  try {
    const u = new URL(v);
    const ok = u.protocol === "https:" &&
      (u.hostname === "alpha-male.s3.us-east-1.amazonaws.com" || u.hostname.endsWith(".s3.ap-south-1.amazonaws.com"));
    return ok ? u.toString() : undefined;
  } catch {}
}

const COLOUR = /^#[0-9a-f]{6}$/i; // or a preset key from lib/page-theme.ts
```

- **Never** `eval`, `new Function`, `setTimeout(string)`, `<script>` injection, or
  `dangerouslySetInnerHTML` with backend strings. Easing names, ScrollTrigger `start`/`end`
  and shader choices are picked from allowlists, never passed through.
- Never accept CSS strings, class names, GLSL or JS from the backend. Colours are
  `#rrggbb` or preset keys; lengths are clamped numbers.
- A section that fails validation is dropped (or rendered without motion). It never
  crashes the page.
- Model URLs (`.glb`/`.gltf`) follow the same host allowlist as images.

## 6. Lifecycle with async content

- Fetch on the server (route `page.tsx`). Pass validated data down as props, so animations
  mount with content already in the DOM and HTML is crawlable.
- Key each section by `section.id`. When content changes (`router.refresh()`, revalidation,
  preview), dependent animations rebuild through `useGSAP(..., { dependencies, revertOnUpdate: true })`
  or equivalent effect deps.
- After images/fonts/media change layout, call `ScrollTrigger.refresh()` (debounced, once).
  Prefer reserving space (`width`/`height`/`aspect-ratio`) so refresh is rarely needed.
- Route change: every scroll trigger, Lenis listener, R3F canvas and physics runner is
  created inside a component and destroyed in its cleanup. Nothing global survives
  navigation except the single Lenis instance owned by a layout provider.
- States: `loading.tsx` / skeleton with the final dimensions; empty → hide the section;
  API error → the existing page-level error/notFound flow; missing media → poster or
  static fallback, never a broken canvas.

## 7. Desktop / mobile configs

Resolve `Breakpointed<T>` with `{ ...desktop, ...mobile }` on mobile. Match the existing
campaign approach: guess the device from the user agent on the server for the first render,
correct with `matchMedia` on the client. Use `gsap.matchMedia()` for motion so each
breakpoint's animations are reverted automatically when the query changes.
