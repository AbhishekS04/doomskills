#!/usr/bin/env python3
"""Static UI Craft & Accessibility Linter (Zero External Dependencies).

Scans Web & React Native source files for high-signal design engineering regressions:
  - Hardcoded hex colors outside token files
  - `outline: none` / `focus:outline-none` without a `focus-visible` replacement
  - Off-ladder arbitrary z-index values (e.g., z-[9999] or zIndex: 9999)
  - Fluid CSS clamp() missing a `rem` term (fails WCAG 1.4.4 200% zoom)
  - Layout-triggering CSS transitions (width/height/top/left/margin/padding)
  - Missing `prefers-reduced-motion` (Web CSS) or `isReduceMotionEnabled` (RN)
  - Emoji UI chrome tells (rocket, sparkles, fire, bulb, green checkmark)

Usage:
  python3 scripts/audit_ui_code.py <target_dir_or_file>
"""

import argparse
import json
import os
import re
import sys

CODE_EXTS = {".tsx", ".jsx", ".ts", ".js", ".css", ".scss", ".vue", ".svelte", ".html"}
SKIP_DIRS = {"node_modules", ".git", "dist", "build", ".next", ".expo", "coverage"}
ALLOWED_Z = {0, 100, 200, 300, 400, 500, 600, -1, 1}

RE_HEX = re.compile(r"#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")
RE_OUTLINE_NONE = re.compile(r"(outline\s*:\s*none|outline\s*:\s*0\b|focus:outline-none)")
RE_CLAMP = re.compile(r"clamp\(([^)]+)\)")
RE_LAYOUT_TRANSITION = re.compile(
    r"transition(?:-property)?\s*:\s*[^;]*\b(width|height|top|left|right|bottom|margin|padding)\b"
)
RE_Z_INDEX = re.compile(r"(?:z-index\s*:\s*|zIndex\s*:\s*|z-\[)(-?\d+)")
RE_EMOJI_SLOP = re.compile(r"[\U0001F680\u2728\U0001F525\U0001F4A1\u2705\U0001F4B8]")


def is_token_file(path: str) -> bool:
    norm = path.replace("\\", "/").lower()
    base = os.path.basename(norm)
    return "/tokens/" in norm or "token" in base or "theme" in base


def collect_files(target: str) -> list[str]:
    if os.path.isfile(target):
        return [target]
    files = []
    for root, dirs, filenames in os.walk(target):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for fn in filenames:
            if os.path.splitext(fn)[1].lower() in CODE_EXTS:
                files.append(os.path.join(root, fn))
    return sorted(files)


def audit_files(files: list[str]) -> dict:
    findings = []
    saw_animation = False
    saw_reduced_motion = False

    for path in files:
        try:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
        except OSError:
            continue

        if "prefers-reduced-motion" in content or "isReduceMotionEnabled" in content:
            saw_reduced_motion = True
        if any(k in content for k in ("@keyframes", "transition:", "withSpring", "withTiming", "animate-")):
            saw_animation = True

        token_file = is_token_file(path)
        lines = content.splitlines()

        for lineno, line in enumerate(lines, start=1):
            stripped = line.strip()
            if stripped.startswith("//") or stripped.startswith("/*") or stripped.startswith("*"):
                continue

            if not token_file and RE_HEX.search(line):
                # Ignore URL hash anchors or SVG ids like url(#grad)
                cleaned = re.sub(r"url\(#[^)]+\)|href=[\"']#[^\"']+[\"']", "", line)
                if RE_HEX.search(cleaned):
                    findings.append(
                        {
                            "rule": "no-raw-hex",
                            "severity": "MUST",
                            "file": path,
                            "line": lineno,
                            "detail": "Hardcoded hex literal outside token/theme file; use semantic token.",
                        }
                    )

            if RE_OUTLINE_NONE.search(line) and "focus-visible" not in line:
                findings.append(
                    {
                        "rule": "focus-visible-required",
                        "severity": "MUST",
                        "file": path,
                        "line": lineno,
                        "detail": "outline-none found without explicit focus-visible replacement on same rule.",
                    }
                )

            for m in RE_CLAMP.finditer(line):
                inner = m.group(1)
                parts = [p.strip() for p in inner.split(",")]
                if len(parts) == 3 and "vw" in parts[1] and "rem" not in parts[1]:
                    findings.append(
                        {
                            "rule": "clamp-zoom-safe",
                            "severity": "MUST",
                            "file": path,
                            "line": lineno,
                            "detail": f"clamp({inner}) middle value uses vw without rem (fails WCAG 1.4.4 zoom).",
                        }
                    )

            if RE_LAYOUT_TRANSITION.search(line):
                findings.append(
                    {
                        "rule": "composited-motion-only",
                        "severity": "MUST",
                        "file": path,
                        "line": lineno,
                        "detail": "Layout-triggering CSS transition detected; animate transform/opacity instead.",
                    }
                )

            for m in RE_Z_INDEX.finditer(line):
                z_val = int(m.group(1))
                if z_val not in ALLOWED_Z:
                    findings.append(
                        {
                            "rule": "semantic-z-index-ladder",
                            "severity": "MUST",
                            "file": path,
                            "line": lineno,
                            "detail": f"Arbitrary z-index {z_val}; use semantic ladder (0, 100, 200, 300, 400, 500, 600).",
                        }
                    )

            if RE_EMOJI_SLOP.search(line):
                findings.append(
                    {
                        "rule": "no-emoji-ui-chrome",
                        "severity": "AVOID",
                        "file": path,
                        "line": lineno,
                        "detail": "Emoji UI chrome detected; replace with Priority 1-5 vector <AppIcon>.",
                    }
                )

    if saw_animation and not saw_reduced_motion:
        findings.append(
            {
                "rule": "reduced-motion-guard",
                "severity": "MUST",
                "file": "<project>",
                "line": 0,
                "detail": "Animations detected but no `prefers-reduced-motion` or `isReduceMotionEnabled` guard found.",
            }
        )

    must_count = sum(1 for f in findings if f["severity"] == "MUST")
    return {
        "files_scanned": len(files),
        "must_failures": must_count,
        "total_findings": len(findings),
        "status": "PASS" if must_count == 0 else "FAIL",
        "findings": findings,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Static UI craft & accessibility auditor.")
    parser.add_argument("target", help="Directory or file to scan")
    args = parser.parse_args()

    if not os.path.exists(args.target):
        print(json.dumps({"error": f"Path not found: {args.target}"}, indent=2), file=sys.stderr)
        sys.exit(1)

    report = audit_files(collect_files(args.target))
    print(json.dumps(report, indent=2))
    sys.exit(0 if report["status"] == "PASS" else 1)


if __name__ == "__main__":
    main()
