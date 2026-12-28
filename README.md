# Doomskills

**Modular UI/UX design engineering agent skills for Web (React, Next.js, Tailwind CSS v4) and React Native / Expo — powered by 100% pure TypeScript zero-dependency tooling and Blood Browser (`~10–25 MB RAM`) Eye + Hands QA.**

Built on the open Agent Skills specification (`SKILL.md` + progressive-disclosure `references/` + `templates/` + pure TypeScript `scripts/`) so you can run the full end-to-end design engineer (`doomify`) or cherry-pick surgical skills (`doomify-alignment`, `doomify-icons`, `doomify-avatars`) on existing UIs.

---

## Highlights

- **100% Pure TypeScript Tooling (Zero Python, Zero `npm install`):** Every verification, lookup, registry fetch, image analysis, and browser QA script runs natively on **Node 22.6+ / Node 26+** (`node scripts/*.ts`).
- **Live `/moodboard` Sign-Off Gate:** For new sites and redesigns, `doomify` scaffolds the app, pulls real catalog components & icons, launches `http://localhost:<port>/moodboard` (from `templates/MoodboardTemplate.tsx`), and surfaces clickable docs quick-links so you verify colors, typography, components, and icons **before** full pages are built.
- **Role-Segregated Component Libraries (18 Web Libraries · 3,598 Components):** Separate priority ladders for **Transitions (`Great UI` #1)**, **Progressive Blur (`Magic UI` pitch & direct pull)**, **Core UI (`Rare UI` → `Vengeance UI` → `Magic UI` → ...)**, **Charts (`Bklit Charts`)**, and **Loaders (`Dotmatrix`)**.
- **Strictly Segregated Design Inspiration Catalog (148 Sites):** `110` Galleries, `34` Reading publications, and `4` experimental finds sourced from `designeer.xyz/inspiration`, cleanly separated from component code libraries.
- **Blood Browser "Eye + Hands" (`blood-browser`, ~10–25 MB RAM):** Replaces heavy ~1 GB headless Chromium/Playwright with a single ~26 MB headless binary (`audit`, interactive `flow`, noise-free `study` that auto-strips cookie/waitlist/notify-me banners, mid-animation `crop`, ARIA `tree`, PNG `diff`, and native `mcp-config`).
- **1-Command Registry Fetcher & Auto-Retokenizer (`fetch-component.ts`):** Pulls live shadcn-compatible JSON, fixes `@/lib/utils`, normalizes `framer-motion → motion/react`, remaps raw neutral Tailwind classes to `--semantic-*` tokens, and flags leaked `lucide-react` imports with exact Priority 1–5 `<AppIcon>` lookups.
- **Verified Font Pairings + Live SVGL Brand Logos:** `18` curated `@fontsource`/Google typography stacks (`lookup.ts font`) + live [SVGL](https://svgl.app/) SVG brand logo search (`lookup.ts brand`).

---

## Quick Install

### Via Vercel's Skills CLI (`npx skills add`) — Recommended
```bash
# Interactive install (choose all 4 skills or pick individual ones)
npx skills add AbhishekS04/doomskills

# Install a single skill directly
npx skills add AbhishekS04/doomskills --skill doomify
npx skills add AbhishekS04/doomskills --skill doomify-alignment
npx skills add AbhishekS04/doomskills --skill doomify-icons
npx skills add AbhishekS04/doomskills --skill doomify-avatars
```

### Via Standalone Zero-Dependency CLI (`bin/install.mjs`)
```bash
# List included skills
node ./bin/install.mjs --list

# Install all 4 skills into the current project (./.agents/skills/)
node ./bin/install.mjs

# Install a single skill
node ./bin/install.mjs --skill doomify-icons

# Install globally for Antigravity (~/.gemini/config/skills/)
node ./bin/install.mjs --global

# Install across Antigravity, Claude Code, Cursor, and Codex
node ./bin/install.mjs --agent all --global --force
```

### Optional: Install Blood Browser (For Live Eye + Hands QA)
Install [`blood-browser`](https://github.com/context-dot-dev/blood-browser) onto your `PATH` (or `~/.local/bin/blood-browser`) to unlock headless visual audits, interactive flow testing, and noise-free inspiration crawling at ~10–25 MB RAM.

To also attach Blood Browser natively as an MCP server:
```bash
node ./skills/doomify/scripts/blood-eye.ts mcp-config
```

---

## Skills Included

| Skill | Role | Best Used When |
|---|---|---|
| **`doomify`** | Universal End-to-End | Designing, researching, tokenizing, moodboarding, building, and live-QA'ing full landing pages, portfolios, web apps, dashboards, mobile screens, or design systems from scratch. |
| **`doomify-alignment`** | Surgical Layout & Spacing | Fixing alignment, spacing, padding, 4px grid compliance, optical icon/button/keycap balance, concentric border radii, vertical dead voids, or responsive overflow on an **existing** UI. |
| **`doomify-icons`** | Surgical Icon Pipeline | Adding, auditing, replacing, or harmonizing icons on an **existing** UI in strict Priority `1 → 5` order, with fallback visual matching, missing-icon escalation, and zero emoji chrome. |
| **`doomify-avatars`** | Surgical Avatars & Stickers | Upgrading user avatars (**Winkfold**), stickers & empty-state illustrations (**Trazo**), optical `1px` inner rings, avatar stacks, and offline initials fallbacks on an **existing** UI. |

---

## How `/doomify` Works (7-Phase Pipeline)

1. **Phase 0 — Smart Intake & Progressive Blur Pitch:** Inspects the workspace first (never re-asks what's already stated), asks only missing high-signal prefs (stack, theme, icon tone, optional Lenis smooth scroll), and proactively asks: *"Do you want a progressive blur edge effect (Magic UI)?"*
2. **Phase 1 — Reference Image / Figma Analysis *(if provided)*:** Measures DPR, Hex/OKLCH palette, bands, margins, cap-height font estimates, and 4px grid compliance via `analyze-reference-image.ts` (zero external deps).
3. **Phase 2 — Design Inspiration Research:** Queries the segregated **148-site Design Inspiration catalog** (`lookup.ts inspiration`) and crawls 3–4 references headlessly via `blood-eye.ts study` (auto-dismissing cookie/waitlist/notify-me banners) to extract structural principles only — never copying IP.
4. **Phase 3 — 3 Distinct Concepts & Weighted Scoring:** Generates 3 genuinely different directions and scores them transparently before writing code.
5. **Phase 4 — Tokens, Pulled Components & Live `/moodboard` Gate (`MUST`):** Verifies OKLCH contrast/ramps/`clamp()`/springs, picks a curated font pairing, pulls real role-segregated components (`fetch-component.ts`) and Priority 1–5 icons (`lookup.ts icon`), builds `/moodboard` (`templates/MoodboardTemplate.tsx`), runs `localhost`, and **pauses for user verification** before building full pages.
6. **Phase 5 — Full Build Execution:** Assembles production pages from the locked tokens, pulled components, accessible headless primitives (`Base UI` / `React Aria`), `<AppIcon>`, optional Lenis smooth scroll, real copy, and all 5 async states.
7. **Phase 6 — Static, Bundle & Live Blood Browser "Eye + Hands" QA:** Runs `audit-ui-code.ts` (raw hex, focus rings, z-index, leaked Lucide, Tailwind v4 `border-1.5`, eager heavy imports, `≤250 KB` gzip chunk budget) + `blood-eye.ts audit` (single-pass Light/Dark across `1440×900`, `768×1024`, `375×812`) + `blood-eye.ts flow` (clicks theme toggles/modals/forms + ARIA Accessibility Tree) + asks whether to keep `/moodboard` (lazy-loaded) or strip it before deploy.

---

## Role-Segregated Curated Libraries

### 1. Web Component Libraries (18 Libraries · 3,598 Indexed Components)

- **Transitions, Page Animations & Theme-Switch (`--role transitions` — 90% of transition UI):**
  1. [**Great UI**](https://www.great-ui.com/components) *(Primary)* · 2. [Transitions.dev](https://transitions.dev/) · 3. [SmoothUI](https://smoothui.dev/) · 4. [Magic UI](https://magicui.design/) · 5. [Toggle Supply](https://www.toggle.supply/)
- **Progressive Blur Specialist (Pitch & Direct Pull):**
  - [**Magic UI — Progressive Blur**](https://magicui.design/docs/components/progressive-blur) (`npx shadcn@latest add https://magicui.design/r/progressive-blur.json`)
- **Core UI Components, Interactive Blocks & Effects (`--role ui`):**
  1. [**Rare UI**](https://www.rareui.com/components) · 2. [**Vengeance UI**](https://www.vengenceui.com/) · 3. [**Magic UI**](https://magicui.design/) · 4. [Obsidian UI](https://www.obsidianui.dev/components) · 5. [React Bits](https://reactbits.dev/) · 6. [Componentry](https://componentry.dev/) · 7. [OpenSourceUI](https://opensourceui.in/) · 8. [SmoothUI](https://smoothui.dev/) · 9. [Watermelon UI](https://ui.watermelon.sh/home) · 10. [Unlumen UI](https://ui.unlumen.com/components) · 11. [UIArc](https://uiarc.dev/components/) · 12. [Easy UI](https://easyui.site/) · 13. [BeUI](https://beui.dev/) · 14. [Toggle Supply](https://www.toggle.supply/)
- **Charts & Data Visualization (`--role charts`):**
  1. [**Bklit Charts**](https://bklit.com/charts)
- **Loaders & Matrix Status Indicators (`--role loaders`):**
  1. [**Dotmatrix**](https://dotmatrix.zzzzshawn.cloud/)

*(Paired with `@base-ui/react` or `React Aria Components` underneath when complex WAI-ARIA primitives are needed.)*

### 2. Design Inspiration Websites (148 Curated Sites — Strictly Segregated)
Bundled from [`designeer.xyz/inspiration`](https://designeer.xyz/inspiration) into `data/inspirations.json.gz` (**110 Galleries**, **34 Reading**, **4 Uncategorised**) — including `Minimal Gallery`, `Godly`, `Saaspo`, `SEESAW`, `Supahero`, `Herogrids`, `UI Sections`, `60fps`, `Details`, `Sombra`, `Dark Mode Design`, `Liquid Glass Design`, `navbar.design`, `footer.design`, `desengs.com`, `Wall of Portfolios`, `perfolios.`, `Mobbin`, `Interface Craft`, `Refactoring UI`, `Practical Typography`, `Inclusive Components`, and `Animations.dev`.

### 3. React Native & Expo Component Libraries (`1 → 4`)
1. **React Native Reusables** · 2. **HeroUI Native** · 3. **Tamagui** · 4. **Expo UI (`@expo/ui`)**

### 4. Icon Libraries (Strict Priority `1 → 5`) & Brand Logos
1. [**D2 Studio Icons**](https://icons.d2studio.dev/) *(Primary)* · 2. [PixilUI Icons](https://icons.pixilui.com/) · 3. [Reicon](https://reicon.dev/) · 4. [Made of Jelly](https://madeofjelly.com/) · 5. [Boxicons](https://boxicons.com/)
- **Brand & Tech-Stack Logos:** Live [**SVGL**](https://svgl.app/) API via `node scripts/lookup.ts brand <query>`

> Every fallback icon is visually harmonized to Priority 1's size step, stroke weight, viewBox padding, and tone mode. If no library has a suitable icon, the agent stops and tells you instead of silently substituting an unrelated icon.

### 5. Avatars & Stickers (Optional / Contextual)
1. [Winkfold](https://winkfold.dev/) (`@winkfold/avatars`, 195 SVG avatars / 10 packs)
2. [Trazo](https://trazo.akoder.xyz/) (`trazo-stickers`, 162 SVG stickers / 14 categories)

---

## Pure TypeScript CLI Scripts (Node 22.6+, Zero Dependencies)

Doomskills bundles **25,498 indexed local catalog entries** (`data/*.json.gz`: `3,598` Web components, `280` RN components, `21,097` icons, `195` avatars, `162` stickers, `148` inspiration sites, `18` font pairings) + live **SVGL** brand search:

| Script | Purpose | Example |
|---|---|---|
| **`scripts/lookup.ts`** | Role-segregated component, icon, avatar, sticker, inspiration, font pairing & SVGL brand lookup | `node scripts/lookup.ts component "page transition" "progressive blur"` |
| **`scripts/fetch-component.ts`** | 1-command live shadcn registry puller, `@/lib/utils` normalizer, `--semantic-*` auto-retokenizer & leaked-icon detector | `node scripts/fetch-component.ts --library magicui --slug progressive-blur` |
| **`scripts/blood-eye.ts`** | Blood Browser Eye + Hands CLI (`audit`, interactive `flow`, noise-free `study`, `crop`, ARIA `tree`, PNG `diff`, `mcp-config`) | `node scripts/blood-eye.ts audit http://127.0.0.1:5174/ --out-dir /tmp/qa` |
| **`scripts/verify-design-math.ts`** | WCAG 2.2 contrast (with `--alpha`), zoom-safe `clamp()`, OKLCH ramps, springs, concentric radii & optical buttons | `node scripts/verify-design-math.ts contrast "#13110E" "#FFFFFF"` |
| **`scripts/analyze-reference-image.ts`** | Pure-Node PNG/image analyzer measuring DPR, OKLCH palette, structural bands, margins/gutters & 4px grid compliance | `node scripts/analyze-reference-image.ts ./ref.png` |
| **`scripts/audit-ui-code.ts`** | Static craft, a11y, leaked Lucide, Tailwind v4 `border-1.5`, eager heavy import & `dist/` gzipped chunk size (`≤250 KB`) linter | `node scripts/audit-ui-code.ts src --dist dist` |

---

## Repository Layout

```text
doomskills/
├── package.json
├── README.md
├── bin/
│   └── install.mjs
└── skills/
    ├── doomify/
    │   ├── SKILL.md
    │   ├── data/                               # 25,498-item compressed catalog (*.json.gz + manifest.json)
    │   ├── references/
    │   │   ├── blood-browser-eye.md            # Blood Browser Eye + Hands & MCP guide
    │   │   ├── component-libraries.md          # 18 role-segregated Web + 4 RN libraries
    │   │   ├── design-system-and-tokens.md
    │   │   ├── figma-and-code-workflows.md
    │   │   ├── icon-and-asset-libraries.md
    │   │   ├── mathematical-ui-and-styles.md
    │   │   ├── qa-and-unslop-checklist.md
    │   │   ├── reference-image-analysis.md
    │   │   └── research-and-concepts.md        # 148-site Design Inspiration catalog
    │   ├── templates/
    │   │   └── MoodboardTemplate.tsx           # Reusable lazy-loaded /moodboard starter
    │   └── scripts/                            # 100% pure TypeScript (zero Python)
    │       ├── analyze-reference-image.ts
    │       ├── audit-ui-code.ts
    │       ├── blood-eye.ts
    │       ├── fetch-component.ts
    │       ├── lookup.ts
    │       └── verify-design-math.ts
    ├── doomify-alignment/
    │   ├── SKILL.md
    │   ├── references/alignment-rules.md
    │   └── scripts/verify-design-math.ts
    ├── doomify-icons/
    │   ├── SKILL.md
    │   ├── data/icons.json.gz                  # 21,097 icons across Priority 1->5
    │   ├── references/icon-libraries.md
    │   └── scripts/lookup.ts
    └── doomify-avatars/
        ├── SKILL.md
        ├── data/avatars-stickers.json.gz       # 195 Winkfold avatars + 162 Trazo stickers
        ├── references/avatar-and-sticker-libraries.md
        └── scripts/lookup.ts
```

---

## License

MIT
