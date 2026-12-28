# Icon, Avatar & Sticker Libraries (User Priority Order)

User asset library selections take strict priority over all general recommendations (such as Phosphor or Lucide).

## Deterministic Asset Lookup (`MUST` — Zero Guessing)

Never guess icon names or silently swap unrelated icons. Query the bundled **21,097-icon + 195-avatar + 162-sticker catalog** via [`scripts/lookup.py`](../scripts/lookup.py):

```bash
# Walks Priority 1 -> 5 strictly; returns exact slugs, packages, harmonization flags, or NOT_FOUND escalation
python3 scripts/lookup.py icon search calendar trash settings --tone duotone
python3 scripts/lookup.py icon home wallet chart --tone outline --platform rn

# Browse Winkfold avatar packs & search Trazo stickers
python3 scripts/lookup.py avatar --pack bauhaus
python3 scripts/lookup.py sticker coffee notebook music
```

---

## 1. Icon Libraries (Strict Priority 1 → 5)

For **every single icon** on Web or React Native, resolve icons in this exact priority order:

| Priority | Library | URL | Packages & Verified Catalog | Supported Targets |
|---|---|---|---|---|
| **1 (Primary)** | **D2 Studio Icons** (`icons-d2`) | `https://icons.d2studio.dev/` | `@icons-d2/react` · `@icons-d2/react-native` — **14,458 icons** (*Solar* 10,152 [Bold/Bold Duotone/Line Duotone/Linear/Outline/Broken], *Pixelarticons* 1,036, *Sticker* 1,200, *Vadivam* 2,070) + MCP | **Web & React Native**, Vue, Svelte, Angular, SVG |
| **2** | **PixilUI Icons** | `https://icons.pixilui.com/` | `@pixilui/icons` — **1,653 animated & stateful icons** (AI jobs: `reasoning`, `model`, `plan`, `stream`, `queued`, `done`, everyday UI) | Web (React, Tailwind, shadcn); static SVG for RN |
| **3** | **Reicon** | `https://reicon.dev/` | `reicon-react` · `reicon-react-native` — **2,707 icons** (`Outline`, `Filled`) on `24×24` grid | **Web & React Native**, Vue, Svelte, Angular, Flutter, SVG |
| **4** | **Made of Jelly** | `https://madeofjelly.com/` | `madeofjelly` — **100 animated icons** (`reply`, `repost`, `like`, `views`, `bookmark`, `share`, `bell`, `camera`, etc.) | Web (React / SVG) |
| **5** | **Boxicons** | `https://boxicons.com/` | `@boxicons/react` — **2,179 icons** (`basic` Regular 1,884, `filled` Solid 1,884, `brands` Logos 295) | Web fonts, CSS, React/SVG (raw SVG via `react-native-svg` on RN) |

---

## 2. Strict Icon Resolution & Style-Matching Protocol (`MUST`)

Execute this exact decision tree for **every** icon needed in a design or codebase:

1. **Check Priority 1 (`icons.d2studio.dev`) first.**
   - Select the pack inside `icons.d2studio.dev` that matches the user's chosen **icon tone** from Phase 0 Intake (e.g., *Solar Duotone* for Duotone, *Solar Outline/Linear* for Outline, *Solar Bold* for Filled, *Pixelarticons* only for explicit pixel/retro aesthetics). Lock **one consistent base pack** for the whole project.
2. **Fall back strictly in order (`2 → 3 → 4 → 5`) ONLY if the icon is missing from higher-priority libraries.**
   - **React Native Routing Note:** Priority 1 (`D2 Studio Icons`) and Priority 3 (`Reicon`) ship native React Native support. On React Native, if a Priority 2 (`PixilUI`) icon is web-only DOM animation, either export its static SVG via `react-native-svg` / `react-native-svg-transformer` or continue immediately to Priority 3 (`Reicon`) while keeping the strict order documented.
   - **Offline Planning Rule:** When planning without live registry access, do **not** invent unverified icon component names — label them `[VERIFY AT REGISTRY]` and still escalate genuinely niche/unavailable concepts immediately.
   - Log internally which library supplied each fallback icon so the user can audit visual consistency.
3. **Harmonize Every Fallback Icon to Match Priority 1 (`MUST`):**
   Whenever an icon comes from Priority 2–5, normalize it inside `<AppIcon>` so it is visually indistinguishable from Priority 1:
   - **Bounding Box & Optical Scale:** Normalize to a `24×24` `viewBox` with `~2px` internal live-area padding. If a fallback glyph fills edge-to-edge (appearing optically larger), scale inner glyph by `0.85–0.92` around center.
   - **Exact Size Step:** Lock strictly to `14 | 16 | 20 | 24 | 32 | 40` px/pt. Never emit arbitrary sizes (`15px`, `17px`, `23px`).
   - **Stroke Weight & Geometry:** Match Priority 1's stroke width (typically `1.5px` at `16–24px`, or `2px` for bold themes), `stroke-linecap` (`round` vs. `square`), and `stroke-linejoin` (`round` vs. `miter`). Only pass `strokeWidth` to stroke-based SVGs (filled/path-based glyphs inherit fill, not stroke).
   - **Tone Parity:**
     - **Outline mode:** Uniform stroke weight, `fill="none"`, `stroke="currentColor"` (Web) / resolved `color` token (RN).
     - **Filled mode:** Solid fill silhouette.
     - **Duotone mode:** If a fallback library only ships Outline or Filled, synthesize a matching secondary layer at `opacity: 0.2` (`fillOpacity={0.2}`) matching Priority 1's duotone opacity so it never looks flat beside duotone siblings.
4. **Missing-Icon Escalation Rule (`MUST` — Zero Silent Substitutions):**
   - If **none** of the 5 libraries (`icons.d2studio.dev`, `icons.pixilui.com`, `reicon.dev`, `madeofjelly.com`, `boxicons.com`) contains a semantically accurate icon for the concept:
     - **STOP** and report it explicitly to the user:
       > *"No suitable icon for `<concept>` was found across Priority 1–5 (`icons.d2studio.dev`, `icons.pixilui.com`, `reicon.dev`, `madeofjelly.com`, `boxicons.com`). Options: (a) craft a custom `24×24` SVG matched to Priority 1's `1.5px` stroke/caps/tone, (b) re-label using an available adjacent concept (`<suggestion>`), or (c) approve an external fallback."*
     - **`AVOID` / `MUST NOT`:** Never silently drop in a vague, unrelated icon (e.g., a generic Star or Sparkle for "Database Migration") or an emoji (`🚀`, `✨`, `🔥`).

---

## 3. Icon Engineering & Accessibility Rules

1. **`MUST` Color Tokens:**
   - **Web:** Inherit color via `currentColor` so icons respond automatically to themes, hover, disabled, and Windows `forced-colors`.
   - **React Native:** `react-native-svg` does **not** inherit `currentColor` from parent `<Text>`. Always pass an explicit resolved semantic token (`color={theme.text.primary}`).
2. **`MUST` Accessibility Attributes:**
   - **Decorative icon next to visible text:** Web `aria-hidden="true"`; React Native `accessibilityElementsHidden` (iOS) + `importantForAccessibility="no-hide-descendants"` (Android).
   - **Standalone icon button:** Parent `<button>` / `<Pressable>` **`MUST`** have `aria-label` (Web) or `accessibilityLabel` + `accessibilityRole="button"` (RN), plus a visible Tooltip on desktop hover/focus.
3. **`MUST` Touch & Pointer Targets:** WCAG 2.2 floor is `≥24×24px` (desktop pointer); **`SHOULD`** size standalone desktop icon buttons to `≥32×32px`; **`MUST`** guarantee `≥44×44pt` (iOS) and `≥48×48dp` (Android) via `::after { inset: -6px }` (mobile web) or RN `hitSlop`.
4. **`SHOULD` State-Based Tone Consistency:** Never randomly mix Outline, Filled, and Duotone at the same hierarchy level. Allowed deliberate pairings:
   - **Navigation / Tabs:** Outline for inactive, Filled for active.
   - **Feature Cards / Empty States:** Duotone (when chosen) for focal icons, Outline for compact inline controls.
   - **AI / Live Status Indicators:** PixilUI animated stateful icons (Priority 2) or Dotmatrix indicators for *waiting / working / done / failed*, always honoring reduced motion.
5. **`AVOID` Emojis as UI Chrome:** Never use `🚀`, `⚡`, `🔥`, or `✅` as feature icons, bullets, or button prefixes.

---

## 4. Unified `<AppIcon>` Wrapper Patterns (Web & React Native)

### Web (`components/ui/AppIcon.tsx`)
```tsx
import type { ComponentType, SVGProps } from "react";

export type IconTone = "duotone" | "outline" | "filled" | "light";
export type IconSize = 14 | 16 | 20 | 24 | 32 | 40;

interface AppIconProps {
  icon: ComponentType<SVGProps<SVGSVGElement> & { strokeWidth?: number }>;
  size?: IconSize;
  tone?: IconTone;
  strokeWidth?: number;     // Passed only for stroke-based icons (outline/light/duotone)
  opticalScale?: number;    // 0.85–1.0 adjustment for edge-to-edge fallback glyphs
  label?: string;           // Omit when decorative beside visible text
  className?: string;
}

export function AppIcon({
  icon: IconComp,
  size = 20,
  tone = "outline",
  strokeWidth,
  opticalScale = 1,
  label,
  className = "",
}: AppIconProps) {
  const resolvedStroke =
    tone === "filled" ? undefined : (strokeWidth ?? (tone === "light" ? 1.25 : 1.5));

  return (
    <IconComp
      width={size}
      height={size}
      color="currentColor"
      data-icon-tone={tone}
      {...(resolvedStroke !== undefined ? { strokeWidth: resolvedStroke } : {})}
      style={opticalScale !== 1 ? { transform: `scale(${opticalScale})` } : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      className={`shrink-0 inline-block ${className}`}
    />
  );
}
```

### React Native (`components/ui/AppIcon.native.tsx`)
```tsx
import type { ComponentType } from "react";
import { View } from "react-native";
import type { SvgProps } from "react-native-svg";

export type IconTone = "duotone" | "outline" | "filled" | "light";
export type IconSize = 14 | 16 | 20 | 24 | 32 | 40;

interface NativeAppIconProps {
  icon: ComponentType<SvgProps>;
  color: string;            // MUST pass resolved semantic token (RN SVG has no currentColor)
  size?: IconSize;
  tone?: IconTone;
  strokeWidth?: number;
  opticalScale?: number;
  label?: string;           // Omit when decorative inside a labeled Pressable/row
}

export function AppIcon({
  icon: IconComp,
  color,
  size = 20,
  tone = "outline",
  strokeWidth,
  opticalScale = 1,
  label,
}: NativeAppIconProps) {
  const resolvedStroke =
    tone === "filled" ? undefined : (strokeWidth ?? (tone === "light" ? 1.25 : 1.5));

  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
      style={opticalScale !== 1 ? { transform: [{ scale: opticalScale }] } : undefined}
    >
      <IconComp
        width={size}
        height={size}
        color={color}
        {...(resolvedStroke !== undefined ? { strokeWidth: resolvedStroke } : {})}
      />
    </View>
  );
}
```

---

## 5. Avatar & Sticker Libraries (Priority 1 → 2)

Use these dedicated libraries instead of bland colored-circle initials or generic stock clip art:

| Priority | Library | URL | Role & Best Use Case | Web & React Native Integration Notes |
|---|---|---|---|---|
| **1 (Avatars)** | **Winkfold** | `https://winkfold.dev/` | `npm install @winkfold/avatars` — **195 avatars across 10 packs** (`doodles`, `blocks`, `profiles`, `bloom`, `stamps`, `pixels`, `blots`, `bauhaus`, `planets`, `petals`) + URL API `https://winkfold.dev/api/avatar?name={name}&variant={variant}&size={size}&format={format}` | **Web:** React, RSC, Web Components, or URL API. **React Native:** `react-native-svg` (`SvgUri`) or `expo-image` + offline initials fallback. Always add a `1px` inner ring. |
| **2 (Stickers & Illustrations)** | **Trazo** | `https://trazo.akoder.xyz/` | `npm i trazo-stickers` — **162 hand-drawn SVG stickers across 14 categories** (`arrows`, `cats`, `characters`, `food`, `games`, `hearts`, `music`, `nature`, `ocean`, `retro-tech`, `school`, `sports`, `symbols`, `winter`) | **Web:** `trazo-stickers` or copy-paste SVG. **React Native:** Bundle static SVG assets via `react-native-svg`. Use selectively for consumer/creative empty states — **omit** in austere B2B/financial screens. |
