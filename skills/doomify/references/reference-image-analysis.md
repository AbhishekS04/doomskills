# Reference Image Analysis Protocol (Measured vs. Estimated)

When a user supplies a screenshot, inspiration image, or Figma PNG export, **`MUST NOT`** eyeball hex codes, padding, font sizes, or gutters by vision alone. Vision guesses routinely drift by `±8–16px`, confuse `#F8FAFC` with `#FFFFFF`, and misread 2x/3x Retina captures.

---

## 1. The 9-Step Deterministic Extraction Pipeline

Run the bundled analyzer script first whenever Python + Pillow/NumPy are available:

```bash
python3 scripts/analyze_reference_image.py <path/to/image.png> --json /tmp/ref_analysis.json
```
*(Pass `--dpr 2.0` or `--dpr 3.0` explicitly when analyzing cropped UI screenshots.)*

1. **Raw Raster Dimensions:** Read exact `(W_px, H_px)` directly from the decoded image, never from a downscaled preview.
2. **Calibrate DPR & Logical Viewport:**
   - `2560 / 2880 / 3024 / 3840px` width → `DPR = 2.0` (`[MEASURED]` high confidence)
   - `1125 / 1170 / 1179 / 1284 / 1290 / 1320px` width → `DPR = 3.0` (`[MEASURED]` iPhone Retina)
   - `1440 / 1280 / 390 / 375px` width → `DPR = 1.0` (`[MEASURED]`)
   - **Cropped screenshots:** Anchor scale to a known UI landmark (standard `56–64px` navbar, `36–48px` button, or `10–12px` body cap-height) and pass `--dpr`. Mark DPR confidence clearly.
3. **Anti-Aliased Edge Erosion & Palette Quantization:**
   - Mask out high-gradient pixels and erode flat regions by `1px` before sampling so subpixel anti-aliasing halos don't corrupt Hex/OKLCH values.
   - Map dominant clusters to semantic roles:
     - Largest low-chroma neutral (`C < 0.045`) → `--semantic-bg-canvas`
     - Secondary neutral near canvas lightness → `--semantic-bg-surface`
     - Highest-contrast neutral ink → `--semantic-text-primary`
     - Dominant chromatic cluster (`C ≥ 0.045`) → `--semantic-action-primary`
4. **Structural Band Detection:** Separate non-canvas pixels (`max(|RGB - BG|) > 4`) and project row densities to find vertical section bands and vertical gaps.
5. **Horizontal Block, Margin & Gutter Measurement:** Within each band, project column densities to measure exact `left_margin`, `right_margin`, block widths, and inter-card gutters.
6. **Cap-Height Font Size Estimation:**
   - Measure single-line text band pixel height ($h_{\text{cap, css}}$) and estimate:
     $$\text{font\_size}_{\text{css}} \approx \frac{h_{\text{cap, css}}}{0.72} \quad (\text{sans-serif}) \qquad \text{or} \qquad \frac{h_{\text{cap, css}}}{0.68} \quad (\text{serif})$$
   - Snap to standard type scale steps (`12, 14, 16, 18, 20, 24, 30, 36, 44, 48, 56, 64px`).
7. **4px / 8px Grid Audit & Token Distillation (`MUST`):**
   - Never copy raw `23px` or `93px` raster noise into CSS. Snap deviations `≤ 2px` to clean `4px` grid tokens (`23px → 24px / --space-6`, `93px → 96px / --space-24`). Flag deviations `> 2px` explicitly.
8. **WCAG 2.2 Contrast Verification & Safe Adjustment:**
   - Check extracted foreground/background pairs via `verify_design_math.py contrast`.
   - If the reference image itself fails WCAG 2.2 AA (common in concept shots), **preserve the hue and visual mood** while shifting OKLCH lightness $L$ just enough to pass `≥ 4.5:1` (text) or `≥ 3.0:1` (UI controls), and note the upgrade transparently.
9. **Closed-Loop Verification:** After rendering in code, compare layout alignment, whitespace density, and visual fidelity against the reference at the matching logical viewport width.

---

## 2. Mandatory `[MEASURED]` vs. `[ESTIMATED]` Transparency Table (`MUST`)

Whenever reporting extracted specs from a reference image, **explicitly label every property** so the user knows what came from exact pixels versus informed engineering inference:

| Property | Tag | When It Is Measured vs. Estimated |
|---|---|---|
| Image pixel dimensions, flat-region Hex/OKLCH colors, WCAG contrast ratios | **`[MEASURED]`** | Directly read from eroded flat pixels & computed deterministically. |
| Logical margins, gutters, band heights, alignment symmetry (full-width viewport capture) | **`[MEASURED]`** | Directly derived from pixel bounding boxes divided by verified DPR. |
| DPR on cropped screenshots without known viewport width | **`[ESTIMATED]`** | Inferred from landmark control height (e.g., button/navbar); state assumed DPR. |
| Font family name, exact font weight (`500` vs `600`), letter-spacing | **`[ESTIMATED]`** | Raster pixels cannot identify font files with 100% certainty; name closest match + alternatives. |
| Font size from cap-height | **`[ESTIMATED]`** *(cap-height derived)* | Calculated from measured cap-height divided by `0.72`/`0.68` and snapped to type scale. |
| Border radius, box-shadow blur/spread, backdrop blur radius | **`[ESTIMATED]`** | Approximated from corner pixel falloff and shadow halo extent. |
| Hover/focus/active states, dark/light alternate mode, motion curves, responsive breakpoints | **`[ESTIMATED]`** | Invisible in a static screenshot; derived from the skill's design-system defaults. |

*(If the script cannot be run — e.g., environment lacks image access or Python — explicitly mark ALL visual readings as `[ESTIMATED — script unavailable]` and state why.)*

---

## 3. Handling Reference Edge Cases

| Edge Case | Mitigation |
|---|---|
| **Dark-Mode Radial Glows / Gradients** | Sample the 4 image corners (`32×32`) to lock base canvas color, and raise surface separation threshold (`--threshold 10`) so soft glows don't merge into card boxes. |
| **Heavily Compressed JPEGs** | Quantization + `1px` erosion suppress 8×8 DCT ringing; round noisy neutral channels to clean OKLCH ramps. |
| **Stylistic Inspiration (Not Exact Clone)** | Extract **proportional ratios** rather than literal pixels: whitespace %, `H1 / body` ratio, corner radius family, neutral warmth (OKLCH hue/chroma), and card-to-canvas `ΔL`. |
| **Live Figma Link Provided Alongside Screenshot** | Prefer reading exact Variable tokens and Auto Layout directly from Figma (or Figma MCP) rather than raster estimation. |
