---
name: doomify-icons
description: >-
  Surgical icon selection, replacement, harmonization, and accessibility skill
  for existing Web and React Native / Expo UIs. Enforces strict icon library
  priority (1. D2 Studio Icons -> 2. PixilUI -> 3. Reicon -> 4. Made of Jelly ->
  5. Boxicons), style matching across fallbacks, explicit missing-icon escalation,
  and removal of emoji UI chrome without redesigning unrelated parts of the UI.
license: MIT
metadata:
  author: Abhishek
  version: "2.0.0"
  platforms: "web,react-native"
---

# Doomify Icons — Strict Priority Icon Pipeline & Harmonization

Add, replace, audit, or harmonize icons in an **existing** Web or React Native UI using the user's strict 5-library priority chain—without touching unrelated layout, colors, or copy.

## Non-Negotiable Priority Order (`MUST`)

Resolve **every single icon** deterministically by running [`scripts/lookup.py`](./scripts/lookup.py) against the bundled **21,097-icon catalog** (never guess icon names and never read `data/icons.json.gz` directly):

```bash
python3 scripts/lookup.py icon search calendar trash settings --tone duotone
python3 scripts/lookup.py icon home wallet chart --tone outline --platform rn
```

Priority chain enforced automatically by `lookup.py`:
1. **`D2 Studio Icons`** (`https://icons.d2studio.dev/`, `@icons-d2/react` / `@icons-d2/react-native`, 14,458 icons)
2. **`PixilUI Icons`** (`https://icons.pixilui.com/`, `@pixilui/icons`, 1,653 animated/stateful icons)
3. **`Reicon`** (`https://reicon.dev/`, `reicon-react` / `reicon-react-native`, 2,707 Outline/Filled icons)
4. **`Made of Jelly`** (`https://madeofjelly.com/`, `madeofjelly`, 100 animated icons)
5. **`Boxicons`** (`https://boxicons.com/`, `@boxicons/react`, 2,179 Regular/Solid/Brand icons)

---

## Execution Workflow (5 Steps)

Load [references/icon-libraries.md](./references/icon-libraries.md) before modifying code.

### Step 1 — Audit Existing Icons & Ask Only Missing Tone Preference
1. Inspect existing icon imports, raw SVGs, and any emoji UI chrome (`🚀`, `✨`, `🔥`, `💡`, `✅`) in the target files.
2. Check if the user (or existing project) already locked an **icon tone** (`Duotone`, `Outline/Regular`, `Filled`, or `Light`). **Never re-ask** if already specified; ask concisely only if ambiguous.

### Step 2 — Walk Priority `1 → 5` for Every Icon
- Check **Priority 1 (`icons.d2studio.dev`)** first and lock **one consistent base pack** (e.g., *Solar Duotone* or *Solar Outline*) for the project.
- Fall back to `2 → 3 → 4 → 5` **only** when the icon is unavailable in higher-priority libraries (on React Native, route cleanly through native RN packs `1` & `3` or import raw SVGs via `react-native-svg`).
- **`MUST` Missing-Icon Escalation:** If **none** of the 5 libraries has a suitable icon for a concept, **STOP and tell the user** (list what was checked across `1 → 5` and propose crafting a matched custom `24×24` SVG, using an adjacent concept, or approving an external source). **Never silently substitute an unrelated icon or emoji.**

### Step 3 — Harmonize Every Fallback Icon (`MUST`)
Wrap icons in a unified `<AppIcon>` component (Web or RN pattern in [references/icon-libraries.md](./references/icon-libraries.md)) so any Priority 2–5 fallback matches Priority 1 seamlessly:
- Locked size steps only: `14 | 16 | 20 | 24 | 32 | 40` px/pt.
- Normalized `24×24` viewBox + `~2px` live-area padding (`opticalScale: 0.85–0.92` for edge-to-edge glyphs).
- Matched stroke weight (`1.5px` default, `1.25px` light, `2px` bold), caps/joins, and duotone secondary fill opacity (`0.20`).
- Strip all emoji UI chrome.

### Step 4 — Enforce Color, Alignment & Accessibility
- **Web:** `color="currentColor"`, `aria-hidden="true"` when decorative beside visible text, `aria-label` + desktop Tooltip on standalone `IconButton`s, `≥32×32px` desktop icon button box (`≥44×44px` mobile touch).
- **React Native:** Always pass an explicit resolved color token (`color={theme.text.primary}` — RN SVG has no `currentColor`), set `accessibilityElementsHidden` + `importantForAccessibility="no-hide-descendants"` on decorative icons, `accessibilityLabel` + `accessibilityRole="button"` + `hitSlop` (`≥44pt` iOS / `≥48dp` Android) on icon buttons.
- Keep inactive/active state tones consistent (e.g., Outline inactive → Filled active on navigation tabs).

### Step 5 — Report Source Audit Table
Summarize the icons added/replaced with a brief audit listing which Priority (`1–5`) supplied each icon, any harmonization applied, and any missing-icon escalations awaiting user choice.
