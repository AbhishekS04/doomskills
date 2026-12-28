#!/usr/bin/env node
/**
 * Deterministic Reference Image Analyzer (Pure TypeScript, Zero Dependencies).
 * Decodes PNG natively via `node:zlib` (and converts JPEG/WebP via `blood-browser` if needed).
 *
 * Usage:
 *   node scripts/analyze-reference-image.ts <image_path> [--dpr 2.0] [--threshold 4] [--json out.json]
 */

import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const STANDARD_TYPE_STEPS = [12, 14, 16, 18, 20, 24, 30, 36, 44, 48, 56, 64, 72];
type RGB = [number, number, number];

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/** Pure-Node PNG decoder returning flat RGB Uint8Array (width * height * 3). */
function decodePngRgb(buf: Buffer): { width: number; height: number; rgb: Uint8Array } {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(sig)) {
    throw new Error("Not a valid PNG signature");
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 2;
  let palette: Uint8Array | null = null;
  const idatChunks: Buffer[] = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      const interlace = data[12];
      if (bitDepth !== 8 || interlace !== 0) {
        throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, interlace=${interlace})`);
      }
    } else if (type === "PLTE") {
      palette = new Uint8Array(data);
    } else if (type === "IDAT") {
      idatChunks.push(data);
    } else if (type === "IEND") {
      break;
    }
  }

  if (width <= 0 || height <= 0 || width > 10000 || height > 10000) {
    throw new Error(`Refusing PNG with excessive dimensions (${width}x${height})`);
  }
  const bppMap: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = bppMap[colorType];
  if (!bpp) throw new Error(`Unsupported PNG colorType=${colorType}`);

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks), { maxOutputLength: 64 * 1024 * 1024 });
  const stride = width * bpp;
  const recon = new Uint8Array(height * stride);

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[inPos++];
    const rowStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const raw = inflated[inPos++];
      const a = x >= bpp ? recon[rowStart + x - bpp] : 0;
      const b = y > 0 ? recon[rowStart - stride + x] : 0;
      const c = x >= bpp && y > 0 ? recon[rowStart - stride + x - bpp] : 0;
      let val = raw;
      if (filter === 1) val = (raw + a) & 0xff;
      else if (filter === 2) val = (raw + b) & 0xff;
      else if (filter === 3) val = (raw + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (raw + paeth(a, b, c)) & 0xff;
      recon[rowStart + x] = val;
    }
  }

  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const out = i * 3;
    const src = i * bpp;
    if (colorType === 2) {
      rgb[out] = recon[src];
      rgb[out + 1] = recon[src + 1];
      rgb[out + 2] = recon[src + 2];
    } else if (colorType === 6) {
      const a = recon[src + 3] / 255;
      rgb[out] = Math.round(recon[src] * a + 255 * (1 - a));
      rgb[out + 1] = Math.round(recon[src + 1] * a + 255 * (1 - a));
      rgb[out + 2] = Math.round(recon[src + 2] * a + 255 * (1 - a));
    } else if (colorType === 0) {
      rgb[out] = rgb[out + 1] = rgb[out + 2] = recon[src];
    } else if (colorType === 4) {
      const a = recon[src + 1] / 255;
      const g = Math.round(recon[src] * a + 255 * (1 - a));
      rgb[out] = rgb[out + 1] = rgb[out + 2] = g;
    } else if (colorType === 3 && palette) {
      const idx = recon[src] * 3;
      rgb[out] = palette[idx];
      rgb[out + 1] = palette[idx + 1];
      rgb[out + 2] = palette[idx + 2];
    }
  }
  return { width, height, rgb };
}

function loadImageRgb(imagePath: string): { width: number; height: number; rgb: Uint8Array } {
  const buf = fs.readFileSync(imagePath);
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buf.subarray(0, 8).equals(pngSig)) {
    return decodePngRgb(buf);
  }
  // Fallback for JPEG/WebP via blood-browser headless conversion to PNG
  const rawExt = path.extname(imagePath).toLowerCase().replace(".", "");
  const mimeMap: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    bmp: "image/bmp",
  };
  const mime = mimeMap[rawExt];
  if (!mime) {
    throw new Error(`Unsupported image extension ".${rawExt}"; expected png, jpg, jpeg, webp, gif, or bmp.`);
  }
  const b64 = buf.toString("base64");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "doomify-img-"));
  const tmpPng = path.join(tmpDir, `${crypto.randomBytes(8).toString("hex")}.png`);
  try {
    const html = `<!doctype html><html><body style="margin:0;padding:0;background:#fff"><img id="i" src="data:${mime};base64,${b64}" style="display:block"/></body></html>`;
    execFileSync("blood-browser", ["screenshot", "--html", html, "--selector", "#i", "-o", tmpPng], { stdio: "pipe" });
    const converted = fs.readFileSync(tmpPng);
    return decodePngRgb(converted);
  } finally {
    if (fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function rgbToHex([r, g, b]: RGB): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

function rgbToOklch([r8, g8, b8]: RGB): [number, number, number] {
  const r = srgbToLinear(r8 / 255);
  const g = srgbToLinear(g8 / 255);
  const b = srgbToLinear(b8 / 255);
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
  return [round(L, 3), round(C, 4), round(H, 1)];
}

function relLum([r, g, b]: RGB): number {
  return 0.2126 * srgbToLinear(r / 255) + 0.7152 * srgbToLinear(g / 255) + 0.0722 * srgbToLinear(b / 255);
}

function wcagContrast(c1: RGB, c2: RGB): number {
  const l1 = relLum(c1);
  const l2 = relLum(c2);
  return round((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), 2);
}

function round(n: number, d = 1): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

function calibrateDpr(width: number, override: number | null) {
  if (override !== null) {
    return { dpr: override, tag: "[MEASURED — explicit override]", confidence: "Explicit override" };
  }
  if ([2560, 2880, 3024, 3840].includes(width)) {
    return { dpr: 2.0, tag: "[MEASURED]", confidence: "High (2x standard Retina desktop viewport match)" };
  }
  if ([1125, 1170, 1179, 1284, 1290, 1320].includes(width)) {
    return { dpr: 3.0, tag: "[MEASURED]", confidence: "High (3x standard iPhone viewport match)" };
  }
  if ([1440, 1280, 1024, 768, 390, 375].includes(width)) {
    return { dpr: 1.0, tag: "[MEASURED]", confidence: "High (1x standard CSS viewport match)" };
  }
  return { dpr: 1.0, tag: "[ESTIMATED]", confidence: "Low (non-standard/cropped width; verify via landmark and re-run with --dpr)" };
}

function extractPalette(rgb: Uint8Array, w: number, h: number, binSize = 4) {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 3;
    gray[i] = 0.299 * rgb[o] + 0.587 * rgb[o + 1] + 0.114 * rgb[o + 2];
  }
  const flat = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const gx = x > 0 ? Math.abs(gray[idx] - gray[idx - 1]) : 0;
      const gy = y > 0 ? Math.abs(gray[idx] - gray[idx - w]) : 0;
      if (gx < 6 && gy < 6) flat[idx] = 1;
    }
  }

  const bins = new Map<number, { count: number; r: number; g: number; b: number }>();
  let total = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (!(flat[idx] && flat[idx - 1] && flat[idx + 1] && flat[idx - w] && flat[idx + w])) continue;
      const o = idx * 3;
      const r = rgb[o];
      const g = rgb[o + 1];
      const b = rgb[o + 2];
      const key = (((r / binSize) | 0) << 16) | (((g / binSize) | 0) << 8) | ((b / binSize) | 0);
      const cur = bins.get(key);
      if (cur) {
        cur.count++;
        cur.r += r;
        cur.g += g;
        cur.b += b;
      } else {
        bins.set(key, { count: 1, r, g, b });
      }
      total++;
    }
  }

  if (total === 0) {
    for (let i = 0; i < w * h; i++) {
      const o = i * 3;
      const r = rgb[o], g = rgb[o + 1], b = rgb[o + 2];
      const key = (((r / binSize) | 0) << 16) | (((g / binSize) | 0) << 8) | ((b / binSize) | 0);
      const cur = bins.get(key);
      if (cur) { cur.count++; cur.r += r; cur.g += g; cur.b += b; }
      else bins.set(key, { count: 1, r, g, b });
      total++;
    }
  }

  const sorted = [...bins.values()].sort((a, b) => b.count - a.count).slice(0, 12);
  const clusters = sorted.map((c) => {
    const mean: RGB = [Math.round(c.r / c.count), Math.round(c.g / c.count), Math.round(c.b / c.count)];
    const [L, C, H] = rgbToOklch(mean);
    return {
      hex: rgbToHex(mean),
      rgb: mean,
      oklch: `oklch(${L} ${C} ${H})`,
      L,
      C,
      area_pct: round((c.count / total) * 100, 2),
    };
  });

  const neutrals = clusters.filter((c) => c.C < 0.045);
  const chromatics = clusters.filter((c) => c.C >= 0.045);
  const bgCanvas = neutrals[0] || clusters[0];
  const bgSurface = neutrals.slice(1).find((c) => Math.abs(c.L - bgCanvas.L) < 0.35) || null;
  const textPool = neutrals.length ? neutrals : clusters;
  const textCandidate = textPool.reduce((best, c) =>
    wcagContrast(c.rgb, bgCanvas.rgb) > wcagContrast(best.rgb, bgCanvas.rgb) ? c : best
  );
  const actionPrimary = chromatics[0] || null;

  return {
    tag: "[MEASURED]",
    roles: {
      bg_canvas: bgCanvas.hex,
      bg_surface: bgSurface ? bgSurface.hex : null,
      text_primary_candidate: textCandidate.hex,
      action_primary: actionPrimary ? actionPrimary.hex : null,
      canvas_to_text_contrast: wcagContrast(textCandidate.rgb, bgCanvas.rgb),
      canvas_to_action_contrast: actionPrimary ? wcagContrast(actionPrimary.rgb, bgCanvas.rgb) : null,
      action_to_white_contrast: actionPrimary ? wcagContrast(actionPrimary.rgb, [255, 255, 255]) : null,
    },
    top_clusters: clusters.slice(0, 8),
    bgRgb: bgCanvas.rgb,
  };
}

function contiguousSpans(mask: Uint8Array, minLen: number): [number, number][] {
  const spans: [number, number][] = [];
  let inSpan = false;
  let start = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] && !inSpan) {
      start = i;
      inSpan = true;
    } else if (!mask[i] && inSpan) {
      if (i - start >= minLen) spans.push([start, i]);
      inSpan = false;
    }
  }
  if (inSpan && mask.length - start >= minLen) spans.push([start, mask.length]);
  return spans;
}

function snap4px(val: number): [number, number] {
  const snapped = Math.round(val / 4) * 4;
  return [snapped, round(Math.abs(val - snapped), 2)];
}

function analyzeLayout(rgb: Uint8Array, w: number, h: number, bgRgb: RGB, dpr: number, threshold: number) {
  const active = new Uint8Array(w * h);
  let activeCount = 0;
  const rowActive = new Uint8Array(h);

  for (let y = 0; y < h; y++) {
    let rowHits = 0;
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 3;
      const diff = Math.max(
        Math.abs(rgb[o] - bgRgb[0]),
        Math.abs(rgb[o + 1] - bgRgb[1]),
        Math.abs(rgb[o + 2] - bgRgb[2])
      );
      if (diff > threshold) {
        active[idx] = 1;
        rowHits++;
        activeCount++;
      }
    }
    if (rowHits / w > 0.015) rowActive[y] = 1;
  }

  const minLen = Math.max(2, Math.floor(4 * dpr));
  const bandsPx = contiguousSpans(rowActive, minLen).slice(0, 20);
  const bands = [];
  const gridMeasurements: Array<{ label: string; measured_px: number; snapped_4px: number; delta_px: number }> = [];
  let prevY2: number | null = null;

  for (const [y1, y2] of bandsPx) {
    const colActive = new Uint8Array(w);
    const bandH = y2 - y1;
    for (let x = 0; x < w; x++) {
      let colHits = 0;
      for (let y = y1; y < y2; y++) {
        if (active[y * w + x]) colHits++;
      }
      if (colHits / bandH > 0.05) colActive[x] = 1;
    }
    const blocksPx = contiguousSpans(colActive, minLen);
    const hCss = round(bandH / dpr, 1);
    const gapAbove = prevY2 !== null ? round((y1 - prevY2) / dpr, 1) : round(y1 / dpr, 1);
    prevY2 = y2;

    const leftMargin = blocksPx.length ? round(blocksPx[0][0] / dpr, 1) : null;
    const rightMargin = blocksPx.length ? round((w - blocksPx[blocksPx.length - 1][1]) / dpr, 1) : null;
    const gutters: number[] = [];
    for (let i = 0; i < blocksPx.length - 1; i++) {
      gutters.push(round((blocksPx[i + 1][0] - blocksPx[i][1]) / dpr, 1));
    }

    let estFont = null;
    if (hCss >= 8 && hCss <= 64 && blocksPx.length <= 2) {
      const rawFont = hCss / 0.72;
      const snappedFont = STANDARD_TYPE_STEPS.reduce((best, s) =>
        Math.abs(s - rawFont) < Math.abs(best - rawFont) ? s : best
      );
      estFont = {
        tag: "[ESTIMATED — cap-height derived]",
        cap_height_css_px: hCss,
        estimated_sans_px: snappedFont,
      };
    }

    const checks: [string, number | null][] = [
      ["gap_above", gapAbove],
      ["band_height", hCss],
      ["left_margin", leftMargin],
      ["right_margin", rightMargin],
    ];
    for (const [label, val] of checks) {
      if (val !== null && val > 0) {
        const [snapped, delta] = snap4px(val);
        gridMeasurements.push({ label, measured_px: val, snapped_4px: snapped, delta_px: delta });
      }
    }
    for (const g of gutters) {
      const [snapped, delta] = snap4px(g);
      gridMeasurements.push({ label: "gutter", measured_px: g, snapped_4px: snapped, delta_px: delta });
    }

    bands.push({
      y_css_range: [round(y1 / dpr, 1), round(y2 / dpr, 1)],
      height_css_px: hCss,
      gap_above_css_px: gapAbove,
      block_count: blocksPx.length,
      left_margin_css_px: leftMargin,
      right_margin_css_px: rightMargin,
      gutters_css_px: gutters,
      font_size_estimate: estFont,
    });
  }

  const compliant = gridMeasurements.filter((m) => m.delta_px <= 1.0);
  const offGrid = gridMeasurements.filter((m) => m.delta_px > 2.0);
  const pct = gridMeasurements.length ? round((compliant.length / gridMeasurements.length) * 100, 1) : 100.0;

  return {
    bands,
    whitespace_canvas_pct: round((1 - activeCount / (w * h)) * 100, 1),
    grid_audit: {
      total_measurements: gridMeasurements.length,
      grid_4px_compliance_pct: pct,
      off_grid_items_gt_2px: offGrid,
    },
  };
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    console.log("Usage: node scripts/analyze-reference-image.ts <image_path> [--dpr 2.0] [--threshold 4] [--json out.json]");
    process.exit(0);
  }

  let imagePath = "";
  let dprOverride: number | null = null;
  let threshold = 4;
  let jsonOut: string | null = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dpr" && args[i + 1]) dprOverride = Number(args[++i]);
    else if (args[i] === "--threshold" && args[i + 1]) threshold = Number(args[++i]);
    else if (args[i] === "--json" && args[i + 1]) jsonOut = args[++i];
    else if (!args[i].startsWith("--") && !imagePath) imagePath = args[i];
  }

  const { width, height, rgb } = loadImageRgb(imagePath);
  const cal = calibrateDpr(width, dprOverride);
  const pal = extractPalette(rgb, width, height);
  const { bgRgb, ...palOut } = pal;
  const layout = analyzeLayout(rgb, width, height, bgRgb, cal.dpr, threshold);

  const report = {
    image_path: imagePath,
    raw_dimensions_px: { width, height, tag: "[MEASURED]" },
    calibration: {
      ...cal,
      logical_width: round(width / cal.dpr, 1),
      logical_height: round(height / cal.dpr, 1),
    },
    palette: palOut,
    layout: {
      tag: cal.tag.startsWith("[MEASURED") ? "[MEASURED]" : "[ESTIMATED — depends on DPR]",
      ...layout,
    },
    always_estimated_properties: [
      "font_family_name",
      "font_weight_exact",
      "letter_spacing",
      "border_radius_exact",
      "box_shadow_layers",
      "hover_focus_active_states",
      "motion_curves",
    ],
  };

  const output = JSON.stringify(report, null, 2);
  if (jsonOut) fs.writeFileSync(jsonOut, output + "\n", "utf8");
  console.log(output);
}

main();
