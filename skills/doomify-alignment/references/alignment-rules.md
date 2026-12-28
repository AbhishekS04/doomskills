# Alignment, Spacing, Padding & Layout Reference

Self-contained engineering rules for `doomify-alignment`. Run [`scripts/verify-design-math.ts`](../scripts/verify-design-math.ts) when verifying button geometry or concentric radii.

---

## 1. The 4px Grid & Spatial Proximity Law (`MUST`)

Snap all layout spacing to the **4px base grid** (`0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128px`). Reserve `2px` strictly for optical micro-nudges.

Enforce the monotonic **Proximity Inequality** across every screen:
$$d_{\text{inner}} \;<\; d_{\text{sibling}} \;<\; d_{\text{section}}$$

| Tier | Role | Typical Range |
|---|---|---|
| **`d_inner`** | Tight coupling: `<label>` ↔ `<input>`, icon ↔ text, title ↔ subtitle | `4–8px` |
| **`d_sibling`** | Related peers: card gutters, form fields, card internal padding | `12–24px` |
| **`d_section`** | Major structural bands: hero ↔ features ↔ pricing (or mobile section breaks) | `24–32px` (mobile) / `48–128px` (desktop) |

### Density Reference
| Token | `compact` | `comfortable` (Default) | `spacious` |
|---|---|---|---|
| Control height (`md`) | `32px` *(keep `≥44pt` touch)* | `40px` | `48px` |
| Table / list row height | `34px` | `44–48px` | `56px` |
| Card padding | `12–16px` | `20–24px` | `28–32px` |
| Stack gap | `8–12px` | `16px` | `24px` |

---

## 2. Optical Alignment Rules (`CRAFT`)

1. **Single-Line Icon + Text:**
   - Web: `display: inline-flex; align-items: center; gap: 8px;` with `line-height: 1` (or `1.25`) on label and `flex-shrink: 0` on SVG.
   - RN: `flexDirection: 'row', alignItems: 'center', gap: 8` + `includeFontPadding: false` on Android text.
2. **Multi-Line List Item + Icon (Never Center to Full Paragraph!):**
   - Web:
     ```css
     .feature-item { display: flex; align-items: flex-start; gap: 8px; }
     .feature-item svg { height: 1lh; width: 20px; flex-shrink: 0; }
     ```
   - RN: `alignItems: 'flex-start'` + icon `marginTop: Math.round((lineHeight - iconSize) / 2)`.
3. **Optical Button & Keycap Padding:**
   - Horizontal padding **`MUST`** exceed vertical padding ($p_x \approx 1.75\text{–}2.0 \times p_y$, snapped to `4px`).
   - **Leading-Icon Compensation:** Reduce leading horizontal padding by **`4px`** when a leading icon is present (`padding-inline-start: calc(var(--px) - 4px)`).
   - **Standard Heights:** `sm 32px`, `md 40px`, `lg 48px` (mobile primary CTAs **`MUST`** be `48pt/dp` visual height). Verify via `node scripts/verify-design-math.ts optical-button <font_px> --size sm|md|lg`.
   - **Inline `<kbd>` Keycaps Inside Buttons:** Match the keycap's vertical/right inset to the button's inner rhythm (`gap: 8px`, right padding `≥ 8–10px`, never flush against the button border).
4. **Geometric Center vs. Visual Centroid:**
   - Shift play triangles (`▶`) inside circles **`+8–10%` of the triangle glyph width** to the right (e.g., `translateX(2px)` on a `20–24px` triangle inside a `40px` circle).
   - Enable `hanging-punctuation: first last;` on Web editorial pull-quotes.

---

## 3. Structural Alignment Anti-Patterns (`MUST` Fix)

1. **Vertical Dead Voids in Uneven Columns:**
   - **Bug:** Using `justify-between` inside a multi-column card/panel when a sibling column expands (e.g., an open table or tall chart) stretches a `150–250px` empty black/white void between the title and the visual.
   - **Fix:** Use `justify-start` with explicit `16–24px` gaps inside variable-height panels. Only use `mt-auto` to align bottom footers across equal-density summary cards.
2. **Asymmetric Toolbar / Filter Bar Baselines:**
   - **Bug:** A floating `<label>` above a right-aligned search input with no matching label above left-aligned filter pills creates uneven headroom.
   - **Fix:** Align filter pills and search input on one clean horizontal baseline (`align-items: center`), using `aria-label` + visible search icon or matching headers on both sides.
3. **Cramped Multi-Column Splits Inside Narrow Containers:**
   - Do not force 2 dense interactive panels side-by-side inside a `<880px` wrapper (`<400px` per pane). Either widen the workbench container (`1080–1280px`) or stack panels cleanly when `@container` width drops below `720px`.

---

## 4. Concentric Border Radii (`MUST`)

Run `node scripts/verify-design-math.ts radius <outer_px> <padding_px>`:
- **Tight Bezels, Frames & Pill Shells (`p < r_outer` and `p ≤ 24px`):**
  $$r_{\text{inner}} = r_{\text{outer}} - p$$
  *(Example: `16px` outer bezel + `8px` padding → `8px` inner frame; `24px` mobile card + `16px` padding → `8px` inner well.)*
- **Deep Cards (`p >= r_outer` or `p > 24px`):** Do **not** collapse inner buttons/inputs to `0px`! Assign them an independent semantic control radius (`--radius-control: 6px` or `8px`).

---

## 5. Grids, Overflow Guards & Touch Targets (`MUST`)

| Viewport | Width | Margin ($M$) | Cols ($N$) | Gutter ($g$) |
|---|---|---|---|---|
| **Desktop XL** | `1440px` | `80px` | `12` | `24px` |
| **Desktop Std** | `1280px` | `64px` | `12` | `24px` |
| **Laptop** | `1024px` | `48px` | `12` | `20px` |
| **Tablet** | `768px` | `32px` | `8` | `20px` |
| **Mobile (Web & RN)** | `360–390px` | `16px` | `4` | `16px` |

- **Zero Horizontal Overflow:**
  - Web: Use `grid-template-columns: repeat(N, minmax(0, 1fr))` (never raw `1fr`), add `min-w-0` on every flex child containing text/code/badges, and use `@container` queries (`container-type: inline-size`) on reusable cards.
  - RN: Add `flex: 1, minWidth: 0` on text flex rows paired with `numberOfLines={1}` (`ellipsizeMode="tail"`), wrap screens with `react-native-safe-area-context`, and test `360×800`, `375×667`, `390×844`, plus `1.5×` Dynamic Type.
- **Interactive Target Minimums:**
  - Desktop Web: `≥ 24×24px` WCAG 2.2 floor (`≥ 32×32px` recommended for icon buttons).
  - Mobile Web & iOS: `≥ 44×44pt` (expand compact icon buttons via `::after { inset: -6px }` or RN `hitSlop`).
  - Android: `≥ 48×48dp` (`48dp` visual height for primary CTAs).
