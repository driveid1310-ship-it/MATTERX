# MATTERX Brand Guidelines

## 1. Canonical Identity
MATTERX uses a single, geometric, three-facet **split isometric cube mark** representing material structure, transformation planes, and cross-disciplinary synthesis. No alternate icons or generic atom symbols may replace it.

## 2. Canonical Assets
- **Inline React component:** `frontend/src/components/ui/Logo.tsx` (`<LogoMark />` and `<Logo />`)
- **Favicon:** `frontend/public/favicon.svg`
- **Standalone Mark SVG:** `frontend/public/brand/matterx-mark.svg`
- **Dark-Background Lockup:** `frontend/public/brand/matterx-lockup-dark.svg` (Obsidian Monograph `#090B0E`)
- **Light-Background Lockup:** `frontend/public/brand/matterx-lockup-light.svg` (Archival Paper `#F7F6F2`)

## 3. Color Palette (Mark)
| Facet | Hex | Role |
|---|---|---|
| Top plane | `#3DD6B5` | Verdigris highlight |
| Right plane | `#2A9D8F` | Primary teal midtone |
| Left plane | `#1F6F68` | Deep structural shadow |

Wordmark color:
- Dark background: `#F1F5F9` (or CSS `text-ink`)
- Light background: `#0F172A` (or CSS `text-ink`)

## 4. Typography & Clear Space
- Wordmark font: **Space Grotesk**, weight **700**, uppercase, letter-spacing `0.12em` (`+4px` at `26px` SVG scale).
- Minimum size: `16px` for mark only (`LogoMark`), `20px` mark height for full lockup.
- Maintain clear space equal to at least `25%` of the mark width on all sides.
- Do not add drop shadows, outer glows, gradients, or distort facet proportions.
