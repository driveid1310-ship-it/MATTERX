# MATTERX — Redesign Engineering Audit

**Branch:** `feat/master-visual-redesign` (base commit `306a506`)  
**Audited URL:** `http://localhost:3000` (Backend API: `http://127.0.0.1:8000`)  

---

## 1. Accessibility & Usability Findings

### Defects Found & Fixed
1. **WAI-ARIA Keyboard Navigation & Focus Rings in `Tabs.tsx` (`frontend/src/components/ui/Tabs.tsx`):**
   - *Before:* `role="tab"` buttons lacked `ArrowLeft` / `ArrowRight` / `Home` / `End` keyboard navigation, `tabIndex` roving management, `aria-label` on `role="tablist"`, and `focus-visible` focus indicators.
   - *Fix:* Implemented roving `tabIndex`, arrow/Home/End keyboard navigation, `ariaLabel` on `role="tablist"`, `min-h-[38px]` touch target height, and `focus-visible:ring-2 focus-visible:ring-brand`.
2. **Dialog Semantics & Touch Target Size in `Dialog.tsx` (`frontend/src/components/ui/Dialog.tsx`):**
   - *Before:* Close button was `p-1` (~24×24px), lacked `focus-visible` styling, did not link `aria-describedby` when `description` was supplied, and ignored backdrop clicks.
   - *Fix:* Increased close button to `h-9 w-9` (`36×36px`) with `focus-visible` ring, wired `aria-describedby` via `React.useId()`, and enabled backdrop click-to-close.
3. **Authentication Modal Accessibility in `AuthProvider.tsx` (`frontend/src/components/layout/AuthProvider.tsx`):**
   - *Before:* Pressing `Escape` did not close the auth modal; form error and notice banners lacked live-region roles.
   - *Fix:* Added `Escape` key handler when `authModalOpen` is true, `role="alert"` on error messages, and `role="status"` on notice messages.
4. **Skip Link & Header Controls in `AppShell.tsx` (`frontend/src/components/layout/AppShell.tsx`):**
   - *Before:* Missing `"Skip to main content"` keyboard bypass link, `aria-expanded` on the mobile drawer button, and `focus-visible` rings on header icon buttons.
   - *Fix:* Added `sr-only focus:not-sr-only` skip link targeting `#main-content`, `aria-expanded={mobileOpen}` on the mobile menu button, and `focus-visible:ring-2 focus-visible:ring-brand` on header controls.

---

## 2. Scientific Data & Content Integrity Findings

Audited live `/api/v1/materials/pet` and `/api/v1/materials?limit=50` responses:
- **Catalog Coverage:** 35 total material profiles across 11 categories; all 35 have `evidence_quality` of `high` or `moderate`.
- **Unrouted Materials:** 11 of 35 materials (`borosilicate-glass`, `epdm`, `ethylene-glycol`, `hemp-fibre`, `mild-steel`, `natural-rubber`, `nylon-textile`, `sodium-hydroxide`, `sbr`, `ceramic`, etc.) currently have `routes_count = 0`; `/materials/[slug]` handles this cleanly with a `Process Overviews` fallback instead of a dead-end graph link.
- **PET LCI & Property Precision (Documented Discrepancies to Align in Content):**
  1. **PET Density Range:** `/api/v1/materials/pet` stores `Density (semi-crystalline)` as `1.37–1.4 g/cm3` at `23 °C` (noting `Amorphous ~1.33 g/cm3; crystalline up to ~1.45 g/cm3` in `uncertainty`), whereas the static PET preview on `/` displays `1.33–1.40 g/cm³` without distinguishing amorphous vs. semi-crystalline state.
  2. **PET LCI Benchmark Scope:** The curated `14.8 MJ/kg PCR PET` benchmark comes from `Franklin Associates / APR 2018` (`North America (U.S. LCI)`, cradle-to-gate cut-off allocation vs. `70.3 MJ/kg` virgin PET). Homepage mentions of `14.8 MJ/kg PCR PET` should consistently include its `(APR 2018, North America cradle-to-gate)` scope qualifier.
  3. **Unit Formatting:** API property units use ASCII `g/cm3` while UI prose uses `g/cm³`; normalizing display formatting in a helper is recommended.

---

## 3. Functional Quality Audit

All 8 end-to-end flows passed via `npx playwright test` against the live production frontend (`http://localhost:3000`) and FastAPI backend (`http://127.0.0.1:8000`):
1. **Homepage & Catalog Search:** Security headers (`nosniff`, `DENY`, `frame-ancestors 'none'`), categories, featured materials, and `C2H6O2` search → `/explorer?q=C2H6O2` passed.
2. **Material Explorer & Dossier Tabs:** Category filter (`plastics-polymers`), PET dossier navigation, all 5 tabs, and unrouted material fallback (`mild-steel`) passed.
3. **Transformation Explorer:** React Flow graph rendering, node inspection, and route switching (`cfrp-mild-solvolysis-illustrative`) passed.
4. **Compare Workbench:** Multi-route comparison table and preset switching (`Tires: Crumb Grinding vs. Pyrolysis`) passed.
5. **Research Assistant:** Deterministic retrieval with supporting references and safety restriction blocking unsafe queries passed.
6. **Material Scanner:** Invalid file type rejection (`File Validation Error`), PNG upload preview, and honest `Vision Provider Unavailable` epistemic message passed.
7. **Auth & Dashboard:** Registration, cookie-based session (no `localStorage` token), saving/removing PET, sign out, and sign in passed.
8. **Theme Toggle & Table/Card Switch:** Light/dark persistence and Explorer table/card toggle passed.

---

## 4. Responsive & Performance Audit

Checked all 8 routes (`/`, `/explorer`, `/materials/pet`, `/transformations`, `/compare`, `/assistant`, `/scanner`, `/dashboard`) in Chromium:
- **1440px Desktop:** Zero horizontal overflow on all 8 routes.
- **768px Tablet:** Zero horizontal overflow on all 8 routes.
- **390px Mobile:** Zero horizontal overflow on all 8 routes.
- **Reduced Motion:** `prefers-reduced-motion: reduce` renders static 3D hero geometry without animation loops.

---

## 5. Verification Summary

- `npm run typecheck`: **Passed** (0 errors)
- `npm run lint`: **Passed** (0 errors, 0 warnings)
- `npm run build`: **Passed** (10/10 routes compiled)
- `npx playwright test`: **8/8 passed** (7.5s)

---

## 6. Recommended Next Steps
1. Align the homepage PET dossier preview density label (`1.37–1.40 g/cm³` semi-crystalline, `~1.33 g/cm³` amorphous) and add the `Franklin Associates / APR 2018` scope note wherever `14.8 MJ/kg PCR PET` is referenced.
2. Add a lightweight unit-formatting helper (`g/cm3` → `g/cm³`) for property tables.
3. Continue expanding transformation routes for the 11 currently unrouted materials as scientific sources are curated.
