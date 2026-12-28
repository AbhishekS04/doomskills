# Inspiration Research, Benchmarks & Concept Scoring

Avoid regression to generic AI templates by studying strong real-world references, extracting structural principles (never copying), and brainstorming 3 distinct concepts before locking a direction.

---

## 1. Design Inspiration Websites *(148 Curated Sites — Strictly Segregated from Component Libraries)*

> **Category Separation Rule (`MUST`):** Design Inspiration Websites are strictly for studying **layout structure, whitespace, typography, color mood, and visual direction** (never copying IP). Actual component code comes strictly from **Component Libraries** ([component-libraries.md](./component-libraries.md)).

The skill bundles **148 curated Design Inspiration & Reading listings** sourced from `https://designeer.xyz/inspiration` inside `data/inspirations.json.gz` (**110 Galleries**, **34 Reading**, **4 Uncategorised**). Query them deterministically during Phase 2 instead of guessing URLs:

```bash
# Search curated inspiration galleries by page type, section, or visual style
node scripts/lookup.ts inspiration "portfolio" "hero" "dark mode" "footer" --category galleries --limit 5

# Search micro-interaction & motion study sites
node scripts/lookup.ts inspiration "micro-interaction" "motion" "liquid glass" --limit 6

# Search UI craft essays, typography & accessibility reading
node scripts/lookup.ts inspiration "typography" "animation" "accessibility" --category reading --limit 5

# Visually inspect a public inspiration site using Blood Browser (~10-25 MB RAM)
node scripts/blood-eye.ts study https://minimal.gallery/ --out /tmp/inspo-study.png
```

| Category | Indexed Count | High-Signal Standouts |
|---|---|---|
| **`galleries`** | `110` | `Godly`, `Minimal Gallery`, `Saaspo`, `SEESAW`, `Supahero`, `Herogrids`, `UI Sections`, `Design Details`, `60fps`, `Details`, `Sombra`, `Dark Mode Design`, `Liquid Glass Design`, `navbar.design`, `footer.design`, `cta.gallery`, `desengs.com`, `Folios Gallery`, `Wall of Portfolios`, `perfolios.`, `Mobbin`, `Screenlane`, `UI Labs`, `Browse.cool` |
| **`reading`** | `34` | `Interface Craft`, `Refactoring UI`, `Practical Typography`, `Inclusive Components`, `Josh Comeau`, `Design Spells`, `Animations.dev`, `SVG Guide`, `Laws of UX`, `The Shape of AI`, `User Interface Wiki`, `Interfaces`, `Codrops`, `Making Software` |
| **`uncategorised`** | `4` | `gaki`, `Everyday Life in ASCII`, `Multi-chain Selector`, `iOTA` |

---

## 2. Five-Axis Principle Extraction Rubric (`MUST` — Steal Structure, Never IP)

For 3–4 strong references matching the user's exact page or app type, summarize **only structural principles**:

1. **Above-the-Fold Composition:** Split vs. centered editorial vs. live product canvas (Web) or primary numeric/action anchor height within `390×844` (Mobile); comprehension within `<3 seconds`.
2. **Surface & Depth Grammar:** Shared `1px` hairlines vs. layered shadows vs. alternating light/dark chapters vs. OLED tonal steps.
3. **Typographic Contrast:** Display-to-body scale ratio, weight delta, tracking, and `tabular-nums` / monospace metadata discipline.
4. **Proof / Interaction & Feed Rhythm:** For marketing pages: social proof placement, interactive mini-UI proof, objection handling. For Web/Mobile apps: primary workflow density, progressive disclosure, thumb-zone ergonomics, and list/chart cadence.
5. **Signature Micro-Detail:** One memorable craft touch (interactive command bar, live code-to-preview toggle, touch-scrubbable chart with haptics, velocity bottom sheet, or inline citation margin card).

**Never** copy brand wording, illustrations, logos, color schemes verbatim, or exact screen layouts.

---

## 3. Structural Benchmarks Across Domains (Web Tech, Editorial/Consumer & Mobile)

Use these canonical references to calibrate visual taste (not as templates to clone):

### A. Developer & SaaS Web Benchmarks
1. **Linear (`linear.app`) — Tactile Dark Precision:** Near-black obsidian canvas (`#08090A–#0B0C0E`), elevated cards (`+3–5% L`), `1px` top-lit translucent borders (`rgba(255,255,255,0.08)`), tight `-0.03em` H1, `120–160px` section breathing room. *Takeaway:* Let the **real framed product UI** be the hero visual.
2. **Stripe (`stripe.com`) — Modular Enterprise Authority:** Alternates white, cool slate (`#F6F9FC`), and deep navy bands for long-page pacing; hairline column rails; embeds **live interactive mini-UIs** inside marketing sections. *Takeaway:* Replace vague feature bullets with live interactive proof.
3. **Raycast (`raycast.com`) — Keyboard-First Tactile Craft:** Anchors the hero immediately around the product's signature interaction metaphor (command bar) with authentic `<kbd>` keycaps (`⌘`, `K`, `↵`). *Takeaway:* Lead with the core interaction mental model.
4. **Resend (`resend.com`) — Developer-Editorial Restraint:** Stark monochrome + single inverted high-contrast CTA; tabbed SDK code paired with live rendered output right below the fold. *Takeaway:* Inspectable DX beats 6 generic icon cards.
5. **Vercel (`vercel.com`) — Swiss Hairline Grid Architecture:** Shared-border `1px` hairline bento grids (`gap: 1px` on `--semantic-border-subtle`); color strictly reserved for real telemetry charts. *Takeaway:* Shared hairline grids eliminate "floating card soup."

### B. Editorial & Consumer Web Benchmarks
6. **Stripe Press / iA (`press.stripe.com`, `ia.net`) — Literary Editorial Craft:** Warm paper canvas (`#F7F5F2`), high-contrast optical serif display (`r = 1.414+`), disciplined `60–65ch` reading measure, tonal paper chapters without drop-shadow clutter, hanging punctuation, and quiet hairline footnotes. *Takeaway:* Typographic proportion and warm tonal contrast create unmistakable authority with zero flashy effects.
7. **Airbnb (`airbnb.com`) — Scannable Consumer Storefront:** High-trust photo-first aspect-locked grids, compact sticky filter bar with category icons, upfront total pricing (`tabular-nums`), and frictionless booking summary card. *Takeaway:* Clear trust signals and aspect-locked media prevent visual chaos in dense consumer browsing.

### C. Mobile App Benchmarks (iOS & Android / React Native)
8. **Copilot Money — Scannable Dark Fintech Clarity:** Compact top header (`≤56pt`), one primary `tabular-nums` balance anchor paired directly above a touch-scrubbable cashflow chart, hairline-separated category budgets, and crisp transaction rows that stay legible under larger font sizes. *Takeaway:* Keep numeric anchor + trend chart above the fold without wasting 40% of the screen on decorative chrome.
9. **Apple Wallet / Card — Tactile Native Restraint:** Pure OLED canvas + elevated grouped surfaces, crisp `SF` hierarchy, zero redundant borders, haptic ticks on dial/chart scrubs, and native sheet detents that respect the Home Indicator. *Takeaway:* Native OS physics and restraint outperform custom decorative widgets on mobile.
10. **Mercury Mobile / Monzo — Actionable Activity Feeds:** Fast thumb-zone primary action, unambiguous inflow/outflow formatting (`tabular-nums` + sign + semantic color), effortless pull-to-refresh, and clear empty/offline banners that never block viewing cached balances. *Takeaway:* Mobile feeds prioritize scan speed, thumb reachability, and resilient offline/error states.

---

## 4. Divergent Brainstorming & Weighted Concept Scoring (`MUST`)

Generate **3 genuinely distinct concepts** that differ in **composition, surface grammar, and typographic voice** (never three copies of the same layout with different accent colors). Score each `1–5`:

| Criterion | Weight | Scoring Question |
|---|---|---|
| **1. Brand & Audience Fit** | `25%` | Does the visual language signal the right category, tone, and trust level to the buyer? |
| **2. Above-the-Fold Hierarchy & Clarity** | `25%` | Within 3 seconds, is it obvious what it is, who it's for, and what to do next? |
| **3. Anti-Slop Originality & Craft** | `20%` | Does it avoid generic AI templates and feature a distinctive, product-authentic focal point? |
| **4. Accessibility & Contrast Safety** | `15%` | Do all proposed surfaces, text inks, and interactive controls cleanly pass WCAG 2.2 AA (and `1.5×` Dynamic Type on mobile)? |
| **5. Engineering Feasibility & Speed** | `15%` | Can it ship cleanly with semantic tokens, `60fps` motion, and rock-solid responsive/native fidelity? |

Compute `Weighted Score = Σ (Weight_i × Score_i)` (max `5.00`), present all 3 concepts concisely with trade-offs, and recommend the winner (or offer to blend specific traits) before building tokens and UI.

---

## 5. Adapting Structure by Page & Platform Type

| Surface Type | Primary Goal | Structural & UX Priorities |
|---|---|---|
| **SaaS / Editorial Landing Page** | Comprehension + conversion | Slim navbar (`56–64px`, `≤5` links), real product UI hero, proof strip, 3–4 varied sections (asymmetric bento / split / interactive demo), transparent pricing, FAQ, crisp footer. |
| **Authenticated SaaS App** | Speed & zero friction | Collapsible sidebar (`240px` / `64px` rail), instant `⌘K` (`0ms`), compact `1.125–1.20` type scale, optimistic UI, all 5 async states. |
| **Admin / Analytics Dashboard** | Scannability & density | Top KPI row (`tabular-nums`, delta badges), **Bklit Charts**, filterable Data Table with sticky header, `compact` density mode, colorblind-safe chart series. |
| **E-Commerce Storefront** | Trust + purchase velocity | Faceted filters, locked-aspect media gallery, sticky mobile Add-to-Cart (`≥48px`), upfront shipping/returns, streamlined cart drawer. |
| **Documentation Site** | Reading ergonomics | 3-column layout (tree nav `260px`, prose `≤68ch`, sticky TOC `220px`), instant `⌘K` search, copyable code blocks. |
| **AI / Conversational App** | Trust & streaming clarity | Sticky prompt bar (keyboard-safe), streaming canvas, clear tool/status indicators (**PixilUI** / **Dotmatrix**), citations, transparent approval & error retry states. |
| **React Native / Expo Screen** | Native OS ergonomics | `SafeAreaView`, bottom tab bar (`≤5` tabs, filled active / outline inactive), `≥44pt` iOS / `≥48dp` Android targets, native bottom sheets, swipe-back gestures, haptics (`expo-haptics`), keyboard avoidance. |
