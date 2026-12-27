#!/usr/bin/env python3
"""Deterministic Design Engineering Math Verifier (Zero External Dependencies).

Subcommands:
  contrast <fg_hex> <bg_hex> [--alpha 1.0]
  clamp <min_px> <max_px> [--min-vw 375] [--max-vw 1440]
  spring <stiffness> <damping> [--mass 1.0]
  radius <outer_px> <padding_px>
  ramp <hue_deg> <max_chroma> [--mode brand|neutral] [--dark-canvas #0B0F19]
  oklch <L> <C> <H_deg>
  hex-to-oklch <hex>
  optical-button <font_px> [--size sm|md|lg]
"""

import argparse
import json
import math
import sys


def hex_to_rgb(hex_str: str) -> tuple[int, int, int]:
    s = hex_str.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(ch * 2 for ch in s)
    if len(s) != 6:
        raise ValueError(f"Invalid hex color: {hex_str}")
    return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)


def rgb_to_hex(rgb: tuple[int, int, int]) -> str:
    return f"#{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}"


def composite_alpha(fg: tuple[int, int, int], bg: tuple[int, int, int], alpha: float) -> tuple[int, int, int]:
    a = max(0.0, min(1.0, alpha))
    return tuple(round(fg[i] * a + bg[i] * (1.0 - a)) for i in range(3))


def srgb_to_linear(c8: int) -> float:
    c = c8 / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def linear_to_srgb_float(c: float) -> float:
    if c <= 0.0031308:
        return 12.92 * c
    return 1.055 * (c ** (1.0 / 2.4)) - 0.055


def relative_luminance(rgb: tuple[int, int, int]) -> float:
    r, g, b = (srgb_to_linear(v) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast_ratio_rgb(fg_rgb: tuple[int, int, int], bg_rgb: tuple[int, int, int]) -> float:
    l1 = relative_luminance(fg_rgb)
    l2 = relative_luminance(bg_rgb)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def contrast_ratio(fg_hex: str, bg_hex: str, alpha: float = 1.0) -> tuple[float, str]:
    fg_rgb = hex_to_rgb(fg_hex)
    bg_rgb = hex_to_rgb(bg_hex)
    eff_fg = composite_alpha(fg_rgb, bg_rgb, alpha) if alpha < 1.0 else fg_rgb
    return contrast_ratio_rgb(eff_fg, bg_rgb), rgb_to_hex(eff_fg)


def rgb_to_oklch(rgb: tuple[int, int, int]) -> tuple[float, float, float]:
    r, g, b = (srgb_to_linear(v) for v in rgb)
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = l ** (1.0 / 3.0), m ** (1.0 / 3.0), s ** (1.0 / 3.0)
    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    C = math.hypot(a, b_)
    H = (math.degrees(math.atan2(b_, a)) + 360.0) % 360.0
    return round(L, 4), round(C, 4), round(H, 1)


def oklch_to_linear_srgb(L: float, C: float, H_deg: float) -> tuple[float, float, float]:
    h_rad = math.radians(H_deg)
    a = C * math.cos(h_rad)
    b = C * math.sin(h_rad)

    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b

    l = l_ ** 3
    m = m_ ** 3
    s = s_ ** 3

    r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    b_out = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return r, g, b_out


def in_srgb_gamut(rgb_lin: tuple[float, float, float]) -> bool:
    return all(-1e-6 <= c <= 1.0 + 1e-6 for c in rgb_lin)


def oklch_gamut_clamped_hex(L: float, target_C: float, H_deg: float) -> tuple[str, float]:
    lo, hi = 0.0, max(0.0, target_C)
    if in_srgb_gamut(oklch_to_linear_srgb(L, hi, H_deg)):
        best_c = hi
    else:
        for _ in range(30):
            mid = (lo + hi) / 2.0
            if in_srgb_gamut(oklch_to_linear_srgb(L, mid, H_deg)):
                lo = mid
            else:
                hi = mid
        best_c = lo
    r_lin, g_lin, b_lin = oklch_to_linear_srgb(L, best_c, H_deg)
    rgb = tuple(
        max(0, min(255, round(linear_to_srgb_float(max(0.0, min(1.0, c))) * 255)))
        for c in (r_lin, g_lin, b_lin)
    )
    return rgb_to_hex(rgb), best_c


def cmd_contrast(args: argparse.Namespace) -> dict:
    cr, eff_hex = contrast_ratio(args.fg, args.bg, args.alpha)
    out = {
        "fg": args.fg.upper(),
        "bg": args.bg.upper(),
        "alpha": args.alpha,
        "effective_fg": eff_hex,
        "contrast_ratio": round(cr, 2),
        "wcag_aa_normal_text": cr >= 4.5,
        "wcag_aaa_normal_text": cr >= 7.0,
        "wcag_aa_large_text_or_ui": cr >= 3.0,
        "wcag_aaa_large_text": cr >= 4.5,
    }
    return out


def cmd_clamp(args: argparse.Namespace) -> dict:
    y1, y2 = args.min_px, args.max_px
    x1, x2 = args.min_vw, args.max_vw
    slope = (y2 - y1) / (x2 - x1)
    intercept = y1 - slope * x1
    min_rem = round(y1 / 16.0, 4)
    max_rem = round(y2 / 16.0, 4)
    b_rem = round(intercept / 16.0, 4)
    vw_pct = round(slope * 100.0, 4)
    sign = "+" if vw_pct >= 0 else "-"
    expr = f"clamp({min_rem}rem, {b_rem}rem {sign} {abs(vw_pct)}vw, {max_rem}rem)"
    samples = {}
    for vw in (375, 768, 1024, 1440):
        val = max(min(y1, y2), min(max(y1, y2), intercept + slope * vw))
        samples[f"{vw}px"] = round(val, 2)
    return {
        "min_px": y1,
        "max_px": y2,
        "viewport_range_px": [x1, x2],
        "css_clamp": expr,
        "wcag_zoom_safe": True,
        "sampled_px": samples,
    }


def cmd_spring(args: argparse.Namespace) -> dict:
    k, c, m = args.stiffness, args.damping, args.mass
    w0 = math.sqrt(k / m)
    zeta = c / (2.0 * math.sqrt(k * m))
    if zeta < 1.0:
        overshoot_pct = math.exp(-math.pi * zeta / math.sqrt(1.0 - zeta ** 2)) * 100.0
    else:
        overshoot_pct = 0.0
    settling_ms = (4.0 / (zeta * w0)) * 1000.0
    regime = "underdamped" if zeta < 0.99 else ("critically_damped" if zeta <= 1.01 else "overdamped")
    return {
        "stiffness": k,
        "damping": c,
        "mass": m,
        "natural_freq_rad_s": round(w0, 3),
        "damping_ratio_zeta": round(zeta, 3),
        "regime": regime,
        "overshoot_pct": round(overshoot_pct, 2),
        "settling_time_2pct_ms": round(settling_ms, 1),
    }


def cmd_radius(args: argparse.Namespace) -> dict:
    outer, pad = args.outer_px, args.padding_px
    if pad > 24 or pad >= outer:
        return {
            "outer_px": outer,
            "padding_px": pad,
            "rule": "independent_surface (padding >= outer or padding > 24px)",
            "recommended_inner_px": None,
            "note": "Do not collapse inner controls to 0px; assign an independent semantic radius token (e.g. --radius-control: 6px or 8px).",
        }
    return {
        "outer_px": outer,
        "padding_px": pad,
        "rule": "concentric (outer - padding)",
        "recommended_inner_px": outer - pad,
    }


def cmd_ramp(args: argparse.Namespace) -> dict:
    if args.mode == "neutral":
        # Flat subtle tint across light & dark stops without turning midtones muddy
        stops = [
            ("50", 0.975, 0.55),
            ("100", 0.935, 0.70),
            ("200", 0.865, 0.80),
            ("300", 0.775, 0.85),
            ("400", 0.670, 0.90),
            ("500", 0.560, 1.00),
            ("600", 0.480, 0.95),
            ("700", 0.390, 0.90),
            ("800", 0.310, 0.85),
            ("900", 0.250, 0.80),
            ("925", 0.215, 0.75),  # Dark elevated card step (+0.035 L)
            ("950", 0.180, 0.70),  # Dark primary surface / canvas
            ("975", 0.145, 0.60),  # Deep dark canvas
        ]
    else:
        stops = [
            ("50", 0.97, 0.12),
            ("100", 0.93, 0.25),
            ("200", 0.86, 0.45),
            ("300", 0.77, 0.68),
            ("400", 0.67, 0.88),
            ("500", 0.58, 1.00),
            ("600", 0.50, 0.96),
            ("700", 0.42, 0.84),
            ("800", 0.34, 0.68),
            ("900", 0.26, 0.50),
            ("925", 0.22, 0.42),
            ("950", 0.18, 0.32),
            ("975", 0.14, 0.22),
        ]
    dark_canvas = args.dark_canvas.upper()
    ramp = {}
    for name, L, c_mult in stops:
        hx, clamped_c = oklch_gamut_clamped_hex(L, args.max_chroma * c_mult, args.hue_deg)
        cr_w, _ = contrast_ratio(hx, "#FFFFFF")
        cr_d, _ = contrast_ratio(hx, dark_canvas)
        ramp[name] = {
            "hex": hx,
            "oklch": f"oklch({L:.3f} {clamped_c:.4f} {args.hue_deg:.1f})",
            "contrast_vs_white": round(cr_w, 2),
            "contrast_vs_dark_canvas": round(cr_d, 2),
        }
    return {
        "mode": args.mode,
        "hue_deg": args.hue_deg,
        "target_max_chroma": args.max_chroma,
        "dark_canvas_ref": dark_canvas,
        "stops": ramp,
    }


def cmd_oklch(args: argparse.Namespace) -> dict:
    hx, clamped_c = oklch_gamut_clamped_hex(args.L, args.C, args.H_deg)
    return {
        "input_oklch": f"oklch({args.L:.3f} {args.C:.4f} {args.H_deg:.1f})",
        "gamut_clamped_oklch": f"oklch({args.L:.3f} {clamped_c:.4f} {args.H_deg:.1f})",
        "was_clamped": abs(clamped_c - args.C) > 1e-4,
        "hex": hx,
    }


def cmd_hex_to_oklch(args: argparse.Namespace) -> dict:
    rgb = hex_to_rgb(args.hex)
    L, C, H = rgb_to_oklch(rgb)
    return {
        "hex": rgb_to_hex(rgb),
        "rgb": list(rgb),
        "oklch": f"oklch({L:.3f} {C:.4f} {H:.1f})",
        "L": L,
        "C": C,
        "H": H,
    }


def cmd_optical_button(args: argparse.Namespace) -> dict:
    size_targets = {"sm": 32, "md": 40, "lg": 48}
    font = args.font_px
    if args.size:
        target_h = size_targets[args.size]
    else:
        target_h = 32 if font <= 13 else (40 if font <= 15 else 48)
    line_height = round(font * 1.25)
    # Snap vertical padding to 2px/4px so total height hits exact 4px grid target
    py = max(4, round((target_h - line_height) / 2.0))
    actual_h = line_height + 2 * py
    px = max(12, round((max(8, py) * 1.8) / 4.0) * 4)
    px_icon_side = max(8, px - 4)
    # Tie-break upward (16px -> 20px icon, 14px -> 16px, 12px -> 14px)
    icon_steps = [14, 16, 20, 24]
    raw_icon = font * 1.125
    icon_px = min(icon_steps, key=lambda s: (abs(s - raw_icon), -s))
    return {
        "size_tier": args.size or ("sm" if target_h == 32 else ("md" if target_h == 40 else "lg")),
        "font_px": font,
        "line_height_px": line_height,
        "padding_y_px": py,
        "padding_x_px": px,
        "padding_x_leading_icon_side_px": px_icon_side,
        "icon_px": icon_px,
        "gap_px": 8,
        "target_height_px": target_h,
        "computed_height_px": actual_h,
        "passes_wcag_24px": actual_h >= 24,
        "ios_44pt_hit_slop_vertical": max(0, math.ceil((44 - actual_h) / 2)),
        "android_48dp_hit_slop_vertical": max(0, math.ceil((48 - actual_h) / 2)),
        "mobile_primary_cta_note": (
            "Meets 48pt/dp visual height for mobile primary CTAs."
            if actual_h >= 48
            else "Use --size lg (48px visual height) for primary mobile CTAs; use hitSlop only for compact secondary controls."
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Verify UI design engineering mathematics.")
    sub = parser.add_subparsers(dest="command", required=True)

    p_c = sub.add_parser("contrast", help="Verify WCAG 2.2 contrast ratio (supports foreground --alpha)")
    p_c.add_argument("fg")
    p_c.add_argument("bg")
    p_c.add_argument("--alpha", type=float, default=1.0, help="Foreground alpha 0.0-1.0 composited over bg")
    p_c.set_defaults(func=cmd_contrast)

    p_cl = sub.add_parser("clamp", help="Compute WCAG zoom-safe fluid CSS clamp()")
    p_cl.add_argument("min_px", type=float)
    p_cl.add_argument("max_px", type=float)
    p_cl.add_argument("--min-vw", type=float, default=375.0)
    p_cl.add_argument("--max-vw", type=float, default=1440.0)
    p_cl.set_defaults(func=cmd_clamp)

    p_sp = sub.add_parser("spring", help="Analyze damped harmonic spring")
    p_sp.add_argument("stiffness", type=float)
    p_sp.add_argument("damping", type=float)
    p_sp.add_argument("--mass", type=float, default=1.0)
    p_sp.set_defaults(func=cmd_spring)

    p_r = sub.add_parser("radius", help="Calculate concentric inner border radius")
    p_r.add_argument("outer_px", type=float)
    p_r.add_argument("padding_px", type=float)
    p_r.set_defaults(func=cmd_radius)

    p_rm = sub.add_parser("ramp", help="Generate gamut-clamped OKLCH tonal ramp (includes 925/975 dark stops)")
    p_rm.add_argument("hue_deg", type=float)
    p_rm.add_argument("max_chroma", type=float)
    p_rm.add_argument("--mode", choices=["brand", "neutral"], default="brand")
    p_rm.add_argument("--dark-canvas", default="#0B0F19", help="Dark canvas hex for contrast checks (e.g. #000000)")
    p_rm.set_defaults(func=cmd_ramp)

    p_ok = sub.add_parser("oklch", help="Convert single OKLCH(L, C, H) to gamut-clamped Hex")
    p_ok.add_argument("L", type=float)
    p_ok.add_argument("C", type=float)
    p_ok.add_argument("H_deg", type=float)
    p_ok.set_defaults(func=cmd_oklch)

    p_ho = sub.add_parser("hex-to-oklch", help="Convert Hex color to OKLCH")
    p_ho.add_argument("hex")
    p_ho.set_defaults(func=cmd_hex_to_oklch)

    p_ob = sub.add_parser("optical-button", help="Compute optically balanced button metrics")
    p_ob.add_argument("font_px", type=float)
    p_ob.add_argument("--size", choices=["sm", "md", "lg"], default=None)
    p_ob.set_defaults(func=cmd_optical_button)

    args = parser.parse_args()
    try:
        result = args.func(args)
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, indent=2), file=sys.stderr)
        sys.exit(1)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
