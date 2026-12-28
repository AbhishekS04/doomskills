# Component Libraries (Role-Segregated User Priority Order)

User library selections take strict priority over general defaults. Libraries are **segregated by functional role** (Transitions, Core UI, Charts, Loaders) — and strictly separated from **Design Inspiration Websites** (see [research-and-concepts.md](./research-and-concepts.md)). Always walk down the ranked list for the active role; only fall back to the next library when a component isn’t found.

## Deterministic Catalog Lookup & Mandatory Usage (`MUST` — Zero Hand-Coding)

Do **not** guess which components exist, hallucinate install commands, or hand-code custom UI/transition components when a matching component already exists in the catalog. Query the bundled **3,598 Web + 280 RN component catalog** via [`scripts/lookup.ts`](../scripts/lookup.ts) (auto-detects `--role transitions|ui|charts|loaders` and filters to `free` tier by default):

```bash
# Auto-routes to Great UI first for page/theme/blur transitions
node scripts/lookup.ts component "page transition" "theme transition" "blur scroll reveal"

# Dedicated Magic UI Progressive Blur specialist (auto-ranks #1)
node scripts/lookup.ts component "progressive blur"

# Auto-routes to Rare UI -> Vengeance UI -> Magic UI -> Obsidian UI -> React Bits for UI components
node scripts/lookup.ts component "bento grid" "liquid button" "command palette" --role ui

# Dedicated specialists
node scripts/lookup.ts component "area chart" --role charts
node scripts/lookup.ts component "matrix loader" --role loaders
```

**Three Mandatory Component Library Rules (`MUST`):**
1. **Pull Real Catalog Components in 1 Command (`fetch-component.ts`):** Whenever `lookup.ts component` returns a matching free component, pull it directly via `node scripts/fetch-component.ts --library <id> --slug <slug>` (or its registry URL) instead of re-implementing it from scratch.
2. **Auto-Retokenize & Swap Icons Immediately:** `fetch-component.ts` automatically normalizes `@/lib/utils`, injects a `// Source: ...` comment, remaps neutral/zinc/slate Tailwind utilities to `--semantic-*` tokens, and reports any bundled `lucide-react` / `@heroicons` imports with exact Priority 1–5 `<AppIcon>` lookup commands so zero third-party icons leak.
3. **Always Surface Clickable Quick-Links:** When proposing components (on `/moodboard` and in your reply), give the user direct clickable links to the exact component and icon library docs URLs returned by `lookup.ts` so they can visualize and compare them effortlessly.

---

## 1. Web Component Libraries — Segregated by Role (18 Libraries)

### A. Transitions, Page Animations & Theme-Switch Animations (`--role transitions`)
Use this stack for **90% of transition-based UI** (page transitions, light/dark mode transition animations, blur scroll reveals, route wipes, smooth state transitions):

| Priority | Library | URL | Core Strength / Best Fit |
|---|---|---|---|
| **1 (Primary)** | **Great UI** | `https://www.great-ui.com/components` | **Primary transition specialist** — Blur Fade Theme Transition, Circular/Split/Swipe Theme Providers, CrossBlur / Cascade / Curtain / Color Wipe / Interlocking / Pixel Page Transitions, Blur Scroll Reveal |
| **2** | **Transitions.dev** | `https://transitions.dev/` | Pure-CSS reusable micro state transitions (`t-*` classes, origin-aware popovers, digit-flips, modal scaling, zero JS) |
| **3** | **SmoothUI** | `https://smoothui.dev/` | FocusBlurResolve, SoftBlurIn, Aperture/Chroma blur wrappers |
| **4** | **Magic UI** | `https://magicui.design/` | **Progressive Blur** (`progressive-blur`), BlurFade, SmoothCursor, AnimatedThemeToggler |
| **5** | **Toggle Supply** | `https://www.toggle.supply/` | Minimal vanilla HTML/CSS/JS scroll-driven & page transition references |

> **Progressive Blur Specialist & Pitch Rule (`MUST`):** During Phase 0 / concept pitch (and when presenting `/moodboard`), proactively ask the user: *"Do you want a progressive blur edge effect?"* If the user says yes, pull **Magic UI's `ProgressiveBlur`** directly from [`https://magicui.design/docs/components/progressive-blur`](https://magicui.design/docs/components/progressive-blur) (`npx shadcn@latest add https://magicui.design/r/progressive-blur.json`) instead of hand-writing backdrop-blur edge masks.

### B. Core UI Components, Interactive Blocks & Effects (`--role ui`)
Walk strictly `1 → 14` for buttons, cards, heroes, navbars, bento grids, dialogs, text effects, and interactive widgets (move on to the next library only when a component is not found):

| Priority | Library | URL | Core Strength / Best Fit |
|---|---|---|---|
| **1** | **Rare UI** | `https://www.rareui.com/components` | Primary expressive animated UI components (fluid orbs, interactive pickers, tactile cards, dynamic grids) |
| **2** | **Vengeance UI** | `https://www.vengenceui.com/` | 303 animated React/Tailwind components — cursor cards, liquid/pop/glow buttons, flip/morph text, interactive bento grids, heroes & navbars (`https://www.vengenceui.com/r/{slug}.json`) |
| **3** | **Magic UI** | `https://magicui.design/` | 201 high-craft animated React/Tailwind components — **Progressive Blur** (`https://magicui.design/docs/components/progressive-blur`), Marquee, BentoGrid, Dock, MagicCard, BorderBeam, ShimmerButton, AnimatedBeam (`https://magicui.design/r/{slug}.json`) |
| **4** | **Obsidian UI** | `https://www.obsidianui.dev/components` | Sleek modern & dark-mode animated React components, dialogs, command menus |
| **5** | **React Bits** | `https://reactbits.dev/` | 496 expressive animated components, text effects, and interactive WebGL/canvas backgrounds |
| **6** | **Componentry** | `https://componentry.dev/` | Curated production-ready animated React components & micro-interactions |
| **7** | **OpenSourceUI** | `https://opensourceui.in/` | MIT React/Tailwind v4 components, widgets & Apple-style device mockups |
| **8** | **SmoothUI** | `https://smoothui.dev/` | Copy-paste components, micro-interactions, and page blocks |
| **9** | **Watermelon UI** | `https://ui.watermelon.sh/home` | 849-component broad catalog of standard & animated blocks, dashboards, pricing & app shells |
| **10** | **Unlumen UI** | `https://ui.unlumen.com/components` | Refined, motion-rich React components & primitives |
| **11** | **UIArc (Arc UI)** | `https://uiarc.dev/components/` | Motion-enabled components & blocks with light/dark themes (check free vs. Pro tier) |
| **12** | **Easy UI** | `https://easyui.site/` | Spring micro-animations, magnetic buttons, spotlight cards, glass navbars |
| **13** | **BeUI** | `https://beui.dev/` | Motion primitives (`ActionSwap`, `ScrollReveal`, `BouncyAccordion`, AI chat layouts) |
| **14** | **Toggle Supply** | `https://www.toggle.supply/` | Hand-coded minimal vanilla HTML/CSS/JS interaction patterns |

### C. Charts & Data Visualization (`--role charts`)
| Priority | Library | URL | Core Strength / Best Fit |
|---|---|---|---|
| **1 (Dedicated)** | **Bklit Charts** | `https://bklit.com/charts` | **Primary choice for all charts & graphs** — animated interactive area, bar, line, candlestick, sankey charts (D3 + Motion + Tailwind) |

### D. Loading & Matrix Status Indicators (`--role loaders`)
| Priority | Library | URL | Core Strength / Best Fit |
|---|---|---|---|
| **1 (Dedicated)** | **Dotmatrix** | `https://dotmatrix.zzzzshawn.cloud/` | **Primary choice for dot-matrix loaders & status telemetry** (91 expressive matrix states, complementing geometry-matched skeletons) |

---

### Accessible Headless Foundation Rule (`MUST`)
Most component libraries above are **copy-in, code-ownership Tailwind/Motion registries**. Whenever an interactive widget requires complex WAI-ARIA semantics, focus trapping, roving tabindex, collision positioning, or i18n (**Dialog, AlertDialog, Combobox, Select, Dropdown Menu, Popover, Tabs, Tooltip, Data Table**):
1. Check whether the chosen component already wraps an accessible headless primitive.
2. If not, pair the visual layer with **`Base UI`** (`@base-ui/react`) or **`React Aria Components`** (`react-aria-components`) underneath.
3. **Retokenize every imported copy-in component (`MUST`):** Replace hardcoded hex/slate classes with semantic CSS tokens (`--semantic-bg-surface`, `--semantic-text-primary`, `--semantic-border-subtle`, `--semantic-action-primary`) and swap any bundled Lucide icons to Priority 1–5 `<AppIcon>`.

### Data Visualization Accessibility Rules (`MUST` for Charts)
- Every series stroke/fill **`MUST`** meet `≥ 3.0:1` contrast against the chart surface AND visually distinguish adjacent series without hue alone (solid vs. dashed lines, distinct markers, or direct labels).
- Provide a screen-reader summary (`aria-label` / `<figcaption>`) and an accessible data-table toggle or keyboard-navigable points.
- Honor `prefers-reduced-motion` / `isReduceMotionEnabled()`.

### Coherence Guardrail (`SHOULD`)
Do **not** turn a single screen into a Frankenstein collage of 10 clashing motion styles. Pick **1 primary transition specialist** (`Great UI`) + **1–2 primary UI libraries** (starting from `Rare UI` / `Vengeance UI` / `Magic UI`) plus dedicated specialists (`Bklit Charts`, `Dotmatrix`, and `Magic UI ProgressiveBlur` when opted in) where needed. Normalize border radii, typography, focus rings, and easing tokens across every imported component.

---

## 2. React Native & Expo Component Libraries (Strict Priority 1 → 4)

For React Native / Expo (iOS & Android), check libraries in this exact priority order:

| Priority | Library | License | Core Strength / Best Fit | Ecosystem Notes |
|---|---|---|---|---|
| **1** | **React Native Reusables** | Free (MIT) | Default choice for Expo + Tailwind/NativeWind teams; copy-in component ownership atop **RN Primitives** (`@rn-primitives/*`) | Full source control, dark/light CSS-variable token parity |
| **2** | **HeroUI Native** | Freemium | Polished visual craft & fluid motion out of the box (Tailwind v4 / Uniwind) | Refined mobile polish with minimal manual styling |
| **3** | **Tamagui** | Free (MIT) | Universal Web + iOS + Android design system with build-time optimizing compiler | Sharing one tokenized system across Web & Native |
| **4** | **Expo UI (`@expo/ui`)** | Free (MIT) | Genuine OS-native **SwiftUI** (iOS) and **Jetpack Compose** (Android) controls | System-native OS controls indistinguishable from first-party apps |

### Cross-Platform Compatibility & Essential RN Ecosystem Stack
- **Charts in React Native:** Check **Bklit Charts** first where RN variants exist; fall back cleanly to **`victory-native`** (Skia) or **`react-native-gifted-charts`** retokenized to `rn-tokens.ts`.
- **Standard RN Infrastructure Primitives:** Pair with `expo-router`, `react-native-safe-area-context`, `react-native-reanimated`, `react-native-gesture-handler`, `@gorhom/bottom-sheet`, `react-native-keyboard-controller`, `@shopify/flash-list`, `react-native-svg`, and `expo-haptics`.

---

## 3. Libraries to `AVOID` (Deprecated / Archived / Low Maintenance)
- **`NativeBase`** — Deprecated; severe performance overhead.
- **`Shopify Polaris (React)`** — Classic React repo archived on GitHub.
- **`Pico CSS`** — Archived on GitHub.
- **`UI Kitten`** — Low maintenance; lagging RN New Architecture compatibility.
