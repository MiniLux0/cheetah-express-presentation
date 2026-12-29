# Cheetah Express Presentation — Visual & Interaction Spec (Design System)

Synthesized from:
- Official CheetahDesk assets (`猎豹驿站-蓝金色卡.svg`, `parcel-flow.html`, `station-insights.html`)
- `ui-ux-pro-max` (Minimalism & Swiss Style + Real-Time/Operations pattern)
- `frontend-design` (Anti-AI restraint, distinct per-slide layouts, user-triggered motion)

## 1. Color Tokens (WCAG AAA 7.05:1 blue-on-gold verified)
- `--bg-canvas: #F1F5FA` (same canvas as team's own HTML docs)
- `--bg-surface: #FFFFFF`
- `--bg-subtle: #EEF4FB`
- `--brand-blue: #183677` (深钴蓝 — primary headers, cover/closing, key structural anchors)
- `--brand-blue-mid: #235EC4` (secondary chart/highlight accent)
- `--brand-gold: #FFC12F` (猎豹金 — active tabs, progress bar, key badges, accent dividers)
- `--brand-gold-soft: #FFF1CD` (soft badge surface)
- `--ink-primary: #122943`
- `--ink-muted: #536B82`
- `--border-line: #DCE5EE`
- `--cell-changed: #E7EEFF` (table cell state-change highlight)
- `--status-ok: #157347` / `--status-ok-bg: #E8F5EE`
- `--status-err: #B42318` / `--status-err-bg: #FDECEB`

## 2. Typography
- Primary UI & CJK: `"Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", system-ui, sans-serif`
- Display numerals / codes (`3-2-1868`, `66/66`): `"Bahnschrift", "DIN Alternate", "Segoe UI", sans-serif` with `font-variant-numeric: tabular-nums`
- Technical identifiers (only inside collapsible inspection drawers): `"Consolas", "Cascadia Mono", monospace`

## 3. Anti-AI Restraint Rules
1. Zero neon/purple gradients, zero glassmorphism blur washes, zero floating particles.
2. Zero emojis as structural icons — use crisp SVG / project Lucide icons only.
3. No repeated identical 3-card SaaS grid across slides — every slide has a distinct composition:
   - Slide 1: Asymmetric 45/55 split (solid `#183677` brand column + framed `Cheetah-Login.mp4`)
   - Slide 2: Left pain-to-solution comparison rows + right interactive 3-identity relationship diagram
   - Slide 3: Horizontal 3-tier engineering flow + bottom click-to-inspect drawer
   - Slide 4: Top linear process strip + interactive 2-step scan/card state-table simulator (`parcel-flow.html` DNA)
   - Slide 5: Desktop window chrome tabbed gallery + 8→12→13 rack toggle + click-to-zoom Lightbox
   - Slide 6: 2×2 clean numbered innovation grid (4 plain-language items) + bottom tabular KPI verification bar
   - Slide 7 (optional): Solid `#183677` closing canvas with vector logo, 3 takeaway lines, Q&A prompt
4. Motion discipline: `200ms–260ms cubic-bezier(0.22, 1, 0.36, 1)` on user actions & slide switches; honor `prefers-reduced-motion: reduce`.
5. 100% offline self-contained (`index.html` + `css/` + `js/` + `assets/`), zero external CDN links required.
