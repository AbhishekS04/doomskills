# QA Gates & Unslop Review Checklist

Never declare a UI design or implementation finished based on visual self-approval alone. Run [`scripts/audit-ui-code.ts`](../scripts/audit-ui-code.ts) on generated code **and** (for Web builds) run live rendered inspection with [`scripts/blood-eye.ts`](../scripts/blood-eye.ts) (`blood-browser`, ~10–25 MB RAM) across Desktop/Tablet/Mobile in Light + Dark modes. Verify every applicable gate below (`[All]` applies to Web & React Native; `[Web]` and `[RN]` mark platform-specific checks). Fix every failing `MUST` check and re-verify before handoff.

---

## Gate 1 — Tokens, Contrast & Mathematical Integrity
- [ ] **`MUST` [All]** Zero hardcoded hex/RGB values in component files — every color references a semantic token.
- [ ] **`MUST` [All]** All text-on-surface pairs verified via `verify-design-math.ts contrast`: `≥ 4.5:1` (normal text — explicitly including **muted eyebrow/micro-labels AND tinted status badges/pills** like green-on-dark-green or red-on-dark-red!), `≥ 3.0:1` (large text `≥ 24px` or `≥ 18.66px` bold).
- [ ] **`MUST` [All]** Interactive control borders, focus rings, and chart series pass `≥ 3.0:1` non-text contrast (WCAG 1.4.11); chart series also differentiate without hue alone (dashes/markers/labels).
- [ ] **`MUST` [All]** Spacing obeys the `4px` base grid (`2px` optical micro-nudges only) and proximity inequality $d_{\text{inner}} < d_{\text{sibling}} < d_{\text{section}}$.
- [ ] **`MUST` [All]** Tightly nested bezels/frames (`p < r_outer` and `p ≤ 24px`) obey $r_{\text{inner}} = \max(0, r_{\text{outer}} - p)$; deeper cards (`p >= r_outer` or `p > 24px`) use independent semantic radii instead of collapsing to `0px`.
- [ ] **`MUST` [Web]** Every fluid CSS `clamp()` includes a `rem` component so `200%` text zoom scales (WCAG 1.4.4).
- [ ] **`MUST` [All]** Components and icons genuinely sourced from user priority order ([component-libraries.md](./component-libraries.md) & [icon-and-asset-libraries.md](./icon-and-asset-libraries.md)) via `scripts/lookup.ts` — zero hand-coded substitutes for catalog components, zero leaked `lucide-react` icons inside copied registry snippets, fallback icons visually matched, zero silent icon substitutions, and clickable library quick-links provided to the user.
- [ ] **`MUST` [Web]** Live `/moodboard` route built and verified on localhost (palette + Light/Dark toggle, typography combinations, real Priority 1–16 component specimens + quick-links, Priority 1–5 icon specimens + quick-links) prior to full-site sign-off.

## Gate 2 — Static Craft, Semantics, Bundle Splitting & Accessibility
Run `node scripts/audit-ui-code.ts <src_dir> --dist dist` first, then verify:
- [ ] **`MUST` [Web]** Zero `outline: none` / `focus:outline-none` without an explicit `:focus-visible` ring (`≥ 2px`, `≥ 3:1` contrast, `2px` offset).
- [ ] **`MUST` [Web]** Zero leaked `lucide-react` / `@heroicons` imports from copied registry snippets and zero silent Tailwind v4 typos like `border-1.5` (use `border-[1.5px]`).
- [ ] **`SHOULD` [Web]** Lazy-split `/moodboard`, heavy charts, or 3D canvases with `React.lazy()` so no single production JS chunk exceeds `250 KB` gzipped; before final deploy, ask the user whether to keep `/moodboard` or strip it from the production bundle.
- [ ] **`MUST` [All]** Zero layout-triggering animations (`width`, `height`, `top`, `left`, `margin`, `padding`); animate only `transform` and `opacity`.
- [ ] **`MUST` [All]** Reduced motion honored: `@media (prefers-reduced-motion: reduce)` on Web; `AccessibilityInfo.isReduceMotionEnabled()` in Reanimated hooks on RN.
- [ ] **`MUST` [Web]** Semantic `<button>` for actions and `<a href>` for URL navigation (zero clickable `<div>`/`<span>`; no nested interactive elements inside cards).
- [ ] **`MUST` [RN]** Every interactive control uses `Pressable` with `accessibilityRole`, `accessibilityState`, and `accessibilityLabel` on icon-only controls; decorative icons set `accessibilityElementsHidden` + `importantForAccessibility="no-hide-descendants"`.
- [ ] **`MUST` [All]** Persistent visible labels on every input (never placeholder-only); errors linked to fields with icon + actionable fix; standalone `IconButton` labeled (+ desktop Tooltip on Web); decorative icons hidden from screen readers.
- [ ] **`MUST` [All]** Charts include an accessible summary (`aria-label`/`<figcaption>` or RN `accessibilityLabel`) and keyboard/table fallback where detailed values matter.
- [ ] **`MUST` [All]** Z-index values follow the semantic ladder (`0, 100, 200, 300, 400, 500, 600`) with `isolation: isolate` on Web roots/cards.
- [ ] **`SHOULD` [All]** `tabular-nums` applied to tables, KPIs, prices, timers; on Web, headings use `text-wrap: balance` and prose uses `text-wrap: pretty; max-width: 65ch`.

## Gate 3 — Alignment, Responsiveness & Live Layout (Blood Browser QA)
Run `node scripts/blood-eye.ts audit http://127.0.0.1:<port>/ --out-dir <scratch_dir>` (powered by `blood-browser`, ~10–25 MB RAM; use for localhost QA & public inspiration pages only, falling back to Chromium/Chrome if a bleeding-edge WebGL/CSS feature hits a pre-alpha quirk) and visually inspect the captured PNGs, then verify:
- [ ] **`MUST` [Web]** Zero horizontal overflow (`scrollWidth <= innerWidth`) across Desktop (`1440px`), Tablet (`768px`), and Mobile (`375px` / `390px`); flex children use `min-w-0` and CSS grids use `minmax(0, 1fr)`.
- [ ] **`MUST` [RN]** Zero horizontal overflow across `360×800` (Android), `375×667` (compact iOS), and `390×844` (baseline iOS); flex text rows use `flex: 1, minWidth: 0`.
- [ ] **`MUST` [Web]** Valid heading outline (`1` `<h1>` per page, no skipped levels `h1 → h3`); mobile web `<input>` / `<textarea>` / `<select>` font size `≥ 16px` (blocks iOS Safari auto-zoom).
- [ ] **`MUST` [Web]** Desktop interactive targets meet `≥ 24×24px` WCAG floor (`≥ 32×32px` recommended for icon buttons) and `≥ 44×44px` on mobile web touch.
- [ ] **`MUST` [All]** Images have meaningful `alt` (or `alt=""` if decorative) and explicit aspect ratio to prevent layout shift.
- [ ] **`MUST` [All]** Optical alignment & vertical rhythm checked: icons aligned to line 1 in multi-line rows (`1lh` Web / computed `marginTop` RN), buttons reduce leading padding by `4px` beside leading icons, `<kbd>` keycaps have balanced padding, zero `justify-between` vertical dead voids in uneven multi-column panels, filter bars share a clean baseline, play triangles nudged `+8–10%` of glyph width right, Android `includeFontPadding: false` on compact text.
- [ ] **`SHOULD` [Web]** Keyboard-only traversal verified across modals, drawers, dropdowns, tabs, and forms (focus trap + focus restoration on close).

## Gate 4 — Consistency, Dual Themes & Complete Async States (`MUST`)
- [ ] **`MUST` [All]** **Loading state:** Geometry-matched skeletons for content regions (zero layout shift); **Dotmatrix** or compact inline spinner preserving button width for actions.
- [ ] **`MUST` [All]** **Empty state:** Clear explanation, domain-relevant visual (Priority 1 icon or optional **Trazo** sticker), and one clear primary CTA; separate **Empty-Filtered** state with 1-click *"Reset filters"*.
- [ ] **`MUST` [All]** **Error state:** Plain-language cause, actionable fix or **Retry** button, never color-only signaling.
- [ ] **`MUST` [All]** **Overflow / Partial state:** `2×` long names/URLs/translations truncate cleanly (`min-w-0 truncate` / `numberOfLines={1}` + `minWidth: 0`); long lists paginate or virtualize (`FlatList`/`FlashList`).
- [ ] **`MUST` [All]** Light & Dark modes (if both supported) checked side-by-side: zero white-on-white logos, zero neon eye-strain dark borders, FOUC-free theme toggle on Web, valid contrast in both modes.
- [ ] **`MUST` [All]** If a reference image was supplied, all `[MEASURED]` vs `[ESTIMATED]` mappings are documented and rendered proportions match.

## Gate 5 — React Native / Expo Mobile Platform QA *(Required for RN)*
- [ ] **`MUST` [RN]** Safe areas respected (`react-native-safe-area-context`) for Dynamic Island, notches, status bars, and bottom home indicator / Android gesture bar.
- [ ] **`MUST` [RN]** Tappable controls satisfy `≥ 44×44pt` (iOS) and `≥ 48×48dp` (Android), using `48pt/dp` visual height for primary CTAs and `hitSlop` on compact visual icons.
- [ ] **`MUST` [RN]** Dynamic Type / font scaling (`allowFontScaling`) tested up to `1.5×` without clipped buttons or overlapping rows.
- [ ] **`MUST` [RN]** Keyboard avoidance (`KeyboardAvoidingView` / `react-native-keyboard-controller` + `BottomSheetTextInput`) keeps focused inputs and Submit CTAs visible above the soft keyboard.
- [ ] **`MUST` [RN]** Platform conventions honored: native stack/swipe-back navigation, `≤ 5` bottom tabs (filled active / outline inactive), velocity swipe-to-dismiss sheets.
- [ ] **`SHOULD` [RN]** Tactile haptics (`expo-haptics`) on toggles, destructive confirmations, chart scrubs, and sheet detents; `AccessibilityInfo.isReduceMotionEnabled()` respected in Reanimated springs.

---

## Final Unslop Pass (Web & Mobile AI-Slop Tells)

| Instant-Reject AI-Slop Tell | Design-Engineer Fix |
|---|---|
| Default purple/indigo-to-cyan gradient text + glowing neon cards | Choose a domain-authentic OKLCH palette with one restrained accent and cohesive tinted neutrals. |
| Emojis (`🚀`, `✨`, `🔥`, `💡`, `✅`, `🍔`, `💸`) as headings, bullets, or category icons | Replace with Priority 1–5 vector icons (`<AppIcon>`) or remove completely. |
| Generic 3-column symmetrical feature cards with centered icon circles | Use asymmetric bento grids (`7+5`, `8+4`), shared `1px` hairline matrices, or real interactive product previews. |
| Shouty hype copy (*"Revolutionize your workflow with next-gen AI"*) | Replace with concrete, specific, falsifiable domain copy. |
| Sluggish bouncy animations on frequent UI controls (`500ms` dropdown bounce) | Use `120–230ms` for micro-controls, `180–286ms` for modals/sheets, and `0ms` on `⌘K`. |
| Flat `#000000` dark cards with muddy grey shadows *(note: `#000000` **canvas** is valid for explicit OLED mobile themes only when cards step up in lightness + use `1px` translucent borders)* | Lift card surfaces (`+3–6% L`) and separate with `1px solid rgba(255,255,255,0.08)` hairlines. |
| Placeholder-only form inputs or bland colored-circle initials avatars | Add persistent labels + helper/error text; use **Winkfold** SVG avatars + `1px` inner ring. |
| Frankenstein component styling from multiple copy-in registries | Retokenize every imported snippet to identical semantic tokens, radii, focus rings, and easing curves. |
| **Skill / QA leakage in public UI** (visible `STATE: Ideal \| Loading \| Error \| 2x Overflow` debug switchers or internal skill jargon like `W3C DTCG` / `OKLCH Token Compiler` in unrelated product copy) | Wire async states cleanly in data/hook layers (or dev-only Storybook/test routes) and write domain-authentic product copy—never expose QA harnesses as public chrome. |
| **[Mobile]** Floating rainbow FAB overlapping list rows, fake glassmorphic credit cards, unscrollable headers eating 40% of a `667px` screen, or tab bars colliding with the Home Indicator | Anchor actions cleanly inside safe-area chrome or inline thumb-zone pills; keep headers compact (`≤ 56pt`) and respect `useSafeAreaInsets()`. |
