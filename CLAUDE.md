# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Next.js version warning

This project runs **Next.js 16.4 / React 19.3** — newer than most training data. APIs and conventions may differ (e.g. route `params` is a `Promise` and must be awaited). Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`01-app/` covers the App Router) and heed deprecation notices.

## Commands

- `npm run dev` — dev server (Turbopack) on http://localhost:3000
- `npm run build` — production build (also the main type-check)
- `npm run start` — serve the production build
- `npm run lint` — ESLint 9 flat config (`eslint.config.mjs`, Next core-web-vitals + TypeScript rules)

- `npm run test:e2e` — Playwright browser tests in `e2e/` (starts or reuses the dev server). There is no unit-test framework configured.

## Environment

`.env` needs:
- `MONGODB_URI` — required; `lib/mongodb.ts` throws at import time if it's missing.
- `NEXT_PUBLIC_CLARITY_PROJECT_ID` — Microsoft Clarity analytics (`Components/Clarity.tsx`, mounted in the root layout).
- `NEXT_PUBLIC_API_URL` — external product backend; defaults to `http://localhost:4001` when unset.

## Architecture

Marketing/e-commerce site for Alpha Male (men's wellness brand). Two separate data sources:

1. **External product API** (`NEXT_PUBLIC_API_URL`, a separate backend service, not in this repo). Fetched directly with `fetch(..., { cache: "no-store" })` from:
   - `Components/Home/Homepage.tsx` (async server component) → `GET /product?page=1&limit=12`
   - `Components/Home/FeaturedProducts.tsx` (client component) → `GET /product/hero`
   - `app/products/[id]/page.tsx` → `GET /product/info/:id` (404 or `!isActive` → `notFound()`)

   Response shape is the `Product` interface in `types/product.ts`.

2. **Local MongoDB via Mongoose** — used only by this app's own API routes for lead capture:
   - `app/api/subscribe/route.ts` → `models/Subscription.ts`
   - `app/api/early-access/route.ts` → `models/EarlyAccess.ts`

   Routes call `connectDB()` from `lib/mongodb.ts` (connection cached on `globalThis` to survive hot reload) and return `{ success, message }` JSON with appropriate status codes.

### Routes

- `/` (`app/page.tsx`) — the "launching soon" page: a large client component with the email-subscribe and early-access forms.
- `/home` (`app/home/page.tsx`) — the new full storefront homepage, assembled in `Components/Home/Homepage.tsx` (NavBar, Banner, ProductShowcase, FeaturedProducts, ImageComparison, TrustSection, FAQ, Footer). This is under active development on `feature/website-page`.
- `/products/[id]` — product detail page, rendered by `Components/Product/ProductBuySection.tsx`.
- `/policies/*` — static policy pages.
- `app/products/page.tsx` is currently empty; `app/test/` is a scratch page.

### Conventions

- Components live in `Components/` (capital C) and are imported via the `@/*` alias mapped to the repo root (e.g. `@/Components/Faqs`, `@/lib/mongodb`).
- Styling is Tailwind CSS v4, wired through Turbopack via a `@tailwindcss/turbopack` loader rule in `next.config.ts` (there's no PostCSS config). Theme tokens are in `app/globals.css` under `@theme` (`font-heading` = Cinzel, `font-body` = Montserrat, loaded via `next/font/google` in `app/layout.tsx`). Brand colours, fonts and their tokens are defined in `BRAND_GUIDELINES.md`; read it before any UI change.
- `app/fonts.css` defines custom classes such as `.silver-text`, but its `@import` in `globals.css` is commented out, so those classes currently have no effect even though `app/page.tsx` and several `Components/` files use them. Define new shared styles in `globals.css`.
- The product API base URL (`NEXT_PUBLIC_API_URL || "http://localhost:4001"`) is redeclared in each of the three fetching files; there's no shared API client.
- Icons come from `lucide-react`.
- `next.config.ts` sets `allowedDevOrigins` for LAN-device testing; add an IP there to reach the dev server from another device.

## Creative / animated pages (skills)

Whenever a task asks for a creative, animated, cinematic, interactive, 3D, scroll-driven or "Awwwards-style" page, section or component, **use these skills together** (invoke every one that applies before writing code):

| Skill | Source | Covers |
|---|---|---|
| `frontend-design` | Official plugin `frontend-design@claude-plugins-official` (enabled in `.claude/settings.json`) | Art direction, typography, layout, micro-interactions. Read with `.claude/creative/art-direction.md`: **`BRAND_GUIDELINES.md` overrides the plugin's palette/font freedom.** |
| `scroll-animation` | `.claude/skills/scroll-animation/` | GSAP, ScrollTrigger, SplitText, Lenis, pinning, horizontal scroll, parallax, motion paths, image sequences, transitions. |
| `threejs-webgl` | `.claude/skills/threejs-webgl/` | Three.js, React Three Fiber, Drei, GLTF models, shaders, particles, 3D fallbacks. |
| `creative-motion` | `.claude/skills/creative-motion/` | Motion (`motion/react`), springs, pendulums, Matter.js physics, magnetic/cursor/hover effects, masks, split-screen stories. |

Shared references for all of them: `.claude/creative/dynamic-sections.md` (backend-driven section registry, config contract, validation, lifecycle), `.claude/creative/art-direction.md`, `.claude/creative/browser-testing.md`.

Non-negotiables for this work:

- Pages are **dynamic**: copy, media, model URLs, CTAs, section order, theme and animation settings come from the backend. No business content hardcoded in animation components. Fetch and validate in server components; animation components are client leaves that receive props.
- Build on the existing section system (`Components/Campaign/config.ts` + `SectionRenderer.tsx`, shared with the admin repo) and existing APIs. **Don't invent endpoints, fields or section types**; a new type needs a backend schema change and the user's approval.
- Validate every backend value (allowlists, clamped numbers, `#rrggbb` colours, trusted media hosts, safe hrefs). Never execute backend-provided code, CSS, GLSL or HTML.
- Respect `prefers-reduced-motion`, mobile fallbacks, cleanup on unmount/route change, and 60fps-friendly transforms.
- Verify in a real browser with Playwright (`npm run test:e2e`, config `playwright.config.ts`, specs in `e2e/`, projects desktop/tablet/mobile). A successful build alone is not done.

Installed for this: `gsap` + `@gsap/react`, `lenis`, `motion`, `three` + `@react-three/fiber` + `@react-three/drei`, `matter-js`, and dev `@playwright/test` (Chromium only). Rapier is intentionally not installed (add only for an approved 3D-physics need).
