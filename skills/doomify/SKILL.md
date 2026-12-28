---
name: doomify
description: >-
  Universal end-to-end UI/UX design engineering skill for Web (React, Next.js,
  Tailwind CSS v4) and React Native / Expo. Use when designing, planning,
  tokenizing, building, or overhauling full landing pages, web apps, dashboards,
  mobile screens, or design systems from scratch (with Figma, code-first, or from
  reference images). For targeted fixes on an existing UI, prefer `doomify-alignment`,
  `doomify-icons`, or `doomify-avatars`.
license: MIT
metadata:
  author: Abhishek
  version: "2.0.0"
  platforms: "web,react-native"
---

# Doomify — Universal UI Design Engineer

Craft distinctive, accessible, mathematically sound interfaces for **Web** and **React Native / Expo**. Guardrails eliminate accidental ugliness (broken contrast, sloppy spacing, janky motion, generic AI slop); **creative direction** makes every product look tailored to its audience rather than stamped from a template.

## Enforcement Tiers & Execution Mode

- **`MUST`** — Non-negotiable guardrail (accessibility, contrast, library priority, states, platform ergonomics). Block handoff until satisfied.
- **`SHOULD`** — Strong engineering default. Deviate only when the product's explicit aesthetic direction justifies a documented exception.
- **`AVOID`** — Known UX failure mode or AI-slop tell. Never emit unless the user explicitly asks for it and accepts the trade-off.
- **Interactive vs. One-Shot Mode:** In interactive sessions, pause after Phase 0 (only when critical inputs are missing) and after Phase 3 (concept choice) for user sign-off. When the user explicitly requests a full single-shot plan or build, list only the missing intake questions, state your locked assumptions transparently, complete all phases, and surface any missing-icon escalations clearly.

---

## Non-Negotiable Library Priorities

User library preferences override all general defaults. Load the dedicated reference files before choosing components, icons, avatars, or stickers:

- **Web Components (Priority 1 → 16):** `BeUI` → `Toggle Supply` → `Bklit Charts` → `Unlumen UI` → `Dotmatrix` → `Watermelon UI` → `SmoothUI` → `OpenSourceUI` → `Componentry` → `React Bits` → `Obsidian UI` → `UIArc` → `Easy UI` → `Great UI` → `Rare UI` → `Transitions.dev`. See [component-libraries.md](./references/component-libraries.md).
- **React Native Components (Priority 1 → 4):** `React Native Reusables` → `HeroUI Native` → `Tamagui` → `Expo UI`. See [component-libraries.md](./references/component-libraries.md).
- **Icons (Strict Priority 1 → 5):** `1. D2 Studio Icons (icons.d2studio.dev)` → `2. PixilUI Icons` → `3. Reicon` → `4. Made of Jelly` → `5. Boxicons`.
  - Check Priority 1 first for **every** icon, then 2 → 3 → 4 → 5 in order.
  - Harmonize any fallback icon to match the primary library's size, stroke weight, viewBox padding, and tone mode.
  - **`MUST`:** If none of the 5 libraries has a suitable icon, **stop and tell the user** instead of silently substituting an unrelated icon.
- **Avatars & Stickers:** `1. Winkfold` (`@winkfold/avatars`, 195 avatars / 10 packs) and `2. Trazo` (`trazo-stickers`, 162 stickers / 14 categories). See [icon-and-asset-libraries.md](./references/icon-and-asset-libraries.md).
- **`MUST` Zero-Guessing Catalog Lookup:** Never guess whether a component, icon, avatar, or sticker exists—query the bundled 24,828-item local catalog with [`scripts/lookup.py`](./scripts/lookup.py) (`component`, `icon`, `avatar`, `sticker`) so Priority `1 → 16` Web, `1 → 4` RN, `1 → 5` Icons, free-vs-pro tiers, and exact install commands are verified deterministically. Never read the compressed `data/*.json.gz` files directly.

---

## Execution Workflow (7 Phases)

Follow these phases in order. Load only the reference file(s) needed for the active phase.

### Phase 0 — Project Understanding & Smart Intake
1. Inspect the workspace first (`package.json`, existing tokens/theme, brand assets, Figma links, screenshots, or user prompt details). If the user already provided a **Figma file link**, inspect its Variables and frames via Figma MCP immediately during Phase 0/1 rather than inventing conflicting tokens later.
2. **`MUST` Never re-ask anything the user already stated or that is clear from the codebase.**
3. In a single concise message, ask **only** for the missing high-signal preferences:
   - **Product & primary goal** (what it does, target user, single primary CTA/action)
   - **Platform, stack & workflow** (Web, React Native/Expo [NativeWind vs. StyleSheet, Expo Router vs. React Navigation], or both; **With Figma** [share link if existing] vs. **Code-first without Figma**)
   - **Aesthetic band** (Ultra-Minimal/Swiss, Balanced Modern, Editorial/Luxury, Technical/Dense, or Expressive/Maximal)
   - **Theme & colors** (Light, Dark, Dual Light+Dark, or OLED Dark-only; existing brand colors/logo or propose an OKLCH palette)
   - **Density & typography voice** (Compact / Comfortable / Spacious; Neo-Grotesque, Editorial Serif, or Technical Mono-accented)
   - **Icon tone** (Duotone, Outline/Regular, Filled, or Light — note explicit user icon tone always overrides aesthetic-band defaults)
   - **Motion appetite** (Restrained/Instant, Tactile Subtle Springs, or Expressive Showcase)
   - **Reference images, URLs, or non-negotiable constraints** (what cannot change)
4. If the user skips items or says "you decide," lock sensible defaults for the product category and state your assumptions briefly before moving on.

### Phase 1 — Reference Image or Existing Figma Analysis *(Skip if neither provided)*
- **If a reference image is provided:** Load [reference-image-analysis.md](./references/reference-image-analysis.md). **`MUST` Never eyeball colors, spacing, or font sizes.** Run [`scripts/analyze_reference_image.py`](./scripts/analyze_reference_image.py) to measure DPR, Hex/OKLCH palette, structural bands, margins/gutters, cap-height font estimates, and 4px grid compliance. Map measured values to clean semantic tokens (snap `±2px` noise to `4px` grid; lift failing contrast to WCAG 2.2 AA while preserving hue/vibe). **`MUST` Tag every extracted value `[MEASURED]` or `[ESTIMATED]`.**
- **If an existing Figma file is provided:** Load [figma-and-code-workflows.md](./references/figma-and-code-workflows.md) and extract existing Variable collections, modes, and frame constraints before Phase 4.

### Phase 2 — Inspiration Research & Principle Extraction
- Load [research-and-concepts.md](./references/research-and-concepts.md).
- Study 3–4 strong real-world references for the **exact page or app type** (landing page, editorial site, SaaS app, dashboard, e-commerce, docs, or mobile screen).
- Extract **structural principles only** across 5 axes: Above-the-Fold Composition, Surface & Depth Grammar, Typographic Contrast, Proof / Interaction Rhythm, and Signature Micro-Detail.
- **`MUST` Never copy brand IP, copywriting, logos, or verbatim layouts.**

### Phase 3 — Divergent Brainstorming & Concept Selection
- Generate **3 genuinely distinct concepts** differing in composition, surface grammar, and typographic voice (not color-swapped clones).
- Score all 3 transparently using the weighted matrix in [research-and-concepts.md](./references/research-and-concepts.md) (Brand Fit 25%, Hierarchy/Clarity 25%, Anti-Slop Originality 20%, Accessibility Safety 15%, Feasibility 15%).
- Recommend the highest-scoring concept and confirm with the user (or blend preferred traits) before building tokens/UI.

### Phase 4 — Design System & Mathematical Tokens
- Load [design-system-and-tokens.md](./references/design-system-and-tokens.md) and [mathematical-ui-and-styles.md](./references/mathematical-ui-and-styles.md).
- Define all **11 foundations** before authoring views: Color (OKLCH + WCAG 2.2 AA), Typography (modular scale + Web fluid `clamp()` / RN absolute `pt`/`dp` `lineHeight` + `tabular-nums`), Spacing (`4px` grid + proximity law $d_{\text{inner}} < d_{\text{sibling}} < d_{\text{section}}$), Sizing & Touch Targets (`≥24px` web floor / `≥32px` icon buttons / `≥44pt` iOS / `≥48dp` Android), Elevation & Hue-Tinted Shadows, Concentric Border Radii, Borders & Focus Rings, Motion & Damped Springs, Breakpoints/Grids/`@container`, Semantic Z-Index Ladder, and Iconography.
- Use [`scripts/verify_design_math.py`](./scripts/verify_design_math.py) to verify contrast (including alpha-composited borders), fluid `clamp()`, OKLCH ramps (brand or neutral mode + custom dark canvas), `oklch`/`hex-to-oklch`, springs, concentric radii, and optical buttons — never guess the math.
- Author 3-tier tokens (`Primitive → Semantic → Component`) with Nathan Curtis naming (keep `light`/`dark` modes **out** of token keys) in W3C DTCG 2025.10 JSON, compiling cleanly to Web CSS/Tailwind v4 (`tokens.css`) and React Native (`rn-tokens.ts` / NativeWind `global.css`).

### Phase 5 — Workflow Execution (With Figma vs. Code-First)
- Load [figma-and-code-workflows.md](./references/figma-and-code-workflows.md), [component-libraries.md](./references/component-libraries.md), and [icon-and-asset-libraries.md](./references/icon-and-asset-libraries.md).
- **Workflow A (With Figma):** Map 3 Variable Collections using Figma's 4 core native variable types (`Color`, `Number`, `String`, `Boolean` — storing Timing/Easing/Spring curves canonically in W3C DTCG JSON + Number/String metadata), 1:1 Auto Layout ↔ Flexbox/Grid, matching component props, W3C DTCG JSON / Figma MCP sync, Code Connect, and mobile/web edge-case annotations.
- **Workflow B (Code-First without Figma):** Lock 1-page `DESIGN_BRIEF.md` → author token files first → scaffold prioritized components + accessible headless primitives → build the primary vertical slice with real domain copy (never Lorem ipsum, and **never** leak internal skill/QA jargon like `OKLCH Token Compiler`, `W3C DTCG`, or `2x Overflow` into public product copy unless the product itself is a design-system tool) → tune complex visuals iteratively → wire all 5 async states (**Ideal, Loading, Empty, Error, Partial/Overflow**) cleanly in code without exposing debug state-switcher bars in production UI.

### Phase 6 — Programmatic QA, Accessibility & Unslop Review
- Load [qa-and-unslop-checklist.md](./references/qa-and-unslop-checklist.md).
- **`MUST` Never declare a design finished by eyeballing it.** Run [`scripts/audit_ui_code.py`](./scripts/audit_ui_code.py) on generated code and verify all applicable QA gates:
  1. **Tokens & Math:** Zero raw hex literals, WCAG 2.2 AA contrast (`≥4.5:1` on primary, secondary, **tertiary/eyebrow labels, AND tinted status badges**; `≥3.0:1` UI borders/large text/charts), `4px` grid, concentric radii, `rem`-inclusive `clamp()` (Web).
  2. **Static Craft & A11y:** Visible `:focus-visible` rings (Web) / accessible roles & labels (RN), `transform`/`opacity`-only motion, reduced motion honored, semantic controls, semantic z-index, `tabular-nums`, accessible chart summaries.
  3. **Responsiveness & Alignment:** Zero horizontal overflow across target viewports (`1440px`/`768px`/`375px` Web; `360×800`/`375×667`/`390×844` RN); `≥16px` mobile web `<input>` text; optical icon/text alignment; valid heading hierarchy.
  4. **Consistency & Full State Coverage:** Verify **Loading** (geometry-matched skeletons), **Empty** + **Empty-Filtered**, **Error** (human-readable fix + Retry), and **Overflow/Long-Text** (`min-w-0` / `minWidth: 0`) states; verify Light + Dark parity (FOUC-free on Web); verify Icon Priority 1 → 5 compliance with zero silent substitutions.
  5. **React Native Mobile Gate *(required for RN)*:** `SafeAreaView` insets, `≥44pt` iOS / `≥48dp` Android targets (`hitSlop`), `1.5×` Dynamic Type scaling, keyboard avoidance, haptics, and `isReduceMotionEnabled()`.
- Run the **Unslop Pass** (Web & Mobile tells) and fix every failing check before delivery.

---

## Reference Index

| Reference File | When to Read |
|---|---|
| [references/component-libraries.md](./references/component-libraries.md) | Choosing Web (1–16) or React Native (1–4) libraries, headless primitives, chart a11y, avoid list |
| [references/icon-and-asset-libraries.md](./references/icon-and-asset-libraries.md) | Selecting icons (Priority 1–5), RN vs Web routing, `<AppIcon>` wrappers, missing-icon rule, Winkfold & Trazo |
| [references/design-system-and-tokens.md](./references/design-system-and-tokens.md) | W3C DTCG 2025.10 JSON, CSS/RN/NativeWind tokens, FOUC-free theme toggle, 16 Web + 6 Mobile component contracts |
| [references/mathematical-ui-and-styles.md](./references/mathematical-ui-and-styles.md) | Spacing, optical alignment, Web `clamp()` & RN typography, grids, OKLCH/WCAG, springs, Minimal→Maximal matrix |
| [references/reference-image-analysis.md](./references/reference-image-analysis.md) | Extracting measured tokens/layout from screenshots and tagging `[MEASURED]` vs `[ESTIMATED]` |
| [references/figma-and-code-workflows.md](./references/figma-and-code-workflows.md) | Running Figma-first (4 variable types + DTCG motion, MCP, mobile handoff) or Code-first workflows |
| [references/research-and-concepts.md](./references/research-and-concepts.md) | Inspiration sources, 5-axis rubric, Web + Editorial + Mobile benchmarks, 3-concept scoring, page adaptations |
| [references/qa-and-unslop-checklist.md](./references/qa-and-unslop-checklist.md) | 5 platform-tagged QA gates + Web/Mobile Unslop checklist |
| [`scripts/lookup.py`](./scripts/lookup.py) | Deterministic priority-aware search across 3,094 Web + 280 RN components, 21,097 icons, 195 Winkfold avatars & 162 Trazo stickers |
| [`scripts/verify_design_math.py`](./scripts/verify_design_math.py) | Verifying contrast (incl. alpha), `clamp()`, `oklch`/`hex-to-oklch`, springs, concentric radii, ramps, optical buttons |
| [`scripts/analyze_reference_image.py`](./scripts/analyze_reference_image.py) | Measuring DPR, Hex/OKLCH palette, bands, margins/gutters, cap-height text, and 4px grid compliance |
| [`scripts/audit_ui_code.py`](./scripts/audit_ui_code.py) | Programmatic static craft & accessibility linter (raw hex, focus rings, z-index, clamp, layout animations, emoji chrome) |
