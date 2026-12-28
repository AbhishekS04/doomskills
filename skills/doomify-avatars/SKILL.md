---
name: doomify-avatars
description: >-
  Surgical avatar, sticker, and empty-state illustration skill for existing Web
  and React Native / Expo UIs. Replaces generic colored-circle initials and stock
  clip art with Winkfold avatars (Priority 1) and Trazo stickers (Priority 2),
  complete with optical inner rings, crisp offline initials fallbacks, and
  aesthetic restraint rules without redesigning unrelated parts of the UI.
license: MIT
metadata:
  author: Abhishek
  version: "3.0.1"
  platforms: "web,react-native"
---

# Doomify Avatars — Avatars, Stickers & Empty-State Visuals

Upgrade user avatars, workspace badges, onboarding moments, and empty-state illustrations on an **existing** Web or React Native UI using your prioritized libraries (**Winkfold** and **Trazo**) without altering unrelated layouts or design tokens.

## Non-Negotiable Library Priorities & Lookup (`MUST`)

Query exact avatar packs and sticker slugs **100% offline** via [`scripts/lookup.ts`](./scripts/lookup.ts) (bundled **195 Winkfold avatars + 162 Trazo stickers** — zero live scraping, never guess names):

```bash
node scripts/lookup.ts avatar --pack bauhaus
node scripts/lookup.ts sticker coffee notebook music
```

1. **Avatars (Priority 1):** **`Winkfold`** (`https://winkfold.dev/`, `npm install @winkfold/avatars`) — 195 deterministic SVG avatars across 10 packs (`doodles`, `blocks`, `profiles`, `bloom`, `stamps`, `pixels`, `blots`, `bauhaus`, `planets`, `petals`) + URL API.
2. **Stickers & Playful Illustrations (Priority 2):** **`Trazo`** (`https://trazo.akoder.xyz/`, `npm i trazo-stickers`) — 162 hand-drawn crayon/wax-textured SVG stickers across 14 categories.

---

## Execution Workflow (4 Steps)

Load [references/avatar-and-sticker-libraries.md](./references/avatar-and-sticker-libraries.md) before editing code.

### Step 1 — Audit Existing Avatars, Fallbacks & Empty States
Inspect the target UI for:
- Bland flat grey/random-color circle initials or broken `<img>` tags with no fallback.
- Missing `1px` optical inner rings (causing light-colored photos to bleed into light backgrounds or dark photos into dark cards).
- Generic stock illustrations or emoji placeholders (`🚀`, `✨`, `🎉`) in empty states or onboarding cards.
- Missing `alt` / `accessibilityLabel` attributes or aspect-ratio shifts (CLS).

### Step 2 — Match Visual Restraint to Product Tone (`SHOULD`)
- **Avatars (`Winkfold`):** Great across almost all products (SaaS, developer tools, consumer apps, portfolios, comments, profiles). Pick a pack and palette harmonized with the product's existing semantic tokens (e.g., subtle Bauhaus/geometric pack for technical tools; expressive Planets/Poppies for consumer apps).
- **Stickers (`Trazo`):** Use selectively for **empty states, onboarding, creative/consumer apps, and playful interactive moments**. **Omit** crayon/playful stickers in austere enterprise/fintech data tables unless the user explicitly asks for an expressive aesthetic.

### Step 3 — Implement With Optical Craft & Resilient Fallbacks (`MUST`)
- **Locked Avatar Sizes:** `24 | 32 | 40 | 48 | 64px` (`rounded-full` for people, `rounded-md` / `8px` for workspaces/organizations).
- **Optical Inner Ring:** Always apply a subtle `1px` inset ring (`ring-1 ring-inset ring-black/10` in light mode, `ring-white/15` in dark mode; `borderWidth: 1` on RN) so edges stay crisp on every background.
- **3-Layer Fallback Chain:** Real user photo (with `object-cover` + explicit width/height) → **Winkfold** deterministic SVG avatar (seeded by user ID/email) → high-contrast accessible initials fallback when offline or if image/SVG loading fails.
- **Avatar Stacks:** Overlap cleanly (`-space-x-2` / `marginLeft: -8`) with a `2px` cutout border matching `--semantic-bg-surface` (or `bg.surface` on RN) + tabular `+N` overflow badge.
- **Accessibility & Motion:** Meaningful `alt` / `accessibilityLabel` (or `aria-hidden="true"` when directly paired with the user's visible full name); pause animated Winkfold variants or Trazo interactions under `prefers-reduced-motion` / `isReduceMotionEnabled()`.

### Step 4 — Verify Light/Dark Parity & Touch Targets
- Inspect avatars and stickers on both Light and Dark surfaces (zero harsh white boxes on dark cards, zero invisible dark strokes on obsidian surfaces).
- Ensure clickable profile avatars meet `≥32×32px` desktop and `≥44pt` iOS / `≥48dp` Android touch targets (`hitSlop`).
