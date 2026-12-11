---
name: threejs-webgl
description: Three.js / React Three Fiber / Drei 3D and WebGL for the Alpha Male Next.js storefront. Use when building interactive 3D objects, GLTF/GLB product models, lighting and shadows, camera moves, custom shaders, particle systems, interactive environments, scroll- or mouse-controlled 3D, or WebGL performance/fallback work. Also use together with frontend-design, scroll-animation and creative-motion whenever the user asks for a creative/animated/Awwwards-style page, section or component that includes 3D.
---

# Three.js and WebGL (React Three Fiber + Drei)

## When to use

- A section whose core idea needs depth: a rotatable product model, an environment the camera
  travels through, particles, shader-driven backgrounds.
- Not for effects achievable with CSS/SVG/GSAP (parallax layers, masks, 2D motion). 3D must
  earn its bundle and battery cost.

## Read first

`.claude/creative/dynamic-sections.md`, `.claude/creative/art-direction.md`,
`BRAND_GUIDELINES.md`. For scroll coupling, the `scroll-animation` skill.

## Stack in this repo

| Package | Use |
|---|---|
| `three` 0.187 (+ `@types/three`) | Core. Import specific classes: `import { MathUtils, Color } from "three"`. |
| `@react-three/fiber` 9.8 | React renderer (`Canvas`, `useFrame`, `useThree`). Supports React 19.0–19.3; check its peer range before upgrading React. |
| `@react-three/drei` 10.7 | Helpers: `useGLTF`, `useTexture`, `Environment`, `Lightformer`, `ContactShadows`, `Float`, `PerformanceMonitor`, `AdaptiveDpr`, `Bounds`, `shaderMaterial`, `useProgress`, `View`. |

## Architecture in Next.js 16

```
page.tsx (server)            fetch + validate section (modelUrl, poster, camera presets…)
 └─ Interactive3D.tsx        "use client"; layout, copy, poster <img>, decides 3D vs fallback
     └─ Scene3D (dynamic, ssr:false)   <Canvas> + scene; receives validated props only
```

```tsx
// Interactive3D.tsx
"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false }); // ssr:false is only allowed in client components

export default function Interactive3D({ section, motion }: CreativeSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [mount3D, setMount3D] = useState(false);
  const media = section.content.media; // validated: kind "model", src on allowed host, poster

  useEffect(() => {
    const isMobile = matchMedia("(max-width: 1023px)").matches;
    const forcePoster = isMobile && section.layout.mobile?.variant === "poster"; // backend mobile override
    const capable = canUseWebGL() && !forcePoster && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!capable || !ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setMount3D(true), io.disconnect()),
                                        { rootMargin: "300px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [section.id]);

  return (
    <section className="relative">
      <h2>{section.content.heading}</h2>
      <div ref={ref} className="relative aspect-[4/5] lg:aspect-[16/10]">
        {media?.poster && <img src={media.poster} alt={media.alt ?? ""} className="absolute inset-0 size-full object-cover" />}
        {mount3D && media?.src && <Scene3D modelUrl={media.src} motion={motion} />}
      </div>
    </section>
  );
}

function canUseWebGL() {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}
```

The poster stays underneath until the model reports loaded (fade the canvas in), so there is
no blank box and no layout shift.

## Implementation rules

1. **Canvas setup**

   ```tsx
   <Canvas dpr={[1, 1.75]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0, 4], fov: 35 }}
           gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
           aria-hidden="true">
     <PerformanceMonitor onDecline={() => setDpr(1)} />
     <Suspense fallback={null}><Model url={modelUrl} /></Suspense>
   </Canvas>
   ```

   - Use `frameloop="demand"` + `invalidate()` for scenes that only change on interaction.
   - Stop rendering offscreen (`IntersectionObserver` → `frameloop="never"`) and when the tab
     is hidden.
   - One `<Canvas>` per page ideally; for several 3D slots use drei `View` with one canvas.
2. **Models (GLTF/GLB)**: `const { scene } = useGLTF(url, "/draco/")`. Copy the Draco decoder
   from `node_modules/three/examples/jsm/libs/draco/` to `public/draco/` when the first
   Draco model ships, so the decoder isn't fetched from Google's CDN. Optimize assets offline
   (Draco/Meshopt geometry, KTX2/WebP textures ≤ 2048px, target < 3 MB per model). Clone
   (`scene.clone()`) if the same model is used twice.
3. **Lighting**: prefer an environment map + 1–2 lights. Drei `Environment` presets download
   HDRs from a third-party CDN; use `<Environment files="/hdr/....hdr" />` (local) or
   `<Environment resolution={256}><Lightformer … /></Environment>`. Use `ContactShadows`
   (cheap) instead of real-time shadow maps unless shadows are the point; if used, one
   shadow-casting light, `shadow-mapSize` 1024.
4. **Animation loop**: mutate refs inside `useFrame((state, delta) => …)`; never `setState`
   per frame. Smooth with `MathUtils.damp(current, target, lambda, delta)` so motion is
   frame-rate independent.
5. **Scroll-controlled 3D**: a GSAP ScrollTrigger (outside the canvas) writes progress to a
   ref; `useFrame` reads it and damps camera/model values. Don't run two scroll systems.

   ```ts
   const progress = useRef(0);
   useGSAP(() => { ScrollTrigger.create({ trigger: root.current, start: "top top", end: "+=200%",
     pin: true, scrub: true, onUpdate: (s) => { progress.current = s.progress; } }); }, { scope: root });
   // in scene:
   useFrame((_, dt) => { group.current.rotation.y = MathUtils.damp(group.current.rotation.y, progress.current * Math.PI * 2, 4, dt); });
   ```
6. **Mouse-controlled 3D**: use `state.pointer` (−1…1) in `useFrame`, damped, with a small range
   (≤ 0.3 rad). Disable on touch devices; use gyroscope only with explicit permission UX.
7. **Custom shaders**: GLSL lives in the repo (`*.glsl.ts` string exports or drei
   `shaderMaterial`). The backend can choose a **preset key** and numeric uniforms (clamped),
   never shader source. Update uniforms in `useFrame`.
8. **Particles**: `<points>` with a `BufferGeometry` built in `useMemo` from a clamped count
   (desktop ≤ 20k, mobile ≤ 3k); animate in the vertex shader rather than on the CPU.
9. **Disposal**: R3F disposes objects it created on unmount. Dispose manually what you create
   imperatively (`new Texture`, render targets, `new ShaderMaterial` outside JSX). Call
   `useGLTF.clear(url)` if a model URL is swapped often by the backend.
10. **Brand**: canvas sits on token-based backgrounds; materials keep the product's authored
    colours; UI overlays follow `BRAND_GUIDELINES.md`.

## Dynamic API integration

- Backend supplies: model URL (+ mobile model URL), poster image, alt text, camera preset key,
  interaction mode (`"orbit" | "scroll" | "pointer" | "none"`), autorotate speed (clamped),
  environment preset key, background theme, and desktop/mobile overrides.
- Validate model/poster URLs with `safeMediaSrc` (trusted S3 hosts / site paths only) and
  `.glb`/`.gltf` extension. Invalid or missing model → poster-only layout.
- Key the scene by `section.id + modelUrl` so a changed URL remounts and old assets are released.
- Loading: poster + `useProgress` indicator (text, `aria-live="polite"`). Error: an error
  boundary around `<Canvas>` that falls back to the poster.

## Performance

- Code-split all 3D (`next/dynamic`, `ssr:false`), mount only near the viewport.
- Budget: < 100 draw calls, < 300k triangles desktop / < 100k mobile, textures ≤ 2048px.
- `dpr={[1, 1.75]}`, `PerformanceMonitor` → lower DPR or switch to poster on decline.
- Instancing (`<Instances>` / `InstancedMesh`) for repeated meshes.
- No post-processing by default; add only with a measured budget.
- Pause rendering when offscreen/hidden; check GPU memory doesn't grow across route changes.

## Mobile and low-power fallbacks

Fallback order: full scene → reduced scene (no shadows, lower DPR, fewer particles, smaller
model) → poster image/video. Choose via: WebGL2 support, `prefers-reduced-motion`, viewport
width, `navigator.hardwareConcurrency <= 4`, `(navigator as any).deviceMemory <= 4`, and
`PerformanceMonitor` decline. The backend's mobile config can force the poster.

## Accessibility

- Canvas is `aria-hidden`; meaning is carried by the real heading/text/alt next to it.
- Interactive controls (rotate, reset) are real buttons, keyboard operable, visible focus.
- Don't hijack the wheel inside the canvas (`OrbitControls enableZoom={false}`), so page scroll
  keeps working; touch: allow vertical page scroll (`touch-action: pan-y`).
- Reduced motion: no autorotate, no camera flights; static poster or still render.

## Testing checklist

Follow `.claude/creative/browser-testing.md`, plus:

- [ ] Model loads from the API URL; poster shows before and if it fails (block the model request with `page.route` to test).
- [ ] No WebGL errors/warnings in the console; canvas count is 0 after leaving the route.
- [ ] Mobile project: fallback path used where configured; no canvas when forced to poster.
- [ ] Scroll/pointer interactions damped and smooth; page scroll never trapped.
- [ ] FPS sample on desktop ≥ ~55 during interaction; no growing memory after 3 route round-trips.
- [ ] `npm run lint` and `npm run build` pass (no SSR import of `three`).

## Common mistakes

- Importing R3F/three in a server component or without `ssr:false` → `window` errors / huge server bundle.
- `setState` inside `useFrame`; creating `new Vector3()` every frame (allocate once in `useMemo`/refs).
- Unoptimized 20 MB GLBs, 4K textures, real-time shadows from several lights.
- Loading Draco/HDR assets from third-party CDNs by default.
- Rendering continuously while offscreen.
- Accepting shader code, arbitrary URLs, or unclamped counts from the backend.
- Using 3D where an image or video tells the story better.
