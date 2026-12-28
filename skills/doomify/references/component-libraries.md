# Component Libraries (User Priority Order)

User library selections take strict priority over general defaults. Always walk down the ranked list for the target platform before considering external fallbacks.

## Deterministic Catalog Lookup (`MUST` — Zero Guessing)

Do **not** guess which components exist or hallucinate install commands. Query the bundled **3,094 Web + 280 RN component catalog** via [`scripts/lookup.py`](../scripts/lookup.py) (filters to `free` tier by default and ranks by user priority):

```bash
python3 scripts/lookup.py component "command palette" "area chart" "pricing" --platform web
python3 scripts/lookup.py component "dialog" "tabs" "date picker" --platform rn
# Add --tier all only when the user approves Pro components
```

---

## 1. Web Component Libraries (Strict Priority 1 → 16)

For any Web UI component, block, chart, loader, or micro-interaction, check libraries in this exact order:

| Priority | Library | URL | Core Strength / Best Fit | Ecosystem Notes |
|---|---|---|---|---|
| **1** | **BeUI** | `https://beui.dev/` | Motion-focused UI primitives, animated blocks, AI chat layouts, interactive widgets | React, Next.js, Tailwind CSS, Motion (also offers Expo/Reanimated variants) |
| **2** | **Toggle Supply** | `https://www.toggle.supply/` | Hand-coded, minimal web components & clean interaction patterns | Vanilla HTML/CSS/JS; ideal for zero-runtime patterns, CSS reference, or porting clean patterns into React |
| **3** | **Bklit Charts** | `https://bklit.com/charts` | Animated, interactive charts (area, bar, line, candlestick, sankey) | Primary choice for **all data visualization**; shadcn/ui + D3 + Motion + Tailwind (check RN support before falling back) |
| **4** | **Unlumen UI** | `https://ui.unlumen.com/components` | Refined, motion-rich React components & primitives | TypeScript, Tailwind CSS, Motion, shadcn registry compatible |
| **5** | **Dotmatrix** | `https://dotmatrix.zzzzshawn.cloud/` | 55+ expressive dot-matrix loading animations & status indicators | Primary choice for **loading indicators & matrix telemetry**; shadcn registry |
| **6** | **Watermelon UI** | `https://ui.watermelon.sh/home` | Broad catalog of standard & animated components, Tailwind blocks, dashboards | shadcn-compatible registry; strong breadth for full app shells, pricing, & blocks |
| **7** | **SmoothUI** | `https://smoothui.dev/` | Copy-paste components, primitives, and page blocks with smooth micro-interactions | React, Tailwind CSS, Motion, GSAP |
| **8** | **OpenSourceUI** | `https://opensourceui.in/` | 200+ MIT copy-paste React/Next.js components, widgets, Apple-style device mockups | Tailwind CSS v4, TypeScript; ideal for product showcase device frames |
| **9** | **Componentry** | `https://componentry.dev/` | Curated production-ready animated React components & micro-interactions | Copy-paste / CLI workflow, Tailwind + Motion |
| **10** | **React Bits** | `https://reactbits.dev/` | Expressive animated components, text effects, and interactive backgrounds | JS/TS with Tailwind or plain CSS; use selectively for hero/showcase craft |
| **11** | **Obsidian UI** | `https://www.obsidianui.dev/components` | Curated animated React components suited for sleek modern & dark interfaces | Copy-paste / registry workflow |
| **12** | **UIArc (Arc UI)** | `https://uiarc.dev/components/` | Motion-enabled components & blocks with dark/light themes and reduced-motion guards | Next.js, Vite, shadcn CLI & MCP compatible (note free core vs. Pro tier) |
| **13** | **Easy UI** | `https://easyui.site/` | Spring micro-animations, magnetic buttons, spotlight cards, glass navbars, `⌘K` palette | TypeScript, Tailwind, Motion; shadcn GitHub registry |
| **14** | **Great UI** | `https://www.great-ui.com/components` | Accessible, high-performance TypeScript React components | Next.js / React registry |
| **15** | **Rare UI** | `https://www.rareui.com/components` | Expressive animated components (fluid orbs, duration pickers, dynamic grids) | Copy-paste / CLI workflow |
| **16** | **Transitions.dev** | `https://transitions.dev/` | Pure-CSS reusable state transitions (`t-*` classes: origin-aware popovers, digit-flips, modal scaling, input shakes) | Zero-JS CSS with built-in `prefers-reduced-motion` (`npx transitions-dev add <name>`) |

### Smart Category Shortcuts (Respecting Priority)
- **Charts & Graphs:** Jump directly to **#3 Bklit Charts**.
- **Loading & Matrix Status Indicators:** Jump directly to **#5 Dotmatrix** (complementing geometry-matched skeleton screens for content blocks).
- **Device Mockups (iPhone/MacBook/Browser Frames):** Check **#8 OpenSourceUI**.
- **Pure-CSS State Micro-Transitions (Zero JS Overhead):** Check **#16 Transitions.dev** (or **#2 Toggle Supply** for minimal vanilla HTML/CSS/JS components).
- **General React UI Components & Page Blocks:** Run `python3 scripts/lookup.py component "<need>" --platform web` (automatically walks **#1 BeUI → #16 Transitions.dev**, prefers free tier, and returns exact `install_cmd` + docs URL).

### Accessible Headless Foundation Rule (`MUST`)
Most of the 16 libraries above are **copy-in, code-ownership Tailwind/Motion registries**. Whenever an interactive widget requires complex WAI-ARIA semantics, focus trapping, roving tabindex, collision positioning, or i18n (**Dialog, AlertDialog, Combobox, Select, Dropdown Menu, Popover, Tabs, Tooltip, Data Table**):
1. Check whether the chosen component from Priorities 1–16 already wraps an accessible headless primitive.
2. If not, pair the visual layer from Priorities 1–16 with **`Base UI`** (`@base-ui/react` — shadcn/ui's default headless primitive layer) or **`React Aria Components`** (`react-aria-components` — best for strict WCAG + 36+ locale i18n) underneath.
3. **Retokenize every imported copy-in component (`MUST`):** Replace hardcoded hex/Tailwind slate classes in copied registry snippets with the project's semantic CSS tokens (`--semantic-bg-surface`, `--semantic-text-primary`, `--semantic-border-subtle`, `--semantic-action-primary`) so components from different registries share one cohesive visual system.

### Data Visualization Accessibility Rules (`MUST` for Charts)
Whenever rendering charts (**Bklit Charts** on Web or RN chart libraries):
- Every series stroke/fill **`MUST`** meet `≥ 3.0:1` contrast against the chart surface AND visually distinguish adjacent series without relying on hue alone (use solid vs. dashed lines, distinct markers, or direct labels for colorblind safety).
- Provide a screen-reader summary (`aria-label` / `<figcaption>`) and an accessible data-table toggle or keyboard-navigable points for complex charts.
- Honor `prefers-reduced-motion` / `isReduceMotionEnabled()` by disabling animated line draws or replacing with instant render / subtle opacity fade.

### Coherence Guardrail (`SHOULD`)
Do **not** turn a single screen into a Frankenstein collage of 10 clashing motion styles. Pick **1–2 primary libraries** (starting from Priority 1) for core UI chrome, plus specialized picks (#3 Bklit Charts, #5 Dotmatrix, #16 Transitions.dev) where their domain fits. Normalize border radii, typography, focus rings, and easing tokens across every imported component.

---

## 2. React Native & Expo Component Libraries (Strict Priority 1 → 4)

For React Native / Expo (iOS & Android), check libraries in this exact priority order:

| Priority | Library | License | Core Strength / Best Fit | Ecosystem Notes |
|---|---|---|---|---|
| **1** | **React Native Reusables** | Free (MIT) | Default choice for Expo + Tailwind/NativeWind teams; copy-in component ownership built atop **RN Primitives** (`@rn-primitives/*`) | Closest mental model to shadcn/ui; full source control, dark/light CSS-variable token parity |
| **2** | **HeroUI Native** | Freemium | Polished visual craft & fluid motion out of the box (Tailwind v4 / Uniwind) | Ideal when you want refined mobile polish with minimal manual styling |
| **3** | **Tamagui** | Free (MIT) | Universal Web + iOS + Android design system with build-time optimizing compiler | Best when sharing one tokenized component library across Web and Native |
| **4** | **Expo UI (`@expo/ui`)** | Free (MIT) | Genuine OS-native **SwiftUI** (iOS) and **Jetpack Compose** (Android) pickers, sliders, switches, and settings | Best for system-native OS controls indistinguishable from first-party iOS/Android apps |

### Cross-Platform Compatibility & Essential RN Ecosystem Stack
- **Charts in React Native:** Check **Bklit Charts** (`https://bklit.com/charts`, Web #3) first where RN variants exist. If an interactive touch-scrubbable native chart isn't covered by Bklit on RN, fall back cleanly to **`victory-native`** (Skia-powered) or **`react-native-gifted-charts`** and retokenize strictly to `rn-tokens.ts`.
- **Motion Blocks in React Native:** Check **BeUI** (`https://beui.dev/`, Web #1) where Expo + Reanimated variants are offered.
- **Standard RN Infrastructure Primitives:** Pair Priorities 1–4 with `expo-router` (or `@react-navigation/bottom-tabs`), `react-native-safe-area-context`, `react-native-reanimated`, `react-native-gesture-handler`, `@gorhom/bottom-sheet`, `react-native-keyboard-controller`, `@shopify/flash-list` (long feeds), `react-native-svg`, and `expo-haptics`.

---

## 3. Libraries to `AVOID` (Deprecated / Archived / Low Maintenance)

Never recommend or install these for new projects:
- **`NativeBase`** — Deprecated; superseded with severe performance overhead.
- **`Shopify Polaris (React)`** — Classic React repo archived on GitHub (use only for legacy Shopify admin extensions).
- **`Pico CSS`** — Archived on GitHub.
- **`UI Kitten`** — Low maintenance; lagging React Native New Architecture & Expo SDK compatibility.

---

## 4. Optional Brand / Logo Library Slot

> **Extension Point:** No custom logo library is configured yet. When the user supplies a preferred brand/logo library URL or package later, insert it here as Priority 1 for third-party brand marks (partner logo bars, OAuth buttons, payment badges) and apply the same `currentColor` / monochrome harmonization rules.
