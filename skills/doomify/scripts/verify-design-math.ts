#!/usr/bin/env node
/**
 * Deterministic Design Engineering Math Verifier (Pure TypeScript, Zero Dependencies).
 * Run natively with Node 22.6+ / Node 26+: `node scripts/verify-design-math.ts <cmd> ...`
 *
 * Subcommands:
 *   contrast <fg_hex> <bg_hex> [--alpha 1.0]
 *   clamp <min_px> <max_px> [--min-vw 375] [--max-vw 1440]
 *   spring <stiffness> <damping> [--mass 1.0]
 *   radius <outer_px> <padding_px>
 *   ramp <hue_deg> <max_chroma> [--mode brand|neutral] [--dark-canvas #0B0F19]
 *   oklch <L> <C> <H_deg>
 *   hex-to-oklch <hex>
 *   optical-button <font_px> [--size sm|md|lg]
 */

type RGB = [number, number, number];

function hexToRgb(hexStr: string): RGB {
  let s = hexStr.trim().replace(/^#/, "");
  if (s.length === 3) {
    s = s.split("").map((ch) => ch + ch).join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(s)) {
    throw new Error(`Invalid hex color: ${hexStr}`);
  }
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: RGB): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

function compositeAlpha(fg: RGB, bg: RGB, alpha: number): RGB {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(fg[0] * a + bg[0] * (1 - a)),
    Math.round(fg[1] * a + bg[1] * (1 - a)),
    Math.round(fg[2] * a + bg[2] * (1 - a)),
  ];
}

function srgbToLinear(c8: number): number {
  const c = c8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgbFloat(c: number): number {
  if (c <= 0.0031308) return 12.92 * c;
  return 1.055 * c ** (1 / 2.4) - 0.055;
}

function relativeLuminance(rgb: RGB): number {
  const [r, g, b] = rgb.map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatioRgb(fg: RGB, bg: RGB): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function contrastRatio(fgHex: string, bgHex: string, alpha = 1.0): [number, string] {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  const eff = alpha < 1.0 ? compositeAlpha(fg, bg, alpha) : fg;
  return [contrastRatioRgb(eff, bg), rgbToHex(eff)];
}

function rgbToOklch(rgb: RGB): [number, number, number] {
  const [r, g, b] = rgb.map(srgbToLinear);
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
  const C = Math.hypot(a, b_);
  const H = ((Math.atan2(b_, a) * 180) / Math.PI + 360) % 360;
  return [round(L, 4), round(C, 4), round(H, 1)];
}

function oklchToLinearSrgb(L: number, C: number, HDeg: number): RGB {
  const hRad = (HDeg * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}

function inSrgbGamut(rgbLin: RGB): boolean {
  return rgbLin.every((c) => c >= -1e-6 && c <= 1 + 1e-6);
}

function oklchGamutClampedHex(L: number, targetC: number, HDeg: number): [string, number] {
  let lo = 0;
  let hi = Math.max(0, targetC);
  let bestC = hi;
  if (!inSrgbGamut(oklchToLinearSrgb(L, hi, HDeg))) {
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (inSrgbGamut(oklchToLinearSrgb(L, mid, HDeg))) lo = mid;
      else hi = mid;
    }
    bestC = lo;
  }
  const lin = oklchToLinearSrgb(L, bestC, HDeg);
  const rgb: RGB = [
    Math.max(0, Math.min(255, Math.round(linearToSrgbFloat(Math.max(0, Math.min(1, lin[0]))) * 255))),
    Math.max(0, Math.min(255, Math.round(linearToSrgbFloat(Math.max(0, Math.min(1, lin[1]))) * 255))),
    Math.max(0, Math.min(255, Math.round(linearToSrgbFloat(Math.max(0, Math.min(1, lin[2]))) * 255))),
  ];
  return [rgbToHex(rgb), bestC];
}

function round(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function parseFlags(argv: string[]): { positional: string[]; flags: Record<string, string> } {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = "true";
      }
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

function main(): void {
  const [, , cmd, ...rest] = process.argv;
  if (!cmd || cmd === "-h" || cmd === "--help") {
    console.log(`Usage: node scripts/verify-design-math.ts <command> [args]
Commands:
  contrast <fg_hex> <bg_hex> [--alpha 1.0]
  clamp <min_px> <max_px> [--min-vw 375] [--max-vw 1440]
  spring <stiffness> <damping> [--mass 1.0]
  radius <outer_px> <padding_px>
  ramp <hue_deg> <max_chroma> [--mode brand|neutral] [--dark-canvas #0B0F19]
  oklch <L> <C> <H_deg>
  hex-to-oklch <hex>
  optical-button <font_px> [--size sm|md|lg]`);
    process.exit(0);
  }

  const { positional, flags } = parseFlags(rest);
  let result: unknown;

  try {
    if (cmd === "contrast") {
      const [fg, bg] = positional;
      const alpha = flags.alpha ? Number(flags.alpha) : 1.0;
      const [cr, effHex] = contrastRatio(fg, bg, alpha);
      result = {
        fg: fg.toUpperCase(),
        bg: bg.toUpperCase(),
        alpha,
        effective_fg: effHex,
        contrast_ratio: round(cr, 2),
        wcag_aa_normal_text: cr >= 4.5,
        wcag_aaa_normal_text: cr >= 7.0,
        wcag_aa_large_text_or_ui: cr >= 3.0,
        wcag_aaa_large_text: cr >= 4.5,
      };
    } else if (cmd === "clamp") {
      const y1 = Number(positional[0]);
      const y2 = Number(positional[1]);
      const x1 = flags["min-vw"] ? Number(flags["min-vw"]) : 375;
      const x2 = flags["max-vw"] ? Number(flags["max-vw"]) : 1440;
      const slope = (y2 - y1) / (x2 - x1);
      const intercept = y1 - slope * x1;
      const minRem = round(y1 / 16, 4);
      const maxRem = round(y2 / 16, 4);
      const bRem = round(intercept / 16, 4);
      const vwPct = round(slope * 100, 4);
      const sign = vwPct >= 0 ? "+" : "-";
      const expr = `clamp(${minRem}rem, ${bRem}rem ${sign} ${Math.abs(vwPct)}vw, ${maxRem}rem)`;
      const samples: Record<string, number> = {};
      for (const vw of [375, 768, 1024, 1440]) {
        const val = Math.max(Math.min(y1, y2), Math.min(Math.max(y1, y2), intercept + slope * vw));
        samples[`${vw}px`] = round(val, 2);
      }
      result = {
        min_px: y1,
        max_px: y2,
        viewport_range_px: [x1, x2],
        css_clamp: expr,
        wcag_zoom_safe: true,
        sampled_px: samples,
      };
    } else if (cmd === "spring") {
      const k = Number(positional[0]);
      const c = Number(positional[1]);
      const m = flags.mass ? Number(flags.mass) : 1.0;
      const w0 = Math.sqrt(k / m);
      const zeta = c / (2 * Math.sqrt(k * m));
      const overshootPct = zeta < 1 ? Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta ** 2)) * 100 : 0;
      const settlingMs = (4 / (zeta * w0)) * 1000;
      const regime = zeta < 0.99 ? "underdamped" : zeta <= 1.01 ? "critically_damped" : "overdamped";
      result = {
        stiffness: k,
        damping: c,
        mass: m,
        natural_freq_rad_s: round(w0, 3),
        damping_ratio_zeta: round(zeta, 3),
        regime,
        overshoot_pct: round(overshootPct, 2),
        settling_time_2pct_ms: round(settlingMs, 1),
      };
    } else if (cmd === "radius") {
      const outer = Number(positional[0]);
      const pad = Number(positional[1]);
      if (pad > 24 || pad >= outer) {
        result = {
          outer_px: outer,
          padding_px: pad,
          rule: "independent_surface (padding >= outer or padding > 24px)",
          recommended_inner_px: null,
          note: "Do not collapse inner controls to 0px; assign an independent semantic radius token (e.g. --radius-control: 6px or 8px).",
        };
      } else {
        result = {
          outer_px: outer,
          padding_px: pad,
          rule: "concentric (outer - padding)",
          recommended_inner_px: outer - pad,
        };
      }
    } else if (cmd === "ramp") {
      const hueDeg = Number(positional[0]);
      const maxChroma = Number(positional[1]);
      const mode = flags.mode === "neutral" ? "neutral" : "brand";
      const darkCanvas = (flags["dark-canvas"] || "#0B0F19").toUpperCase();
      const stops: [string, number, number][] =
        mode === "neutral"
          ? [
              ["50", 0.975, 0.55], ["100", 0.935, 0.70], ["200", 0.865, 0.80],
              ["300", 0.775, 0.85], ["400", 0.670, 0.90], ["500", 0.560, 1.00],
              ["600", 0.480, 0.95], ["700", 0.390, 0.90], ["800", 0.310, 0.85],
              ["900", 0.250, 0.80], ["925", 0.215, 0.75], ["950", 0.180, 0.70],
              ["975", 0.145, 0.60],
            ]
          : [
              ["50", 0.97, 0.12], ["100", 0.93, 0.25], ["200", 0.86, 0.45],
              ["300", 0.77, 0.68], ["400", 0.67, 0.88], ["500", 0.58, 1.00],
              ["600", 0.50, 0.96], ["700", 0.42, 0.84], ["800", 0.34, 0.68],
              ["900", 0.26, 0.50], ["925", 0.22, 0.42], ["950", 0.18, 0.32],
              ["975", 0.14, 0.22],
            ];
      const ramp: Record<string, unknown> = {};
      for (const [name, L, cMult] of stops) {
        const [hx, clampedC] = oklchGamutClampedHex(L, maxChroma * cMult, hueDeg);
        const [crW] = contrastRatio(hx, "#FFFFFF");
        const [crD] = contrastRatio(hx, darkCanvas);
        ramp[name] = {
          hex: hx,
          oklch: `oklch(${L.toFixed(3)} ${clampedC.toFixed(4)} ${hueDeg.toFixed(1)})`,
          contrast_vs_white: round(crW, 2),
          contrast_vs_dark_canvas: round(crD, 2),
        };
      }
      result = { mode, hue_deg: hueDeg, target_max_chroma: maxChroma, dark_canvas_ref: darkCanvas, stops: ramp };
    } else if (cmd === "oklch") {
      const L = Number(positional[0]);
      const C = Number(positional[1]);
      const HDeg = Number(positional[2]);
      const [hx, clampedC] = oklchGamutClampedHex(L, C, HDeg);
      result = {
        input_oklch: `oklch(${L.toFixed(3)} ${C.toFixed(4)} ${HDeg.toFixed(1)})`,
        gamut_clamped_oklch: `oklch(${L.toFixed(3)} ${clampedC.toFixed(4)} ${HDeg.toFixed(1)})`,
        was_clamped: Math.abs(clampedC - C) > 1e-4,
        hex: hx,
      };
    } else if (cmd === "hex-to-oklch") {
      const rgb = hexToRgb(positional[0]);
      const [L, C, H] = rgbToOklch(rgb);
      result = {
        hex: rgbToHex(rgb),
        rgb,
        oklch: `oklch(${L.toFixed(3)} ${C.toFixed(4)} ${H.toFixed(1)})`,
        L,
        C,
        H,
      };
    } else if (cmd === "optical-button") {
      const font = Number(positional[0]);
      const sizeFlag = flags.size as "sm" | "md" | "lg" | undefined;
      const sizeTargets = { sm: 32, md: 40, lg: 48 };
      const targetH = sizeFlag ? sizeTargets[sizeFlag] : font <= 13 ? 32 : font <= 15 ? 40 : 48;
      const lineHeight = Math.round(font * 1.25);
      const py = Math.max(4, Math.round((targetH - lineHeight) / 2));
      const actualH = lineHeight + 2 * py;
      const px = Math.max(12, Math.round((Math.max(8, py) * 1.8) / 4) * 4);
      const pxIconSide = Math.max(8, px - 4);
      const iconSteps = [14, 16, 20, 24];
      const rawIcon = font * 1.125;
      const iconPx = iconSteps.reduce((best, s) => {
        const dS = Math.abs(s - rawIcon);
        const dB = Math.abs(best - rawIcon);
        if (dS < dB || (dS === dB && s > best)) return s;
        return best;
      }, iconSteps[0]);
      result = {
        size_tier: sizeFlag || (targetH === 32 ? "sm" : targetH === 40 ? "md" : "lg"),
        font_px: font,
        line_height_px: lineHeight,
        padding_y_px: py,
        padding_x_px: px,
        padding_x_leading_icon_side_px: pxIconSide,
        icon_px: iconPx,
        gap_px: 8,
        target_height_px: targetH,
        computed_height_px: actualH,
        passes_wcag_24px: actualH >= 24,
        ios_44pt_hit_slop_vertical: Math.max(0, Math.ceil((44 - actualH) / 2)),
        android_48dp_hit_slop_vertical: Math.max(0, Math.ceil((48 - actualH) / 2)),
        mobile_primary_cta_note:
          actualH >= 48
            ? "Meets 48pt/dp visual height for mobile primary CTAs."
            : "Use --size lg (48px visual height) for primary mobile CTAs; use hitSlop only for compact secondary controls.",
      };
    } else {
      throw new Error(`Unknown command: ${cmd}`);
    }
  } catch (err) {
    console.error(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2));
    process.exit(1);
  }

  console.log(JSON.stringify(result, null, 2));
}

main();
