---
name: doomify-alignment
description: >-
  Surgical spacing, padding, optical alignment, concentric border-radius, and
  responsive layout skill for existing Web (React/Next.js/Tailwind/CSS) and
  React Native / Expo UIs. Use when the user asks to fix alignment, spacing,
  padding, uneven grids, vertical voids, cramped buttons/keycaps, icon-to-text
  alignment, concentric corners, overflow, or mobile safe-area layout without
  redesigning unrelated parts of the interface.
license: MIT
metadata:
  author: Abhishek
  version: "1.0.0"
  platforms: "web,react-native"
---

# Doomify Alignment — Surgical Layout, Spacing & Optical Alignment

Fix layout, spacing, padding, optical alignment, concentric radii, and overflow bugs on an **existing** Web or React Native UI without breaking or redesigning unrelated visual identity, colors, or architecture.

## Core Scope Guardrail (`MUST`)

- **Surgical edits only:** Preserve the user's existing palette, fonts, copy, and overall aesthetic unless an alignment fix requires adjusting spacing, padding, radius, grid tracks, or flex alignment.
- **No guessing:** Verify button padding, concentric radii, and grid splits with [`scripts/verify-design-math.ts`](./scripts/verify-design-math.ts) instead of eyeballing pixel tweaks.

---

## Execution Workflow (5 Steps)

Load [references/alignment-rules.md](./references/alignment-rules.md) before making edits.

### Step 1 — Audit Before Editing
Inspect the target component(s), stylesheet(s), or screen(s) and list every alignment or spacing defect found:
1. **Off-grid spacing:** Arbitrary values like `p-[13px]`, `gap-[10px]`, `mt-[19px]` that violate the `4px` base grid.
2. **Broken proximity hierarchy:** Inner padding equal to or larger than sibling/section gaps (violating $d_{\text{inner}} < d_{\text{sibling}} < d_{\text{section}}$).
3. **Vertical dead voids:** `justify-between` stretching huge empty gaps inside uneven multi-column cards or panels.
4. **Optical misalignment:** Icons centered vertically to multi-line paragraphs instead of line 1; unbalanced button padding next to leading icons; cramped `<kbd>` keycaps; uncentered play triangles; missing Android `includeFontPadding: false`.
5. **Broken concentric radii:** Nested bezels/frames whose inner radius doesn't match $r_{\text{outer}} - p$, OR deep cards (`p >= r_outer` / `p > 24px`) wrongly clamped to `0px`.
6. **Overflow & baseline drift:** Missing `min-w-0` (`minWidth: 0` on RN), raw `1fr` instead of `minmax(0, 1fr)`, misaligned toolbar/filter baselines, or missing React Native safe areas / `44pt`–`48dp` touch targets.

### Step 2 — Confirm Only Missing Context
- Do **not** re-ask anything already obvious from the codebase or user prompt.
- Ask only if density intent (`compact`, `comfortable`, `spacious`) is genuinely ambiguous.

### Step 3 — Apply Mathematical & Optical Fixes
Follow [references/alignment-rules.md](./references/alignment-rules.md):
- Snap spacing to the `4px` grid (`2px` reserved solely for optical micro-nudges) and restore $d_{\text{inner}} < d_{\text{sibling}} < d_{\text{section}}$.
- Replace `justify-between` dead voids in variable-height sibling columns with top-aligned flow (`justify-start`) and explicit `16–24px` gaps.
- Align multi-line list icons to line 1 (`height: 1lh` on Web; `marginTop: Math.round((lineHeight - iconSize) / 2)` on RN).
- Reduce leading horizontal button padding by `4px` beside leading icons (`verify-design-math.ts optical-button <font_px> --size sm|md|lg`) and give inline `<kbd>` keycaps balanced edge breathing room.
- Fix concentric nested radii (`verify-design-math.ts radius <outer> <padding>`).
- Enforce `minmax(0, 1fr)` on CSS grids, `min-w-0` (`minWidth: 0`) on flex text children, and `SafeAreaView` + `≥44pt` iOS / `≥48dp` Android touch targets on RN.

### Step 4 — Verify Across Viewports & Edge States
- **Web:** Check Desktop (`1440px`), Tablet (`768px`), and Mobile (`375px`/`390px`) for zero horizontal overflow, clean filter/toolbar baselines, and long-string truncation (`2×` text length).
- **React Native:** Check `360×800` (Android), `375×667` (compact iOS), `390×844` (baseline iOS), `1.5×` Dynamic Type scaling, and keyboard-open spacing.

### Step 5 — Concise Before/After Summary
Report exactly which alignment, spacing, radius, and overflow issues were fixed and confirm zero regressions to unrelated styles.
