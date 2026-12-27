#!/usr/bin/env python3
"""Deterministic Reference Image Analyzer (PIL + NumPy).

Measures raw dimensions, calibrates DPR, erodes anti-aliasing halos before
sampling dominant Hex/OKLCH palette roles, verifies WCAG 2.2 contrast, locates
structural bands/margins/gutters, estimates font sizes from cap-height, audits
4px grid compliance, and explicitly separates [MEASURED] vs [ESTIMATED] outputs.
"""

import argparse
import json
import math
import sys

try:
    import numpy as np
    from PIL import Image
except ImportError:
    print(
        json.dumps(
            {
                "error": "Missing required packages: pillow and numpy.",
                "install": "pip install pillow numpy",
            },
            indent=2,
        ),
        file=sys.stderr,
    )
    sys.exit(1)


STANDARD_TYPE_STEPS = [12, 14, 16, 18, 20, 24, 30, 36, 44, 48, 56, 64, 72]


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgb_to_hex(rgb: tuple[int, int, int]) -> str:
    return f"#{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}"


def rgb_to_oklch(rgb: tuple[int, int, int]) -> tuple[float, float, float]:
    r, g, b = (srgb_to_linear(v / 255.0) for v in rgb)
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = l ** (1 / 3), m ** (1 / 3), s ** (1 / 3)
    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    C = math.hypot(a, b_)
    H = (math.degrees(math.atan2(b_, a)) + 360.0) % 360.0
    return round(L, 3), round(C, 4), round(H, 1)


def rel_luminance(rgb: tuple[int, int, int]) -> float:
    r, g, b = (srgb_to_linear(v / 255.0) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def wcag_contrast(rgb1: tuple[int, int, int], rgb2: tuple[int, int, int]) -> float:
    l1, l2 = rel_luminance(rgb1), rel_luminance(rgb2)
    return round((max(l1, l2) + 0.05) / (min(l1, l2) + 0.05), 2)


def calibrate_dpr(width: int, override: float | None) -> dict:
    if override is not None:
        return {
            "dpr": override,
            "tag": "[MEASURED — explicit override]",
            "confidence": "Explicit override",
        }
    if width in (2560, 2880, 3024, 3840):
        return {
            "dpr": 2.0,
            "tag": "[MEASURED]",
            "confidence": "High (2x standard Retina desktop viewport match)",
        }
    if width in (1125, 1170, 1179, 1284, 1290, 1320):
        return {
            "dpr": 3.0,
            "tag": "[MEASURED]",
            "confidence": "High (3x standard iPhone viewport match)",
        }
    if width in (1440, 1280, 1024, 768, 390, 375):
        return {
            "dpr": 1.0,
            "tag": "[MEASURED]",
            "confidence": "High (1x standard CSS viewport match)",
        }
    return {
        "dpr": 1.0,
        "tag": "[ESTIMATED]",
        "confidence": "Low (non-standard/cropped width; verify via landmark and re-run with --dpr)",
    }


def extract_palette(arr: np.ndarray, bin_size: int = 4) -> dict:
    gray = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    gx = np.abs(np.diff(gray, axis=1, prepend=gray[:, :1]))
    gy = np.abs(np.diff(gray, axis=0, prepend=gray[:1, :]))
    flat = (gx < 6.0) & (gy < 6.0)
    # 1px morphological erosion on flat regions
    eroded = flat.copy()
    eroded[1:-1, 1:-1] = (
        flat[1:-1, 1:-1]
        & flat[:-2, 1:-1]
        & flat[2:, 1:-1]
        & flat[1:-1, :-2]
        & flat[1:-1, 2:]
    )
    pixels = arr[eroded]
    if len(pixels) == 0:
        pixels = arr.reshape(-1, 3)

    q = (pixels // bin_size) * bin_size
    keys = (q[:, 0].astype(np.int64) << 16) | (q[:, 1].astype(np.int64) << 8) | q[:, 2].astype(np.int64)
    uniq, idx, counts = np.unique(keys, return_inverse=True, return_counts=True)
    order = np.argsort(-counts)[:12]
    total = float(len(pixels))

    clusters = []
    for k_i in order:
        mask = idx == k_i
        mean_rgb = tuple(int(round(v)) for v in pixels[mask].mean(axis=0))
        L, C, H = rgb_to_oklch(mean_rgb)
        clusters.append(
            {
                "hex": rgb_to_hex(mean_rgb),
                "rgb": list(mean_rgb),
                "oklch": f"oklch({L} {C} {H})",
                "L": L,
                "C": C,
                "area_pct": round(float(counts[k_i]) / total * 100.0, 2),
            }
        )

    neutrals = [c for c in clusters if c["C"] < 0.045]
    chromatics = [c for c in clusters if c["C"] >= 0.045]
    bg_canvas = neutrals[0] if neutrals else clusters[0]
    bg_surface = next(
        (c for c in neutrals[1:] if abs(c["L"] - bg_canvas["L"]) < 0.35),
        None,
    )
    text_candidate = max(
        neutrals if neutrals else clusters,
        key=lambda c: wcag_contrast(tuple(c["rgb"]), tuple(bg_canvas["rgb"])),
    )
    action_primary = chromatics[0] if chromatics else None

    roles = {
        "bg_canvas": bg_canvas["hex"],
        "bg_surface": bg_surface["hex"] if bg_surface else None,
        "text_primary_candidate": text_candidate["hex"],
        "action_primary": action_primary["hex"] if action_primary else None,
        "canvas_to_text_contrast": wcag_contrast(tuple(text_candidate["rgb"]), tuple(bg_canvas["rgb"])),
        "canvas_to_action_contrast": (
            wcag_contrast(tuple(action_primary["rgb"]), tuple(bg_canvas["rgb"]))
            if action_primary
            else None
        ),
        "action_to_white_contrast": (
            wcag_contrast(tuple(action_primary["rgb"]), (255, 255, 255))
            if action_primary
            else None
        ),
    }
    return {
        "tag": "[MEASURED]",
        "roles": roles,
        "top_clusters": clusters[:8],
        "bg_rgb": tuple(bg_canvas["rgb"]),
    }


def contiguous_spans(mask_1d: np.ndarray, min_len: int = 2) -> list[tuple[int, int]]:
    spans = []
    in_span = False
    start = 0
    for i, val in enumerate(mask_1d):
        if val and not in_span:
            start = i
            in_span = True
        elif not val and in_span:
            if i - start >= min_len:
                spans.append((start, i))
            in_span = False
    if in_span and len(mask_1d) - start >= min_len:
        spans.append((start, len(mask_1d)))
    return spans


def snap_4px(val: float) -> tuple[int, float]:
    snapped = int(round(val / 4.0) * 4)
    return snapped, round(abs(val - snapped), 2)


def analyze_layout(arr: np.ndarray, bg_rgb: tuple[int, int, int], dpr: float, threshold: int) -> dict:
    h, w, _ = arr.shape
    diff = np.max(np.abs(arr.astype(np.int16) - np.array(bg_rgb, dtype=np.int16)), axis=2)
    active = diff > threshold

    row_density = active.mean(axis=1)
    bands_px = contiguous_spans(row_density > 0.015, min_len=max(2, int(4 * dpr)))

    bands = []
    grid_measurements = []
    prev_y2 = None

    for y1, y2 in bands_px[:20]:
        band_active = active[y1:y2, :]
        col_density = band_active.mean(axis=0)
        blocks_px = contiguous_spans(col_density > 0.05, min_len=max(2, int(4 * dpr)))

        h_css = round((y2 - y1) / dpr, 1)
        gap_above = round((y1 - prev_y2) / dpr, 1) if prev_y2 is not None else round(y1 / dpr, 1)
        prev_y2 = y2

        left_margin = round(blocks_px[0][0] / dpr, 1) if blocks_px else None
        right_margin = round((w - blocks_px[-1][1]) / dpr, 1) if blocks_px else None
        gutters = [
            round((blocks_px[i + 1][0] - blocks_px[i][1]) / dpr, 1)
            for i in range(len(blocks_px) - 1)
        ]

        est_font = None
        if 8.0 <= h_css <= 64.0 and len(blocks_px) <= 2:
            raw_font = h_css / 0.72
            snapped_font = min(STANDARD_TYPE_STEPS, key=lambda s: abs(s - raw_font))
            est_font = {
                "tag": "[ESTIMATED — cap-height derived]",
                "cap_height_css_px": h_css,
                "estimated_sans_px": snapped_font,
            }

        for label, val in (
            ("gap_above", gap_above),
            ("band_height", h_css),
            ("left_margin", left_margin),
            ("right_margin", right_margin),
        ):
            if val is not None and val > 0:
                snapped, delta = snap_4px(val)
                grid_measurements.append(
                    {"label": label, "measured_px": val, "snapped_4px": snapped, "delta_px": delta}
                )
        for g in gutters:
            snapped, delta = snap_4px(g)
            grid_measurements.append(
                {"label": "gutter", "measured_px": g, "snapped_4px": snapped, "delta_px": delta}
            )

        bands.append(
            {
                "y_css_range": [round(y1 / dpr, 1), round(y2 / dpr, 1)],
                "height_css_px": h_css,
                "gap_above_css_px": gap_above,
                "block_count": len(blocks_px),
                "left_margin_css_px": left_margin,
                "right_margin_css_px": right_margin,
                "gutters_css_px": gutters,
                "font_size_estimate": est_font,
            }
        )

    compliant = [m for m in grid_measurements if m["delta_px"] <= 1.0]
    off_grid = [m for m in grid_measurements if m["delta_px"] > 2.0]
    pct = round(len(compliant) / len(grid_measurements) * 100.0, 1) if grid_measurements else 100.0

    return {
        "bands": bands,
        "whitespace_canvas_pct": round(float((~active).mean()) * 100.0, 1),
        "grid_audit": {
            "total_measurements": len(grid_measurements),
            "grid_4px_compliance_pct": pct,
            "off_grid_items_gt_2px": off_grid,
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Analyze a UI reference screenshot deterministically.")
    parser.add_argument("image_path")
    parser.add_argument("--dpr", type=float, default=None, help="Explicit DPR override (e.g., 1.0, 2.0, 3.0)")
    parser.add_argument("--threshold", type=int, default=4, help="Canvas RGB separation threshold (default 4)")
    parser.add_argument("--json", dest="json_out", default=None, help="Optional path to write JSON report")
    args = parser.parse_args()

    img = Image.open(args.image_path).convert("RGB")
    w, h = img.size
    arr = np.array(img)

    cal = calibrate_dpr(w, args.dpr)
    dpr = cal["dpr"]
    cal["logical_width"] = round(w / dpr, 1)
    cal["logical_height"] = round(h / dpr, 1)

    pal = extract_palette(arr)
    bg_rgb = pal.pop("bg_rgb")
    layout = analyze_layout(arr, bg_rgb, dpr, args.threshold)

    report = {
        "image_path": args.image_path,
        "raw_dimensions_px": {"width": w, "height": h, "tag": "[MEASURED]"},
        "calibration": cal,
        "palette": pal,
        "layout": {
            "tag": "[MEASURED]" if cal["tag"].startswith("[MEASURED") else "[ESTIMATED — depends on DPR]",
            **layout,
        },
        "always_estimated_properties": [
            "font_family_name",
            "font_weight_exact",
            "letter_spacing",
            "border_radius_exact",
            "box_shadow_layers",
            "hover_focus_active_states",
            "motion_curves",
        ],
    }

    output = json.dumps(report, indent=2)
    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as f:
            f.write(output + "\n")
    print(output)


if __name__ == "__main__":
    main()
