# Art direction for creative pages (shared reference)

Project supplement to the official `frontend-design` plugin skill. That skill pushes for a
distinctive point of view; **this site's brand rules limit the palette and fonts**. When they
conflict, `BRAND_GUIDELINES.md` wins:

- Colours: brand navy + the neutrals in `@theme` (`app/globals.css`). Use tokens
  (`bg-brand-navy`, `text-palladium`, `var(--color-brand-navy)`), never hex. Pending accent
  tokens are not to be spread into new UI without approval.
- Type: Cinzel (`font-heading`, h1/h2, 600) and Montserrat (`font-body`). No other families,
  no ad-hoc font imports. Distinctiveness comes from **scale, spacing, rhythm, cropping and
  motion**, not from new fonts or colours.
- Contrast: WCAG AA for every text/background pair, including text over video, 3D and
  parallax imagery (add a token-based overlay if needed).
- Backend themes (`#rrggbb` page themes) are allowed only through the existing
  `lib/page-theme.ts` mechanism.

## Creative direction standards

- **One idea per page.** Pick the story first (e.g. "depth" for an ocean dive, "rhythm" for a
  pendulum), then choose motion that expresses it. Every animation must explain, reveal, guide
  or reward; decoration-only motion is cut.
- **Typography as image.** Large Cinzel display lines with tight leading, cropped at the
  viewport edge, line-by-line mask reveals; Montserrat in small caps-tracked labels
  (`tracking-[0.2em] uppercase text-xs`) for rhythm.
- **Asymmetric layouts.** 12-column grid with offset starts (`col-start-2 col-span-5` /
  `col-start-8 col-span-4`), split screens with one pinned side, overlapping media and type,
  generous negative space.
- **Hierarchy.** One dominant element per viewport. Secondary information arrives later in
  the scroll, not at the same time.
- **Pacing.** Alternate dense and quiet sections; a pinned sequence should be followed by a
  calm, short section.
- **Micro-interactions.** Magnetic CTAs, underline draws, cursor-aware media, tactile press
  states: subtle (≤ 8px movement, ≤ 300ms) and consistent across the page.

## Avoid

Generic hero + 3-card grid + testimonial carousel layouts; gradient-everything; glassmorphism
without reason; every container rounded; identical fade-up on every element; random parallax;
3D for its own sake; hardcoded product copy; stock "AI website" patterns (big number + small
label + gradient accent) unless it is genuinely the best option.

## Responsive

Design mobile as its own composition, not a squashed desktop: stack split screens, replace
pinned horizontal scrolls with native swipe rows, swap 3D for a poster/video, reduce parallax
distance. Breakpoints follow Tailwind defaults used in the repo (`sm`, `lg`).

## Before finishing

Run the checklist at the end of `BRAND_GUIDELINES.md`, then
`.claude/creative/browser-testing.md`.
