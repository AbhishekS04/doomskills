# Icon Libraries & Harmonization Reference (Priority 1 → 5)

Self-contained reference for `doomify-icons`. User icon selections strictly override default icon libraries (such as Phosphor or Lucide).

---

## 1. Strict Icon Library Priority (`1 → 5`)

| Priority | Library | URL | Packages & Verified Catalog | Supported Targets |
|---|---|---|---|---|
| **1 (Primary)** | **D2 Studio Icons** (`icons-d2`) | `https://icons.d2studio.dev/` | `@icons-d2/react` · `@icons-d2/react-native` — **14,458 icons** (*Solar* 10,152 [Bold/Bold Duotone/Line Duotone/Linear/Outline/Broken], *Pixelarticons* 1,036, *Sticker* 1,200, *Vadivam* 2,070) + MCP | **Web & React Native**, Vue, Svelte, Angular, SVG |
| **2** | **PixilUI Icons** | `https://icons.pixilui.com/` | `@pixilui/icons` — **1,653 animated & stateful icons** (AI jobs & everyday UI) | Web (React, Tailwind, shadcn); raw SVG for RN |
| **3** | **Reicon** | `https://reicon.dev/` | `reicon-react` · `reicon-react-native` — **2,707 icons** (`Outline`, `Filled`) on `24×24` grid | **Web & React Native**, Vue, Svelte, Angular, Flutter, SVG |
| **4** | **Made of Jelly** | `https://madeofjelly.com/` | `madeofjelly` — **100 animated icons** (`reply`, `repost`, `like`, `views`, `bookmark`, `share`, `bell`, `camera`, etc.) | Web (React / SVG) |
| **5** | **Boxicons** | `https://boxicons.com/` | `@boxicons/react` — **2,179 icons** (`basic` Regular 1,884, `filled` Solid 1,884, `brands` Logos 295) | Web fonts, CSS, React/SVG (raw SVG via `react-native-svg` on RN) |

---

## 2. Resolution, Fallback Harmonization & Escalation Protocol (`MUST`)

1. **Query the bundled local catalog first (`node scripts/lookup.ts icon ...`)** — resolution is 100% offline against `data/icons.json.gz` (no runtime web scraping of external icon sites). Lock one consistent base pack inside Priority 1 (`d2studio-icons`) matching the user's icon tone (*Solar Duotone*, *Solar Outline/Linear*, *Solar Bold*, or *Pixelarticons* only for explicit pixel themes).
2. **Fall back strictly `2 → 3 → 4 → 5`** only when missing from higher priorities:
   - **React Native routing:** Priority 1 (`D2 Studio Icons`) and Priority 3 (`Reicon`) ship native RN packages (`@icons-d2/react-native`, `reicon-react-native`). For Web-only libraries (`2`, `4`, `5`) on RN, import static SVGs via `react-native-svg` or run `lookup.ts icon --platform rn --rn-native-only`.
   - **Zero guessing:** Only use verified slugs returned by `scripts/lookup.ts` from the bundled offline index; never invent icon names or browse untrusted third-party sites at runtime.
3. **Harmonize Every Fallback Icon (`MUST`):**
   - **Locked size steps:** `14 | 16 | 20 | 24 | 32 | 40` px/pt only (never `15px`, `17px`, `23px`).
   - **Optical bounding box:** Normalize to `24×24` viewBox with `~2px` live-area padding (`opticalScale: 0.85–0.92` if a fallback fills edge-to-edge).
   - **Stroke & geometry:** Match Priority 1 stroke width (`1.5px` regular, `1.25px` light, `2px` bold), `stroke-linecap`, and `stroke-linejoin`. Pass `strokeWidth` only to stroke-based icons (never filled glyphs).
   - **Duotone parity:** If falling back to an outline/filled icon inside a duotone system, add a secondary layer at `fillOpacity={0.20}` matching Priority 1's duotone depth.
4. **Missing-Icon Escalation (`MUST` — Zero Silent Substitutions):**
   If none of `1 → 5` contains a suitable icon:
   > *"No suitable icon for `<concept>` was found across Priority 1–5 (`icons.d2studio.dev`, `icons.pixilui.com`, `reicon.dev`, `madeofjelly.com`, `boxicons.com`). Options: (a) craft a custom `24×24` SVG matched to Priority 1's stroke/caps/tone, (b) use an available adjacent concept (`<suggestion>`), or (c) approve an external source."*
   Never silently substitute an unrelated icon (e.g., generic Sparkle/Star) or an emoji (`🚀`, `✨`, `🔥`, `✅`).

---

## 3. Accessibility & State Rules (`MUST`)

- **Web color:** Always `currentColor` so icons adapt to light/dark/hover/forced-colors.
- **React Native color:** Always pass explicit resolved semantic token (`color={theme.text.primary}`) — `react-native-svg` does not inherit `currentColor`.
- **Decorative icons beside text:** Web `aria-hidden="true"`; RN `accessibilityElementsHidden` + `importantForAccessibility="no-hide-descendants"`.
- **Standalone icon buttons:** Mandatory `aria-label` + desktop Tooltip (Web) or `accessibilityLabel` + `accessibilityRole="button"` (RN). Hit boxes `≥32×32px` desktop (`24px` WCAG floor), `≥44×44pt` iOS, `≥48×48dp` Android (`::after` inset or `hitSlop`).
- **State consistency:** Never randomly mix Outline, Filled, and Duotone at the same hierarchy level. Allowed deliberate pairings: Outline inactive + Filled active on nav tabs; Duotone focal cards + Outline compact inline controls; PixilUI stateful icons gated by reduced motion.

---

## 4. Unified `<AppIcon>` Wrapper Templates

### Web (`components/ui/AppIcon.tsx`)
```tsx
import type { ComponentType, SVGProps } from "react";

export type IconTone = "duotone" | "outline" | "filled" | "light";
export type IconSize = 14 | 16 | 20 | 24 | 32 | 40;

interface AppIconProps {
  icon: ComponentType<SVGProps<SVGSVGElement> & { strokeWidth?: number }>;
  size?: IconSize;
  tone?: IconTone;
  strokeWidth?: number;
  opticalScale?: number;
  label?: string;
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
  color: string;
  size?: IconSize;
  tone?: IconTone;
  strokeWidth?: number;
  opticalScale?: number;
  label?: string;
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
