# Dual Workflows: With Figma & Code-First Without Figma

Operate at identical engineering rigor whether a Figma source of truth exists or the project is built directly in code.

---

## Decision Matrix

| Scenario | Workflow | Why |
|---|---|---|
| Existing Figma file / Figma link (`figma.com/design/...`) | **Workflow A (With Figma — Inspect in Phase 0/1)** | Read exact Variables & Auto Layout via Figma MCP or DTCG export **before** inventing new tokens in Phase 4; never guess from screenshots. |
| Multi-designer team or brand stakeholder sign-off needed first | **Workflow A (With Figma)** | Side-by-side explorations, async canvas reviews, and Variable Mode approval prevent expensive rewrites. |
| Solo builder, rapid MVP, landing page, or AI-driven build with no Figma | **Workflow B (Code-First)** | Real fonts, fluid `clamp()`, live spring physics, and instant responsive testing ship 3–5× faster. |
| Cross-platform Design System (Web + React Native) | **Hybrid (DTCG JSON Master)** | Store canonical `tokens/design-tokens.json` in Git; sync to Figma Variables AND compile to CSS + RN tokens. |

---

## Workflow A: With Figma (Bi-Directional Design ↔ Code)

> **Existing Figma Fast-Path (`MUST`):** When a Figma link already exists, run Steps 1 and 5 (Figma MCP inspection of existing Variables, modes, and frames) during **Phase 0 / Phase 1** so Phases 2–4 extend the real Figma system instead of inventing conflicting tokens.

Execute these 9 steps whenever Figma is part of the workflow:

1. **Audit Figma File Hygiene:**
   - Standardize pages: `00 Cover & Status`, `01 Foundations & Tokens`, `02 Core Components`, `03 Patterns & Flows`, `04 Production Screens`, `99 Archive`.
   - Confirm top-level frames use standard widths:
     - **Web:** `1440px` Desktop, `768px` Tablet, `390px` Mobile.
     - **React Native / Mobile:** `390×844` iOS baseline, `375×667` compact iOS stress frame, `360×800` Android baseline.
   - Zero detached or orphan styles.
2. **Configure Figma Variables (4 Core Native Types + Canonical DTCG Motion):**
   - Figma Variables support **4 core native types** (`Color`, `Number`, `String`, `Boolean`). Store motion timing/easing/spring parameters (`stiffness`, `damping`, `mass`, `durationMs`, `cubicBezier`) canonically in W3C DTCG JSON (`tokens/design-tokens.json`) and optionally mirror them as `Number`/`String` metadata variables in Figma.
   - Maintain 3 strict Variable Collections:
     - `01 Primitives`: Color ramps, Space `0..32` (`0–128px`), Radii `0..9999`, Font sizes, Motion numbers/strings.
     - `02 Semantic`: Modes `Light`, `Dark`, `High-Contrast` aliasing strictly to Primitives (zero mode names in keys).
     - `03 Density`: Modes `Compact`, `Comfortable`, `Spacious`.
3. **Enforce 1:1 Auto Layout ↔ CSS Flexbox / Grid / RN Flex Mapping:**
   Every frame uses Auto Layout (only overlays/badges use `Ignore Auto Layout`):
   | Figma Property | Exact Web CSS / Tailwind | React Native Equivalent |
   |---|---|---|
   | Horizontal / Vertical Stack | `flex flex-row` / `flex-col` | `flexDirection: "row" \| "column"` |
   | Wrap | `flex-wrap` | `flexWrap: "wrap"` |
   | Gap | `gap-[var(--space-*)]` | `gap: theme.space[*]` |
   | Hug Contents | `w-fit h-auto` | default content sizing |
   | Fill Container | `flex-1 min-w-0` *(always include `min-w-0`!)* | `flex: 1, minWidth: 0` |
   | Fixed + Max Width | `w-full max-w-[Npx]` | `width: "100%", maxWidth: N` |
   | Auto Layout Grid | `grid grid-cols-N` (`minmax(0, 1fr)`) | Responsive flex wrap / `FlatList` `numColumns` |
4. **Match Component Properties 1:1 to Code Props:**
   - Use identical names and enums (`variant`, `size`, `state`, `hasLeadingIcon`, `label`, `leadingIcon`).
5. **Sync Tokens via W3C DTCG JSON or Figma MCP:**
   - Export/import Figma Variables as W3C DTCG 2025.10 JSON into `tokens/design-tokens.json`, or inspect via Figma MCP (`get_design_context`, `get_variable_defs`) to read bound variable names rather than raw hex values.
   - Compile `design-tokens.json` (e.g., Style Dictionary v4+) into `styles/tokens.css` (Web) and `tokens/rn-tokens.ts` + NativeWind `global.css` (React Native).
6. **Bind Figma Code Connect (`.figma.tsx`):**
   - Map Figma components to actual project imports (from user-prioritized Web or RN libraries) so Dev Mode emits real JSX instead of raw CSS.
   - For dynamic widgets where Figma holds a static vector placeholder (e.g., **Bklit Charts**, **Winkfold** avatars, **Dotmatrix** loaders), map the Figma wrapper frame to the live code component + sample data props.
7. **Annotate What Static Frames Hide (`MUST`):**
   - **Web annotations:** (a) text truncation / `min-w-0`, (b) loading skeleton geometry, (c) empty + empty-filtered & error states, (d) keyboard Tab order & modal focus trapping, (e) motion timing/spring tokens, (f) Icon Priority `1 → 5` source.
   - **React Native mobile annotations:** All of the above PLUS (g) bottom sheet snap detents (e.g., `55%` / `88%`), (h) keyboard-open layout push behavior, (i) safe-area inset zones (Dynamic Island / Home Indicator), (j) haptic trigger points (`impactAsync` / `selectionAsync`), (k) pull-to-refresh behavior, and (l) Dynamic Type `1.5×` reflow rules.
8. **Build Against Semantic Tokens Only:**
   - Implement screens consuming semantic tokens and prioritized component/icon libraries; run `scripts/audit_ui_code.py` in CI to fail on raw hex literals.
9. **Visual Parity Review Loop:**
   - Compare rendered Desktop + Mobile browser screenshots (or iOS Simulator + Android Emulator captures for RN) against Figma PNG exports across Light/Dark and all 5 async states before sign-off.

---

## Workflow B: Without Figma (Code-First Design Engineering)

Never jump straight into page JSX when working without Figma. Execute these 9 steps:

1. **Lock a 1-Page `DESIGN_BRIEF.md`:**
   - Record Phase 0 Intake decisions, chosen Concept from Phase 3, aesthetic band parameters, polarity, font pairing, icon tone + Priority 1 base pack, motion appetite, and non-negotiable constraints.
2. **Author Token Files First (`tokens/design-tokens.json` → `styles/tokens.css` / `tokens/rn-tokens.ts`):**
   - Run `scripts/verify_design_math.py` for OKLCH ramps, WCAG 2.2 AA contrast pairs, fluid `clamp()` scales (Web), concentric radii, and spring presets before writing any component markup.
3. **Scaffold Prioritized Components & `<AppIcon>` Wrapper:**
   - Pull base UI components following [component-libraries.md](./component-libraries.md) (Web 1–16 or RN 1–4), pairing with `Base UI` / `React Aria` headless primitives on Web where complex WAI-ARIA behavior is needed.
   - Retokenize copied components immediately to use semantic tokens.
   - Create Web or RN `<AppIcon>` wired to Icon Priority 1 → 5 ([icon-and-asset-libraries.md](./icon-and-asset-libraries.md)).
4. **Build One High-Craft Vertical Slice First:**
   - Implement the **Hero + Primary Feature** (or primary mobile/app screen) first using real, domain-accurate copy and realistic data — **never `Lorem ipsum` or `John Doe`**. Nail spacing, typographic hierarchy, and visual rhythm before building secondary sections.
5. **Tune Complex Visuals Iteratively:**
   - For intricate springs, bento grid balances, charts (**Bklit Charts**), or dot-matrix states (**Dotmatrix**), dial constants systematically (optionally via a temporary dev-only control strip), record winning values into tokens, and delete temporary controls.
6. **Wire & Stress-Test All 5 Universal States (`MUST`):**
   - Build and visually inspect **Ideal**, **Loading** (geometry-matched skeletons), **Empty** + **Empty-Filtered**, **Error** (human-readable reason + Retry CTA), and **Overflow / Long Strings** (`2×` longer text, `min-w-0` / `minWidth: 0`, reduced motion).
7. **Run Programmatic Static Craft & A11y Audit:**
   - Execute `python3 scripts/audit_ui_code.py <src_dir>` and fix every reported issue (raw hex, unreplaced `outline: none`, off-ladder z-index, zoom-unsafe `clamp()`, layout animations, emoji chrome).
8. **Verify Live Responsive Layout & Platform Ergonomics:**
   - Inspect Desktop (`1440×900`), Tablet (`768px`), and Mobile (`375×812` / `390×844`) — or iOS + Android simulators (`375×667`, `390×844`, `360×800`, `1.5×` Dynamic Type) for React Native — confirming zero horizontal overflow, compliant touch targets, and contrast.
9. **Final Unslop & Consistency Pass:**
   - Run [qa-and-unslop-checklist.md](./qa-and-unslop-checklist.md), fix every issue, and re-verify before delivering.
