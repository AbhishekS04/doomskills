# Doomskills

**Modular UI/UX design engineering agent skills for Web (React, Next.js, Tailwind CSS v4) and React Native / Expo.**

Built on the open Agent Skills specification (`SKILL.md` + progressive-disclosure `references/` + runnable `scripts/`) so you can install the full end-to-end design engineer (`doomify`) or cherry-pick surgical skills (`doomify-alignment`, `doomify-icons`, `doomify-avatars`) on existing UIs.

---

## Quick Install

### Via Vercel's Skills CLI (`npx skills add`) — Recommended
```bash
# Interactive install (choose all 4 skills or pick individual ones)
npx skills add AbhishekS04/doomskills

# Install a single surgical skill directly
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

---

## Skills Included

| Skill | Role | Best Used When |
|---|---|---|
| **`doomify`** | Universal End-to-End | Designing, planning, tokenizing, building, or overhauling full landing pages, web apps, dashboards, mobile screens, or design systems from scratch (Figma, Code-first, or from reference screenshots). |
| **`doomify-alignment`** | Surgical Layout & Spacing | Fixing alignment, spacing, padding, 4px grid compliance, optical icon/button/keycap balance, concentric border radii, vertical dead voids, or responsive overflow on an **existing** UI. |
| **`doomify-icons`** | Surgical Icon Pipeline | Adding, auditing, replacing, or harmonizing icons on an **existing** UI in strict Priority `1 → 5` order, with fallback visual matching, missing-icon escalation, and zero emoji chrome. |
| **`doomify-avatars`** | Surgical Avatars & Stickers | Upgrading user avatars (**Winkfold**), stickers & empty-state illustrations (**Trazo**), optical `1px` inner rings, avatar stacks, and offline initials fallbacks on an **existing** UI. |

---

## Curated Library Priorities

### Web Component Libraries (`1 → 16`)
1. [BeUI](https://beui.dev/) · 2. [Toggle Supply](https://www.toggle.supply/) · 3. [Bklit Charts](https://bklit.com/charts) · 4. [Unlumen UI](https://ui.unlumen.com/components) · 5. [Dotmatrix](https://dotmatrix.zzzzshawn.cloud/) · 6. [Watermelon UI](https://ui.watermelon.sh/home) · 7. [SmoothUI](https://smoothui.dev/) · 8. [OpenSourceUI](https://opensourceui.in/) · 9. [Componentry](https://componentry.dev/) · 10. [React Bits](https://reactbits.dev/) · 11. [Obsidian UI](https://www.obsidianui.dev/components) · 12. [UIArc](https://uiarc.dev/components/) · 13. [Easy UI](https://easyui.site/) · 14. [Great UI](https://www.great-ui.com/components) · 15. [Rare UI](https://www.rareui.com/components) · 16. [Transitions.dev](https://transitions.dev/)

*(Paired with `@base-ui/react` or `React Aria Components` underneath when complex WAI-ARIA primitives are needed.)*

### React Native & Expo Component Libraries (`1 → 4`)
1. **React Native Reusables** · 2. **HeroUI Native** · 3. **Tamagui** · 4. **Expo UI (`@expo/ui`)**

### Icon Libraries (Strict Priority `1 → 5`)
1. [D2 Studio Icons](https://icons.d2studio.dev/) *(Primary)*
2. [PixilUI Icons](https://icons.pixilui.com/)
3. [Reicon](https://reicon.dev/)
4. [Made of Jelly](https://madeofjelly.com/)
5. [Boxicons](https://boxicons.com/)

> Every fallback icon is visually harmonized to Priority 1's size step, stroke weight, viewBox padding, and tone mode. If no library has a suitable icon, the agent stops and tells you instead of silently substituting an unrelated icon.

### Avatars & Stickers (`1 → 2`)
1. [Winkfold](https://winkfold.dev/) — deterministic geometric/animated SVG avatars
2. [Trazo](https://trazo.akoder.xyz/) — hand-drawn SVG stickers for empty states & playful surfaces

---

## Bundled Catalog & Verification Scripts

Doomskills ships with a **verified, compressed 24,828-item offline catalog** (`data/*.json.gz` — 3,094 Web components, 280 React Native components, 21,097 icons, 195 Winkfold avatars, and 162 Trazo stickers across all 27 libraries) queried via zero-dependency CLI scripts so agents never hallucinate component names or bloat context:

- **`scripts/lookup.py`** — Priority-aware instant search (`component`, `icon`, `avatar`, `sticker`, `stats`) returning exact install commands, packages, free/pro tier filtering, harmonization flags, and explicit `NOT_FOUND` escalation.
- **`scripts/verify_design_math.py`** — WCAG 2.2 contrast (with `--alpha`), zoom-safe fluid `clamp()`, `oklch` / `hex-to-oklch`, gamut-clamped OKLCH ramps (`brand` / `neutral` + custom dark canvas), damped harmonic springs, concentric border radii, and optical buttons.
- **`scripts/analyze_reference_image.py`** — PIL + NumPy screenshot analyzer that calibrates DPR, erodes anti-aliasing halos for Hex/OKLCH palettes, measures bands/margins/gutters/cap-height fonts, audits 4px grid compliance, and tags `[MEASURED]` vs. `[ESTIMATED]`.
- **`scripts/audit_ui_code.py`** — static craft & accessibility linter catching raw hex literals, unreplaced `outline: none`, off-ladder `z-index`, zoom-unsafe `clamp()`, layout transitions, missing reduced-motion guards, and emoji UI chrome.

---

## Repository Layout

```text
doomskills/
├── package.json
├── bin/
│   └── install.mjs
└── skills/
    ├── doomify/
    │   ├── SKILL.md
    │   ├── data/                           # Compressed 24,828-item catalog (*.json.gz + manifest.json)
    │   ├── references/
    │   └── scripts/                        # lookup.py, verify_design_math.py, analyze_reference_image.py, audit_ui_code.py
    ├── doomify-alignment/
    │   ├── SKILL.md
    │   ├── references/alignment-rules.md
    │   └── scripts/verify_design_math.py
    ├── doomify-icons/
    │   ├── SKILL.md
    │   ├── data/icons.json.gz              # 21,097 icons across Priority 1->5
    │   ├── references/icon-libraries.md
    │   └── scripts/lookup.py
    └── doomify-avatars/
        ├── SKILL.md
        ├── data/avatars-stickers.json.gz   # 195 Winkfold avatars + 162 Trazo stickers
        ├── references/avatar-and-sticker-libraries.md
        └── scripts/lookup.py
```

---

## License

MIT
