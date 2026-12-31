# MATTERX Brand Guidelines

## 1. Canonical Identity (Corrected)
The approved MATTERX mark is the **4-fold rotational woven knot emblem** (reference: 3rd icon in the 1st row of the user-provided brand sheet). Four identical sweeping teardrop/petal blades rotate at `0°`, `90°`, `180°`, and `270°` around `(50, 50)`, framing a clean circular central aperture separated by uniform negative-space channels.

> **Deprecated:** The earlier 3-facet split isometric cube mark has been completely removed from the repository, favicon, intro animation, and lockups.

## 2. Canonical SVG Path (`viewBox="0 0 100 100"`)
```svg
M6 22 C6 9 16 4.5 28 7.5 C45 12 57.5 25.5 61 41.5 C53.5 34 42 32 30.5 36.5 C25 38.5 20.5 41.5 17 43.2 C10.5 41 6 33 6 22 Z
```
Repeated with `transform="rotate(90 50 50)"`, `rotate(180 50 50)`, and `rotate(270 50 50)`.

## 3. Canonical Assets
- **Inline React component:** `frontend/src/components/ui/Logo.tsx` (`<LogoMark />` using `currentColor` / `text-brand-fg`, and `<Logo />`)
- **Favicon:** `frontend/public/favicon.svg` (`#2A9D8F`)
- **Standalone Mark SVG:** `frontend/public/brand/matterx-mark.svg` (`#2A9D8F`)
- **Dark-Background Lockup:** `frontend/public/brand/matterx-lockup-dark.svg` (Mark `#2CE5B8`, Wordmark `#F1F5F9`)
- **Light-Background Lockup:** `frontend/public/brand/matterx-lockup-light.svg` (Mark `#0B7A68`, Wordmark `#0F172A`)
- **Cinematic Intro:** `frontend/src/components/home/MatterxCinematicIntro.tsx` (4-blade diagonal assembly animation)

## 4. Typography & Usage Rules
- Wordmark font: **Space Grotesk**, weight **700**, uppercase, letter-spacing `0.12em` (`+4px` at `26px` SVG scale).
- Minimum size: `16px` for mark only (`LogoMark`), `20px` mark height for full lockup.
- Maintain clear space equal to at least `25%` of the mark width on all sides.
- Do not add drop shadows, gradients, distortions, or substitute alternate geometric/atom symbols.
