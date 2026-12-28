# Mathematical UI Engineering, Style Spectrum & Craft Tradeoffs

Replace visual guesswork with deterministic formulas, optical compensation, and verifiable numbers. Run [`scripts/verify-design-math.ts`](../scripts/verify-design-math.ts) instead of estimating values mentally.

---

## 1. Spatial Proximity Inequality Law (`MUST`)

Maintain strict monotonic hierarchy across every screen:
$$d_{\text{inner}} \;<\; d_{\text{sibling}} \;<\; d_{\text{section}}$$

- **`d_inner` (Tight Coupling):** `4–8px` (label ↔ input, icon ↔ label, title ↔ subtitle).
- **`d_sibling` (Group / Grid Gutter):** `12–24px` (form fields, adjacent cards, internal card padding).
- **`d_section` (Major Band Separation):** `24–32px` (mobile compact sections) to `48–128px` (desktop marketing bands).

Snap all layout spacing to the **4px grid** (`space.0..32` → `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128px`); reserve `2px` (`space.0.5`) solely for optical micro-adjustments.

---

## 2. Optical vs. Mathematical Alignment (`CRAFT`)

- **Single-line Text + Icon:** `display: inline-flex; align-items: center; gap: 8px;` with `line-height: 1` (or `1.25`) on label and `flex-shrink: 0` on SVG.
- **Multi-line List Item + Icon (Web):** Align the icon to line 1 (never center vertically to the full paragraph):
  ```css
  .feature-item { display: flex; align-items: flex-start; gap: 8px; }
  .feature-item svg { height: 1lh; width: 20px; flex-shrink: 0; }
  ```
  *(On React Native, use `alignItems: 'flex-start'` and nudge icon `marginTop: Math.round((lineHeight - iconSize) / 2)` so it centers cleanly on line 1.)*
- **Icon-to-Font Ratio:** `12px text → 14px icon`, `14px → 16px`, `16px → 20px` (snapped to locked size steps `14 | 16 | 20 | 24 | 32 | 40`).
- **Optical Button & Keycap Padding:** Horizontal padding **`MUST`** exceed vertical padding ($p_x \approx 1.75\text{–}2.0 \times p_y$, snapped to `4px`). Reduce leading padding by **`4px`** when a leading icon is present (`padding-inline-start: calc(var(--px) - 4px)`). Give inline `<kbd>` keycaps inside buttons balanced breathing room from the button's outer edge (never flush against the border). Target standard `4px`-grid heights (`sm 32 / md 40 / lg 48px`; mobile primary CTAs **`MUST`** be `48px` visual height).
- **No Vertical Dead Voids in Uneven Grids (`MUST`):** Never use `justify-between` inside multi-column cards or split panels when a sibling column can expand dynamically (e.g., an expanding table or chart), which stretches huge empty gaps between headings and content. Anchor panels top-down (`justify-start`) with consistent `16–24px` gaps; only push card footers with `mt-auto` inside equal-density grids.
- **Toolbar & Filter Row Baseline Symmetry (`SHOULD`):** When pairing a left pill filter group with a right search input, align controls on one clean horizontal baseline—avoid orphan labels floating above only one side.
- **Visual Centroid:** Shift play triangles (`▶`) inside circles **`+8–10%` of the triangle glyph width** to the right (e.g., `translateX(2px)` on a `20–24px` triangle inside a `40px` circle). Use `hanging-punctuation: first last;` on Web editorial pull-quotes.

---

## 3. Typography Math: Web `clamp()` & React Native Rules

### Modular Scale Ratio ($r$) by Product Density
- **Dense SaaS / Dashboards / Mobile Utilities:** `1.125` (Major Second) or `1.200` (Minor Third)
- **Marketing / Landing Pages:** `1.250` (Major Third) or `1.333` (Perfect Fourth)
- **Editorial / Portfolio / Luxury:** `1.414` (Augmented Fourth) or `1.500` (Perfect Fifth)

### Web Fluid `clamp()` Formula (`375px → 1440px`)
$$m = \frac{y_2 - y_1}{x_2 - x_1}, \qquad b = y_1 - m \cdot x_1, \qquad \text{clamp}\!\left(\frac{y_1}{16}\text{rem},\; \frac{b}{16}\text{rem} + (100m)\text{vw},\; \frac{y_2}{16}\text{rem}\right)$$

**`MUST` [Web]** include a `rem` component in the middle value so `200%` browser text zoom scales cleanly (WCAG 1.4.4). Verify custom ranges via `verify-design-math.ts clamp <min> <max>`.

| Role | Min (`375px`) | Max (`1440px`) | Verified Web CSS `clamp()` |
|---|---|---|---|
| **Display Hero (H1)** | `36px` | `64px` | `clamp(2.25rem, 1.6338rem + 2.6291vw, 4.0rem)` |
| **Section Heading (H2)** | `28px` | `44px` | `clamp(1.75rem, 1.3979rem + 1.5023vw, 2.75rem)` |
| **Card Subheading (H3)** | `20px` | `28px` | `clamp(1.25rem, 1.0739rem + 0.7512vw, 1.75rem)` |
| **Editorial Body** | `16px` | `18px` | `clamp(1.0rem, 0.956rem + 0.1878vw, 1.125rem)` |
| **Section Padding** | `48px` | `96px` | `clamp(3.0rem, 1.9437rem + 4.507vw, 6.0rem)` |

### Inverse Line-Height, Tracking & Wrapping
| Band | Relative Ratio | Tracking (Web / RN) | Rules |
|---|---|---|---|
| **Display (`34–72px`)** | `1.05–1.12` | `-0.03em` to `-0.02em` / `-0.7 to -0.5` | Web: `text-wrap: balance;` |
| **Headings (`20–32px`)** | `1.15–1.25` | `-0.02em` to `-0.01em` / `-0.3 to -0.1` | Web: `text-wrap: balance;` |
| **Body (`14–18px`)** | `1.45–1.60` | `0` | Web: `text-wrap: pretty; max-width: 65ch;` |
| **UI Labels / Buttons (`13–15px`)** | `1.20–1.35` | `0` | Web: `white-space: nowrap;` on buttons |
| **All-Caps Eyebrows (`11–12px`)** | `1.30–1.40` | `+0.06em` to `+0.10em` / `+0.7 to +1.0` | Always add positive tracking |
| **KPIs / Tables / Prices** | `1.10–1.30` | `-0.01em` / `-0.1` | Web: `font-variant-numeric: tabular-nums;` · RN: `fontVariant: ['tabular-nums']` |

### React Native Typography & Surface Rules (`MUST` for RN)
- **Absolute `lineHeight`:** Never pass CSS unitless ratios (`1.25`) to RN `lineHeight` — always compute absolute `pt`/`dp` snapped cleanly (`fontSize: 15, lineHeight: 22`).
- **Absolute `letterSpacing`:** Pass numeric `pt`/`dp` values, not CSS `em` strings.
- **Android Vertical Optical Centering:** Set `includeFontPadding: false` (and `textAlignVertical: 'center'` on single-line inputs) on Android so button/badge labels don't sit optically low.
- **Dynamic Type:** Keep `allowFontScaling={true}` globally; cap with `maxFontSizeMultiplier={1.5}` only on fixed-height chrome (bottom tab labels) so UI never breaks.
- **Hairlines & Elevation:** Use `StyleSheet.hairlineWidth` (or `1`) for subtle dark borders; pair iOS `shadowColor/shadowOffset/shadowOpacity/shadowRadius` with Android `elevation` in Light mode, and tonal surface steps + `1px` translucent borders in Dark mode.

---

## 4. Grid, Breakpoints & Container Queries

$$w_{\text{col}} = \frac{(W_{\text{viewport}} - 2M) - (N - 1)g}{N}, \qquad w_{\text{span}(k)} = k \cdot w_{\text{col}} + (k - 1)g$$

| Viewport | Width | Margin ($M$) | Content ($W$) | Cols ($N$) | Gutter ($g$) |
|---|---|---|---|---|---|
| **Desktop XL** | `1440px` | `80px` | `1280px` | `12` | `24px` |
| **Desktop Std** | `1280px` | `64px` | `1152px` | `12` | `24px` |
| **Laptop** | `1024px` | `48px` | `928px` | `12` | `20px` |
| **Tablet** | `768px` | `32px` | `704px` | `8` | `20px` |
| **Mobile (iOS/Android)** | `360–390px` | `16px` | `328–358px` | `4` | `16px` |

- **`SHOULD` [Web]** Use `container-type: inline-size` (`@container`) on reusable cards/widgets.
- **`MUST` [Web]** Use `minmax(0, 1fr)` (never raw `1fr`) in CSS Grid tracks and `min-w-0` (`minWidth: 0` on RN) on flex children so long strings never overflow.
- **`SHOULD` [Web]** Include `<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">` for mobile web keyboard safety.

---

## 5. Perceptual Color (OKLCH), WCAG 2.2 & Surface Craft

- **Why OKLCH:** Equal lightness $L$ guarantees consistent perceived brightness across hues. Always gamut-clamp chroma into sRGB (`verify-design-math.ts ramp --mode brand|neutral` and `oklch <L> <C> <H>`).
- **Contrast Thresholds (`MUST`):** Verify every pair with `verify-design-math.ts contrast <fg> <bg> [--alpha <0..1>]`:
  - Normal text: `≥ 4.5:1` (AAA target `≥ 7.0:1`)
  - Large text (`≥ 24px` or `≥ 18.66px` bold), UI borders, focus rings & chart series: `≥ 3.0:1`
- **Tinted Neutrals:** Inject subtle brand-hue chroma (`C = 0.004–0.012`) into neutrals (`--mode neutral` in `verify-design-math.ts ramp`). Avoid harsh raw `#000000` on `#FFFFFF` unless an explicit brutalist/Swiss brief demands it.
- **Dark Mode Surfaces:** Default to tinted near-black (`L = 0.14–0.18`), lift cards `+0.03–0.04 L` (`925` stop), lift modals/sheets `+0.06–0.08 L` (`900` stop), and add `1px solid rgba(255,255,255,0.08)` hairlines instead of muddy drop shadows. Apply `-webkit-font-smoothing: antialiased` on high-DPI dark web surfaces.
- **Text Over Saturated Fills:** Never put muddy grey text on colored surfaces; tint text toward the surface hue or test `mix-blend-mode: plus-lighter` while verifying `≥ 4.5:1`.

---

## 6. Concentric Radii & Hue-Matched Layered Shadows

- **Concentric Radius Rule:** Apply $r_{\text{inner}} = \max(0, r_{\text{outer}} - p)$ for **tight nested frames, bezels, and pill shells where `p < r_outer` and `p ≤ 24px`** (e.g., `16px` bezel with `8px` padding → `8px` inner frame; `24px` card with `16px` padding → `8px` inner well).
  - **Independent-Surface Exception:** When `p >= r_outer` or `p > 24px` (e.g., an `8px` editorial card with `24px` padding), do **not** collapse inner buttons/inputs to `0px`; assign them their independent semantic radius token (`--radius-control`).
- **Single-Light-Source Layered Shadows (Light Mode):** Maintain one constant $x:y$ light angle across the page, stack 2–3 shadows with increasing blur and softer alpha, and tint the shadow hue to the canvas (never pure black).

---

## 7. Damped Harmonic Springs & Motion Discipline

- **Strict Rules (`MUST`):** Animate only `transform` and `opacity`; make all motion **interruptible** mid-flight; **never animate `100+/day` power actions** (`⌘K`, keyboard shortcuts); **never scale popovers/modals from `0`** (use `scale(0.95) + opacity: 0` with trigger-aware `transform-origin`).
- **Duration Tiers (Zero Contradiction):**
  - **Routine Micro-Controls** (hover, press, switches, active tab pills, tooltips): **`120–230ms`** (`Snappy Micro` spring or fast `ease-out`).
  - **Overlays & Containers** (modals, popovers, drawers, mobile bottom sheets): **`180–300ms`** (`Standard UI` `267ms`, `Gentle Sheet` `286ms`, or CSS drawer `300ms`).
  - **Editorial / Showcase Choreography** (page chapter reveals, consumer hero moments — never frequent controls): **`250–380ms`** smooth `ease-out`, gated by reduced motion.
- **Verified Spring Presets (`m = 1.0`):**
  | Preset | Stiffness ($k$) | Damping ($c$) | $\zeta$ | Overshoot | Settling ($t_s$) | Use Case |
  |---|---|---|---|---|---|---|
  | **Snappy Micro** | `400` | `35` | `0.875` | `0.34%` | `229ms` | Switches, active tab pills, press feedback |
  | **Standard UI** | `300` | `30` | `0.866` | `0.43%` | `267ms` | Modals, popovers, dropdowns |
  | **Gentle Sheet** | `220` | `28` | `0.944` | `0.01%` | `286ms` | Side drawers, mobile bottom sheets |
  | **Playful Consumer** | `300` | `18` | `0.520` | `14.8%` | `444ms` | Stickers, avatars, celebratory badges *(never B2B tables)* |
- **CSS Easing Curves:** Fast UI `cubic-bezier(0.23, 1, 0.32, 1)` (`150–220ms`); Drawer/Sheet `cubic-bezier(0.32, 0.72, 0, 1)` (`280–320ms`).
- **Progressive Decay:** For repeat celebratory/onboarding animations, decay duration $d_n = \max(0, d_0(1 - n/N))$ so repeat users hit zero friction.
- **Lenis Smooth Scrolling (When Requested / Suggested by User):**
  - Install `lenis` (`import "lenis/dist/lenis.css"`) and remove CSS `scroll-behavior: smooth` from `html` so native smooth scroll never fights Lenis interpolation.
  - Drive Lenis via a clean `requestAnimationFrame` loop with exponential ease-out (`duration: 1.0–1.15s`), **auto-disable** when `prefers-reduced-motion: reduce` matches, **pause (`lenis.stop()`)** whenever a modal/drawer is open, mark inner scrollable modal containers with `data-lenis-prevent`, and intercept `#anchor` links cleanly via `lenis.scrollTo()`.

---

## 8. Minimal → Maximal Parameter Matrix

Translate aesthetic taste into concrete numbers before generating tokens. **Precedence Rule:** Explicit user choices from Phase 0 Intake (e.g., *Duotone icons on an Editorial page*) **always override** the matrix defaults below — simply adapt visual weight/opacity so the user's choice harmonizes with the chosen aesthetic band.

| Parameter | 1. Ultra-Minimal / Swiss | 2. Balanced Modern | 3. Editorial / Luxury | 4. Technical / Dense Pro | 5. Expressive / Maximal |
|---|---|---|---|---|---|
| **Whitespace Canvas %** | `65–85%` | `45–65%` | `55–75%` | `20–40%` | `25–50%` |
| **Type Scale ($r$)** | `1.250–1.333` | `1.250` | `1.414–1.500` | `1.125–1.200` | `1.333–1.500` |
| **Font Pairing** | 1 Neo-Grotesque (+ Mono) | 1 Clean Sans (+ Mono) | Serif Display + Humanist Sans | Crisp UI Sans + Tabular Mono | Bold Display + Clean Sans |
| **Color Count** | 1 Neutral + 1 Accent | 1 Neutral + 1 Brand + Semantic | Warm Paper + Deep Ink + 1 Accent | Cool Slate + Semantic Status | 2–3 Coordinated Hues + Tactile Surfaces |
| **Card Radius** | `0–6px` | `12–16px` | `0–8px` | `4–8px` | `16–24px` (or brutalist `0px` + `2px` border) |
| **Elevation Style** | `1px` hairlines, flat | 2–3 layer hue-matched shadows | Paper tonal contrast, minimal shadows | Tight `1px` hairlines | Layered shadows, grain/textures |
| **Section Gap (Desktop)** | `96–144px` | `64–96px` | `80–128px` | `32–48px` | `64–112px` |
| **Motion** | `ζ 0.90–1.0` (`≤180ms`) | `ζ 0.86–0.90` (`180–270ms`) | Smooth `ease-out` (`250–380ms` showcase; `≤220ms` UI) | `0–140ms` (instant feel) | `ζ 0.55–0.78` (tactile springs) |
| **Default Icon Mode** | Regular/Thin Outline | Outline + Fill active | Light/Thin Outline (`≥20px`) | Compact Outline (`16px`) | Duotone or Bold/Fill + Winkfold/Trazo |

---

## 9. Deterministic Craft Tradeoff Resolver

- **Restraint vs. Delightful Motion:** Productivity surfaces (`⌘K`, forms, tables, tabs) stay `0–200ms` with zero bounce. Marketing heroes, empty states, and consumer identity surfaces may use expressive motion — always gated by reduced motion.
- **Pure Black (`#000`) vs. Tinted Near-Black (`L = 0.14–0.18`):** Default to tinted near-black for SaaS/reading/desktop apps to prevent halation. Use pure `#000000` canvas only for explicit OLED-black mobile themes or stark monochrome editorial sites — and step cards up in lightness (`#101213` / `#212526`) with `1px` translucent borders instead of drop shadows.
- **Figma-First vs. Code-First:** Use Figma-First for multi-designer/stakeholder sign-off or existing Figma files; Code-First for solo/rapid web builds and interactive physics prototypes.
