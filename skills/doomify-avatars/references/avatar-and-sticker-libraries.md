# Avatar & Sticker Libraries Reference (Winkfold & Trazo)

Self-contained reference for `doomify-avatars`.

---

## 1. Library Priority & Integration Matrix

| Priority | Library | URL | Role & Best Use Case | Web & React Native Integration |
|---|---|---|---|---|
| **1 (Avatars)** | **Winkfold** | `https://winkfold.dev/` | `npm install @winkfold/avatars` — **195 avatars across 10 packs** (`doodles`, `blocks`, `profiles`, `bloom`, `stamps`, `pixels`, `blots`, `bauhaus`, `planets`, `petals`) + URL API `https://winkfold.dev/api/avatar?name={name}&variant={variant}&size={size}&format={format}` | **Web:** React, RSC, Web Components, or URL API. **React Native:** `react-native-svg` (`SvgUri` / bundled SVG) or `expo-image`, backed by an offline high-contrast initials fallback. |
| **2 (Stickers)** | **Trazo** | `https://trazo.akoder.xyz/` | `npm i trazo-stickers` — **162 hand-drawn SVG stickers across 14 categories** (`arrows`, `cats`, `characters`, `food`, `games`, `hearts`, `music`, `nature`, `ocean`, `retro-tech`, `school`, `sports`, `symbols`, `winter`) | **Web:** `trazo-stickers` or copy-paste SVG. **React Native:** Bundle static SVGs via `react-native-svg`. Use selectively for consumer/creative empty states, onboarding, and interactive moments. |

---

## 2. Avatar Sizing, Shape & Optical Ring Standards (`MUST`)

| Size | Shape Convention | Common Slot | Inner Ring & Contrast |
|---|---|---|---|
| `24px` | `rounded-full` (person) / `rounded-md` (org) | Inline mentions, table rows, compact chips | `1px` inset ring (`rgba(0,0,0,0.10)` light / `rgba(255,255,255,0.15)` dark) |
| `32px` | `rounded-full` / `rounded-md` | Navbar profile trigger, comments, activity rows | Expand hit target to `≥44pt` iOS / `≥48dp` Android if clickable |
| `40px` | `rounded-full` / `rounded-md` | Header greeting, card author header, chat rows | Default primary profile avatar size |
| `48px` | `rounded-full` / `rounded-lg` | Account switcher, team member cards | Ideal for prominent list headers |
| `64px` | `rounded-full` / `rounded-xl` | Profile settings, empty-state welcome | Explicit aspect ratio `1/1`, zero CLS |

### Three-Tier Resilient Fallback Chain
1. **Uploaded Photo:** Render with `object-cover` (`resizeMode="cover"` on RN) and locked `width`/`height` so images never distort or shift layout.
2. **Deterministic Winkfold Avatar:** When no photo exists (or photo `onError` fires), render a deterministic **Winkfold** avatar seeded by a stable identifier (`user.id` or `user.email`) so the same user always gets the same visual identity across sessions.
3. **Offline / Accessible Initials Fallback:** Keep a crisp 1–2 letter uppercase initials fallback (`font-weight: 600`, `≥ 4.5:1` contrast against tinted surface) if network SVG loading fails offline.

---

## 3. Avatar Stack & Status Indicator Craft

- **Overlapping Stacks:** Offset siblings by `-8px` (for `32–40px` avatars) with a `2px` outer cutout ring matching the parent card surface (`--semantic-bg-surface`), capped at `3–5` visible avatars plus a `tabular-nums` `+N` counter chip.
- **Presence Dots:** Never communicate status by a tiny floating dot alone without accessible text (`aria-label="Online"` or screen-reader span), and ring the dot with a `2px` surface cutout so it stays crisp over busy avatar artwork.

---

## 4. Trazo Sticker Restraint & Empty-State Rules (`SHOULD`)

- **Match Product Voice:**
  - *Consumer, Creative, Writing, Onboarding, Portfolios:* **Trazo** stickers add warmth and personality to empty states, welcome banners, and interactive canvases.
  - *Austere B2B, Financial Ledgers, Dense Data Terminals:* Omit playful crayon stickers unless explicitly requested; prefer a crisp `32–40px` Priority 1 icon inside a subtle ringed container.
- **Empty State Anatomy:** Always pair a Trazo sticker (max `96–140px`, explicit dimensions, `aria-hidden="true"` when decorative) with:
  1. One concrete, plain-language explanation of why the view is empty.
  2. One clear primary action button (or 1-click *"Reset filters"* for empty-filtered states).
- **Dark Mode Safety:** Verify sticker outlines/textures remain visible and balanced on dark surfaces (never dark charcoal ink on `#0B0F19` obsidian); adjust tint/fill via semantic CSS tokens or swap light/dark sticker variants.
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` (Web) and `AccessibilityInfo.isReduceMotionEnabled()` (RN) for animated Winkfold avatars or draggable/peelable Trazo stickers.
