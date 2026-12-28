# Blood Browser — Agent "Eye + Hands" Reference

`/doomify` uses **`blood-browser`** (`https://github.com/context-dot-dev/blood-browser`, ~10–25 MB RAM per worker, zero Chromium dependency, no physical GUI window) via [`scripts/blood-eye.ts`](../scripts/blood-eye.ts) so the agent can **see** rendered pages, **interact** with live UI flows, and **crawl** public inspiration/component sites cleanly.

> **Pre-Alpha Guardrail (`MUST`):** Blood Browser is pre-alpha with an unaudited TLS stack. Use it strictly for **`localhost` visual QA** and **public inspiration / component docs** — never pass private auth cookies, credentials, or sensitive production sessions. Fall back to Chromium/Chrome only if a bleeding-edge WebGL/CSS feature hits a pre-alpha rendering quirk.

---

## 1. How It Works (No Physical App Window)
- Blood Browser runs completely headlessly in the background (~9.5–25 MB RAM vs. ~1 GB for headless Chromium/Playwright).
- It executes JavaScript, renders React/Tailwind v4/OKLCH/webfonts/SVGs into PNG screenshots, builds a full **Accessibility Tree (`page.tree()`)**, and drives real DOM interactions (`click`, `fill`, `press`, `hover`, `scroll`).
- When crawling public inspiration or component pages (`study`), `scripts/blood-eye.ts` automatically **dismisses and strips intrusive overlays** (cookie consent banners, *"Notify me"*, *"Join waitlist"*, newsletter modals, promo bars, and floating chat popups) before capturing screenshots and Markdown.

---

## 2. Core Commands (`node scripts/blood-eye.ts`)

### A. Single-Pass Multi-Viewport Visual & DOM Audit (`Phase 4` & `Phase 6`)
Uses `blood-browser render --outputs screenshot,data` in parallel across Desktop/Tablet/Mobile and Light/Dark modes:
```bash
node scripts/blood-eye.ts audit http://127.0.0.1:5174/ \
  --viewports 1440x900,768x1024,375x812 \
  --modes light,dark \
  --out-dir /tmp/doomify-qa
```
Checks: horizontal overflow (+ exact offending selectors), loaded webfonts, `<h1>` & heading hierarchy, broken images, zero-sized SVGs, WCAG `24×24px` target floor (ignoring `sr-only`), mobile `<16px` inputs, computed body/H1 contrast, and saves PNG screenshots to visually inspect with `read_file`.

### B. Interactive "Hands + Eye" Flow Verification (`blood-browser run`)
Tests real user interactions (theme toggle, `⌘K` command menu, modals, forms, error/empty states) and captures the post-interaction screenshot + Accessibility Tree:
```bash
# Default smoke flow (clicks theme toggle, verifies live theme switch + a11y tree)
node scripts/blood-eye.ts flow http://127.0.0.1:5174/ --out-dir /tmp/doomify-qa

# Custom multi-step interactive flow
node scripts/blood-eye.ts flow http://127.0.0.1:5174/ \
  --steps '[{"click":"button[aria-label*=\"Command\"]"},{"wait":250},{"screenshot":"cmdk-open.png"},{"tree":true}]' \
  --out-dir /tmp/doomify-qa
```

### C. Noise-Free Inspiration & Component Crawling (`Phase 2`)
Automatically dismisses cookie/waitlist/notify-me/newsletter overlays before capturing a clean screenshot, computed font/color metadata, and main-content Markdown:
```bash
node scripts/blood-eye.ts study https://minimal.gallery/ --out /tmp/inspo.png
```

### D. Isolated Component / Mid-Animation Crop & Pixel Regression Diff
```bash
# Freeze an animation at 220ms and crop a specific section
node scripts/blood-eye.ts crop http://127.0.0.1:5174/ \
  --selector "#projects" --animations freeze --advance-ms 220 \
  --out /tmp/projects-frame.png

# Pixel-diff before vs after an edit (zero external deps)
node scripts/blood-eye.ts diff /tmp/before.png /tmp/after.png --tolerance 8

# Dump compact Accessibility Tree (ARIA landmarks, labels, interactive roles)
node scripts/blood-eye.ts tree http://127.0.0.1:5174/
```

---

## 3. Optional Native MCP Integration (`blood-browser mcp`)
To give your AI agent persistent live interactive browser tools natively (without calling CLI wrappers), run `node scripts/blood-eye.ts mcp-config` and add the entry to your MCP config:
```json
{
  "mcpServers": {
    "blood-browser": {
      "command": "blood-browser",
      "args": ["mcp", "--allow-private-networks", "--window-size", "1440x900"]
    }
  }
}
```
