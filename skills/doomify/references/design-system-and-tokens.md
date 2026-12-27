# Design System Architecture, Tokens & Core Components

Build every UI on a 5-layer architecture: **(1) Design Tokens** → **(2) 11 Foundations** → **(3) Core Accessible Components** → **(4) Composition Patterns** → **(5) Parity, Testing & Governance**.

---

## 1. The Eleven Design System Foundations (`MUST`)

Define all 11 scales in a single token source before writing screen layouts:

| # | Foundation | Non-Negotiable Engineering Rule |
|---|---|---|
| 1 | **Color** | Define in **OKLCH**; verify every ink/surface pair against **WCAG 2.2 AA** (`≥4.5:1` normal text, `≥3.0:1` large text, UI controls & charts). |
| 2 | **Typography** | Max 1–2 families (+1 monospace). Enable `tabular-nums` on tables, KPIs, prices, and timers. Use fluid `clamp()` on Web and absolute `pt`/`dp` `lineHeight` on RN. |
| 3 | **Spacing** | Strict **4px base grid** (`space.0..32` → `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128px`). Reserve `space.0.5` (`2px`) solely for optical micro-nudges. |
| 4 | **Sizing & Targets** | Interactive targets **`MUST`** meet `≥24×24px` WCAG floor (`≥32×32px` recommended for desktop icon buttons), `≥44×44pt` (iOS HIG), and `≥48×48dp` (Android M3). |
| 5 | **Elevation & Shadows** | Hue-tinted layered shadows from 1 light source (light mode); tonal surface lift `+3–6% L` + `1px` translucent hairlines (dark mode). Add `border: 1px solid transparent` on shadowed web cards for Windows `forced-colors`. |
| 6 | **Border Radii** | Sharp (`0–2px`), technical (`4–6px`), modern (`8–12px`), soft (`16–24px`), pill (`9999px`). Enforce concentric nesting for tight frames/bezels where `p < r_outer` and `p ≤ 24px`. |
| 7 | **Borders & Strokes** | Interactive control borders (inputs, checkboxes, switches) **`MUST`** achieve `≥3:1` contrast; decorative dividers use `1px` (`StyleSheet.hairlineWidth` on RN) hairlines (`6–12%` ink alpha). |
| 8 | **Motion & Physics** | Animate only `transform` and `opacity`. Always honor `prefers-reduced-motion` (Web) and `AccessibilityInfo.isReduceMotionEnabled()` (RN). |
| 9 | **Breakpoints & Grids** | Web: `sm 640 / md 768 / lg 1024 / xl 1280 / 2xl 1536` + `@container` queries (`12/8/4` cols, prose `60–75ch`). Mobile: `360×800` Android, `375×667` compact iOS, `390×844` baseline iOS. |
| 10 | **Z-Index Ladder** | Never use `z-[9999]`. Use `0` base, `100` sticky, `200` popover, `300` backdrop, `400` modal, `500` toast, `600` tooltip + `isolation: isolate` (Web). |
| 11 | **Iconography** | Follow user Priority 1 → 5 ([icon-and-asset-libraries.md](./icon-and-asset-libraries.md)), `24×24` normalized grid, locked size steps (`14/16/20/24/32/40`), uniform stroke. |

---

## 2. Token Taxonomy & 3-Tier Architecture (W3C DTCG 2025.10)

Use **Nathan Curtis's 4-group naming taxonomy**:
```text
[Namespace] . [Object/Domain (Component tier only)] . [Base: Category + Role + Property] . [Modifier: Variant / State / Scale]
```

**Three Strict Token Laws (`MUST`):**
1. **Keep modes out of token names:** Never name a token `--bg-card-dark`. Name it `--semantic-bg-surface` and swap its value in `[data-theme="dark"]` or RN theme objects.
2. **No tier skipping:** Views and components consume **Semantic** (or Component-aliased) tokens — never raw hex codes or Primitive tokens directly.
3. **W3C DTCG syntax:** Use `$value`, `$type`, `$description` in JSON (`tokens/design-tokens.json`); never use `{`, `}`, `.` inside key names or leading `$` on custom keys.

### Canonical W3C DTCG 2025.10 JSON Snippet (`tokens/design-tokens.json`)
```json
{
  "primitive": {
    "color": {
      "$type": "color",
      "neutral": {
        "50":  { "$value": "#F8FAFC", "$description": "oklch(0.984 0.0034 247.9)" },
        "900": { "$value": "#0F172A", "$description": "oklch(0.208 0.0398 265.8)" }
      },
      "brand": {
        "600": { "$value": "#1D4ED8", "$description": "oklch(0.488 0.2172 264.4)" }
      }
    },
    "space": {
      "$type": "dimension",
      "1": { "$value": "4px" },
      "4": { "$value": "16px" },
      "6": { "$value": "24px" }
    }
  },
  "semantic": {
    "color": {
      "$type": "color",
      "bg":     { "canvas":  { "$value": "{primitive.color.neutral.50}" } },
      "text":   { "primary": { "$value": "{primitive.color.neutral.900}" } },
      "action": { "primary": { "$value": "{primitive.color.brand.600}" } }
    }
  },
  "component": {
    "button": {
      "bgPrimary": { "$type": "color", "$value": "{semantic.color.action.primary}" }
    }
  }
}
```
*(Replace the example slate/blue values above with each project's own verified OKLCH palette from Phase 4 — never reuse this example palette blindly!)*

### Compiled Web Output (`styles/tokens.css`, Tailwind v4 `@theme`)
- Define `@theme` aliases pointing to `--semantic-*` custom properties.
- Swap `--semantic-*` values between `:root` (`color-scheme: light`) and `[data-theme="dark"]` (`color-scheme: dark`), plus `@media (forced-colors: active)` overrides (`CanvasText` / `Highlight`).
- **FOUC-Free Theme Persistence (`MUST` for Dual-Theme Web):** Inject a tiny synchronous pre-paint inline `<script>` in `<head>` that reads `localStorage.getItem('theme')` (falling back to `window.matchMedia('(prefers-color-scheme: dark)').matches`) and sets `document.documentElement.dataset.theme` **before** first paint.

### Compiled React Native Output (`tokens/rn-tokens.ts` & NativeWind Bridge)
- **StyleSheet / Tamagui:** Export typed `lightTheme` and `darkTheme` objects mirroring identical semantic keys (`bg`, `text`, `border`, `action`, `status`, `space`, `radius`, `type`, `motion`, `zIndex`, `minTouchTarget: { ios: 44, android: 48 }`).
- **NativeWind v4 / React Native Reusables (RN Priority 1) & Uniwind (RN Priority 2):** Emit matching `--semantic-*` CSS custom properties in `global.css` (or NativeWind `vars()`) so Tailwind classes (`bg-surface`, `text-primary`, `border-subtle`) and JS theme hooks (`useTheme()` for Reanimated / SVG `color` props) read from the exact same DTCG source!

---

## 3. Three Orthogonal Variation Axes

Keep component code identical across modes by varying only tokens:

1. **Polarity (`light | dark | high-contrast`):** Swap semantic colors & elevation. Never use `filter: invert(1)` on logos/images; desaturate dark-mode accents by `10–20%` OKLCH chroma to prevent neon eye-strain.
2. **Density (`compact | comfortable | spacious`):**
   | Token | `compact` (Pro Tables) | `comfortable` (Default) | `spacious` (Consumer/Touch) |
   |---|---|---|---|
   | Control Height (`md`) | `32px` *(web pointer; keep `≥44pt` touch)* | `40px` | `48px` |
   | Table Row Height | `34px` | `44px` | `56px` |
   | Card Padding | `12–16px` | `20–24px` | `28–32px` |
   | Stack Gap | `8–12px` | `16px` | `24px` |
   | Section Gap | `32–48px` | `64–80px` | `96–128px` |
3. **Multi-Brand (`data-brand`):** Keep geometry & ARIA contracts fixed; override only brand OKLCH palette, font families, control/card radii, and shadow hue. Fail CI if any override drops text below `4.5:1` or UI border below `3.0:1`.

---

## 4. Sixteen Core Production Component Contracts (`MUST`)

1. **Button:** Variants `primary` (**max 1 per viewport section**), `secondary`, `ghost`, `destructive`, `link`. Sizes `sm 32 / md 40 / lg 48px` (mobile primary CTAs **`MUST`** be `48px` visual height; reduce leading padding by `4px` when leading icon present). States: `default`, `hover` (`120–150ms`), `active` (`scale(0.97)`), `focus-visible` (`2px` ring + `2px` offset), `disabled` (`aria-disabled="true"` if tooltip needed), `loading` (`aria-busy="true"`, preserve exact width). Use `<a href>` for URL navigation.
2. **IconButton:** Square `32/40/48px` (`≥44pt` iOS / `≥48dp` Android touch via `::after` inset or RN `hitSlop`), decorative SVG hidden from SR, mandatory `aria-label` / `accessibilityLabel` + desktop Tooltip.
3. **TextInput & Textarea:** Persistent visible `<label htmlFor>` (never placeholder-only), `≥3:1` border contrast, `aria-describedby` for helper/error, `aria-invalid="true"` + icon + actionable fix on error. **Mobile Web `MUST`:** input font size `≥16px` to block iOS auto-zoom.
4. **Select & Combobox:** RadioGroup for `2–5` choices, Select for `6–15`, searchable Combobox for `>15` or async data. Full keyboard (`ArrowUp/Down`, `Enter`, `Escape`, `Home/End`, type-ahead) + empty-filter & loading states.
5. **Checkbox:** Hit target `≥24px` web / `≥44pt` touch; supports `unchecked`, `checked`, `indeterminate` (`aria-checked="mixed"`). `Space` toggles. Use when a *Save/Submit* button confirms the change.
6. **RadioGroup:** `<fieldset>` + `<legend>` (or `role="radiogroup"`), roving tabindex (`Tab` enters/exits group; arrows select and wrap).
7. **Switch:** `role="switch"`, `Space`/`Enter` toggle, snappy spring (`k=400, c=35`). Use **ONLY** when changes apply immediately without a Save button.
8. **Tabs:** `role="tablist"` / `role="tab"` / `role="tabpanel"`. Variants: `underline`, `segmented-pill`, `vertical`. Arrow keys navigate; use manual activation when tab switches trigger heavy fetches.
9. **Modal Dialog & AlertDialog:** `role="dialog"` / `role="alertdialog"`, `aria-modal="true"`, enter `scale(0.95) → 1` + opacity (`180–220ms`, never from `scale(0)`), scroll-lock body, trap focus, `Escape` closes standard modals (disable backdrop close on destructive `AlertDialog`, focus safe Cancel button first), **`MUST` restore focus to trigger on close**.
10. **Drawer / Sheet:** Enter and exit along the **exact same edge axis** (`cubic-bezier(0.32, 0.72, 0, 1)`, `300–350ms`, or spring `k=220, c=28`). Same focus trap & restoration as Modal.
11. **Popover & Dropdown Menu:** Floating collision flip/shift, trigger-aware `transform-origin`, `scale(0.95) → 1` (`150ms`). Menus use `role="menu"`/`menuitem`; Popovers use `Tab` across interactive controls.
12. **Tooltip:** `role="tooltip"` + `aria-describedby`, `max-width: 240px`. `300–400ms` initial hover delay (`0ms` on keyboard focus), **`0ms` instant handoff** across adjacent toolbar buttons within a `400ms` grace window. Dismiss on `Escape`, stay open while hovered (WCAG 1.4.13), never contain buttons/links, never hide essential touch instructions.
13. **Toast / Notification:** Max 3 stacked (`--z-toast: 500`), `role="status"` (`polite`) for confirmations, `role="alert"` (`assertive`) for urgent failures. Auto-dismiss `4–5s` for simple notes; **never auto-dismiss** toasts with *Undo* actions or critical errors; pause on hover/focus.
14. **Card:** Surface token + `1px` subtle border + concentric inner radius (when tight bezel). Never nest `<button>` inside clickable `<a>`/`<div onClick>` — use the **stretched-link pattern**.
15. **Data Table:** Toolbar + `overflow-x: auto` wrapper + sticky `<thead>` (`scope="col"`, `aria-sort`), right-aligned `tabular-nums` numerics, left-aligned text, geometry-matched skeleton rows, empty + empty-filtered ("Reset filters") states. On `<768px` with `>4` cols, pin identifier column with scroll fade OR convert to Key-Value cards.
16. **Badge / Tag & Avatar:** Badges pair color with text/icon (never bare color dot alone). Avatars (`24/32/40/48/64px`, `rounded-full` people / `rounded-md` orgs) include a `1px` inner ring and default to **Winkfold** (`winkfold.dev`) expressive SVG fallbacks + high-contrast initials.

---

## 5. Six Core Mobile Component Contracts (React Native / Expo)

1. **Bottom Tab Bar:** `≤ 5` tabs, `48–56pt` content bar + `useSafeAreaInsets().bottom`, Outline icon inactive / Filled icon active, `accessibilityRole="tab"` + `accessibilityState={{ selected }}`, subtle haptic (`impactAsync(Light)`), `maxFontSizeMultiplier={1.5}` on labels so tabs never clip.
2. **Bottom Sheet (`@gorhom/bottom-sheet`):** Explicit snap detents (e.g., `55%` quick action / `88%` full form), top drag handle (`36×4px` pill), `Gentle Sheet` spring (`k=220, c=28`), velocity swipe-to-dismiss, `BottomSheetTextInput` + `react-native-keyboard-controller` so focused inputs and primary Submit CTA stay above the keyboard, scrim tap dismisses non-destructive sheets.
3. **Pull-to-Refresh:** Native `RefreshControl` tinted to `--semantic-action-primary` with haptic detent (`impactAsync(Light)`) on trigger; keep existing data visible during background refresh instead of wiping to full-screen skeletons.
4. **Swipeable List Row:** Threshold detent with haptic tick, explicit semantic action icon + text (never bare color), destructive swipe actions either offer an immediate *Undo* toast (reversible) or confirmation alert (irreversible).
5. **Numeric / Currency Input:** `keyboardType="decimal-pad"`, `fontVariant: ['tabular-nums']`, locale-aware formatting, persistent label above field, clear button (`hitSlop={12}`), never lose caret position on formatting.
6. **Touch-Scrubbable Chart:** Continuous pan gesture with `selectionAsync()` haptic ticks per data point, fixed-width `tabular-nums` readout header (zero layout jitter while scrubbing), and accessible summary readout for VoiceOver / TalkBack.

---

## 6. Five Essential Composition Patterns

- **Forms & Inline Validation:** Validate **on blur** first, then **on change** once invalid so errors clear immediately as the user types. Never scold mid-first-keystroke. Summarize server errors at top with field anchor links.
- **Command Palette (`⌘K`):** Open instantaneously (`0ms` or `≤100ms` fade, never bounce), autofocus input, fuzzy search, grouped commands, right-aligned monospace shortcuts.
- **Five Universal Async States (`MUST`):** Every data-driven view explicitly designs **(1) Ideal**, **(2) Loading** (geometry-matched skeletons; **Dotmatrix** for compact inline/agent status), **(3) Empty** (guidance + CTA; optional **Trazo** sticker for consumer/creative tone) + **Empty-Filtered** (*"Reset filters"*), **(4) Error** (plain-language cause + Retry CTA), and **(5) Partial / Overflow** (`min-w-0` / `minWidth: 0`, truncation, pagination/virtualization via `FlatList`/`FlashList`).
- **Destructive Confirmation:** Reversible (*Archive*) → immediate + *Undo* toast. Irreversible low-blast (*Delete item*) → `AlertDialog` with explicit verb CTA (*"Delete project"*). Irreversible high-blast (*Delete workspace*) → type resource name to unlock.
- **Master-Detail Split View:** `320–400px` list pane desktop with clear active highlight; collapses to stack navigation on `<1024px` preserving list scroll position.
