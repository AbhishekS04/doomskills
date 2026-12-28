#!/usr/bin/env node
/**
 * Static UI Craft, Accessibility & Bundle-Splitting Auditor (Pure TypeScript, Zero Dependencies).
 * Run natively with Node 22.6+ / Node 26+:
 *   node scripts/audit-ui-code.ts <target_dir_or_file> [--dist dist] [--max-chunk-kb 250]
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const CODE_EXTS = new Set([".tsx", ".jsx", ".ts", ".js", ".css", ".scss", ".vue", ".svelte", ".html"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".expo", "coverage"]);
const ALLOWED_Z = new Set([0, 100, 200, 300, 400, 500, 600, -1, 1]);

const RE_HEX = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/;
const RE_OUTLINE_NONE = /(outline\s*:\s*none|outline\s*:\s*0\b|focus:outline-none)/;
const RE_CLAMP = /clamp\(([^)]+)\)/g;
const RE_LAYOUT_TRANSITION = /transition(?:-property)?\s*:\s*[^;]*\b(width|height|top|left|right|bottom|margin|padding)\b/;
const RE_Z_INDEX = /(?:z-index\s*:\s*|zIndex\s*:\s*|z-\[)(-?\d+)/g;
const RE_EMOJI_SLOP = /[\u{1F680}\u{2728}\u{1F525}\u{1F4A1}\u{2705}\u{1F4B8}]/u;
const RE_LUCIDE_IMPORT = /from\s+["'](?:lucide-react|@heroicons\/react|@tabler\/icons-react)["']/;
const RE_EAGER_HEAVY = /^import\s+.+\s+from\s+["']([^"']*(?:Moodboard|moodboard|recharts|three|@react-three|echarts|chart\.js)[^"']*)["']/;
const RE_TW4_BAD_BORDER = /\bborder-1\.5\b/;

interface Finding {
  rule: string;
  severity: "MUST" | "SHOULD" | "AVOID";
  file: string;
  line: number;
  detail: string;
}

function isTokenFile(filePath: string): boolean {
  const norm = filePath.replace(/\\/g, "/").toLowerCase();
  const base = path.basename(norm);
  return norm.includes("/tokens/") || base.includes("token") || base.includes("theme");
}

function collectFiles(target: string): string[] {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  const files: string[] = [];
  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
      } else if (CODE_EXTS.has(path.extname(entry.name).toLowerCase())) {
        files.push(path.join(dir, entry.name));
      }
    }
  }
  walk(target);
  return files.sort();
}

function auditDistChunks(distDir: string, maxChunkKb: number): { findings: Finding[]; chunks: Array<{ file: string; raw_kb: number; gzip_kb: number }> } {
  const findings: Finding[] = [];
  const chunks: Array<{ file: string; raw_kb: number; gzip_kb: number }> = [];
  const assetsDir = fs.existsSync(path.join(distDir, "assets")) ? path.join(distDir, "assets") : distDir;
  if (!fs.existsSync(assetsDir)) return { findings, chunks };

  for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".js")) continue;
    const full = path.join(assetsDir, entry.name);
    const buf = fs.readFileSync(full);
    const rawKb = Math.round((buf.length / 1024) * 10) / 10;
    const gzipKb = Math.round((zlib.gzipSync(buf).length / 1024) * 10) / 10;
    chunks.push({ file: entry.name, raw_kb: rawKb, gzip_kb: gzipKb });
    if (gzipKb > maxChunkKb) {
      findings.push({
        rule: "bundle-chunk-budget",
        severity: "SHOULD",
        file: full,
        line: 0,
        detail: `JS chunk ${entry.name} is ${gzipKb} KB gzipped (raw ${rawKb} KB), exceeding ${maxChunkKb} KB budget — lazy-split /moodboard, modals, or heavy charts with React.lazy().`,
      });
    }
  }
  chunks.sort((a, b) => b.gzip_kb - a.gzip_kb);
  return { findings, chunks };
}

function auditFiles(files: string[], distDir: string | null, maxChunkKb: number) {
  const findings: Finding[] = [];
  let sawAnimation = false;
  let sawReducedMotion = false;

  for (const filePath of files) {
    let content = "";
    try {
      content = fs.readFileSync(filePath, "utf8");
    } catch {
      continue;
    }

    if (content.includes("prefers-reduced-motion") || content.includes("isReduceMotionEnabled")) {
      sawReducedMotion = true;
    }
    if (["@keyframes", "transition:", "withSpring", "withTiming", "animate-"].some((k) => content.includes(k))) {
      sawAnimation = true;
    }

    const tokenFile = isTokenFile(filePath);
    const isEntryFile = /(?:App|main|layout|index)\.(?:tsx|jsx|ts|js)$/.test(filePath);
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
      const lineno = idx + 1;
      const stripped = line.trim();
      if (stripped.startsWith("//") || stripped.startsWith("/*") || stripped.startsWith("*")) return;

      if (!tokenFile && RE_HEX.test(line)) {
        const cleaned = line.replace(/url\(#[^)]+\)|href=["']#[^"']+["']/g, "");
        if (RE_HEX.test(cleaned)) {
          findings.push({
            rule: "no-raw-hex",
            severity: "MUST",
            file: filePath,
            line: lineno,
            detail: "Hardcoded hex literal outside token/theme file; use semantic token.",
          });
        }
      }

      if (RE_OUTLINE_NONE.test(line) && !line.includes("focus-visible")) {
        findings.push({
          rule: "focus-visible-required",
          severity: "MUST",
          file: filePath,
          line: lineno,
          detail: "outline-none found without explicit focus-visible replacement on same rule.",
        });
      }

      for (const m of line.matchAll(RE_CLAMP)) {
        const inner = m[1];
        const parts = inner.split(",").map((p) => p.trim());
        if (parts.length === 3 && parts[1].includes("vw") && !parts[1].includes("rem")) {
          findings.push({
            rule: "clamp-zoom-safe",
            severity: "MUST",
            file: filePath,
            line: lineno,
            detail: `clamp(${inner}) middle value uses vw without rem (fails WCAG 1.4.4 zoom).`,
          });
        }
      }

      if (RE_LAYOUT_TRANSITION.test(line)) {
        findings.push({
          rule: "composited-motion-only",
          severity: "MUST",
          file: filePath,
          line: lineno,
          detail: "Layout-triggering CSS transition detected; animate transform/opacity instead.",
        });
      }

      for (const m of line.matchAll(RE_Z_INDEX)) {
        const zVal = parseInt(m[1], 10);
        if (!ALLOWED_Z.has(zVal)) {
          findings.push({
            rule: "semantic-z-index-ladder",
            severity: "MUST",
            file: filePath,
            line: lineno,
            detail: `Arbitrary z-index ${zVal}; use semantic ladder (0, 100, 200, 300, 400, 500, 600).`,
          });
        }
      }

      if (RE_LUCIDE_IMPORT.test(line)) {
        findings.push({
          rule: "icon-priority-compliance",
          severity: "MUST",
          file: filePath,
          line: lineno,
          detail: "Third-party Lucide/Heroicons/Tabler import leaked (likely from a copied registry snippet); replace with Priority 1-5 <AppIcon>.",
        });
      }

      if (RE_TW4_BAD_BORDER.test(line)) {
        findings.push({
          rule: "tailwind-v4-valid-border",
          severity: "MUST",
          file: filePath,
          line: lineno,
          detail: "`border-1.5` silently compiles to nothing in Tailwind v4; use `border-[1.5px]`.",
        });
      }

      if (isEntryFile && RE_EAGER_HEAVY.test(stripped)) {
        const match = stripped.match(RE_EAGER_HEAVY);
        findings.push({
          rule: "lazy-split-heavy-routes",
          severity: "SHOULD",
          file: filePath,
          line: lineno,
          detail: `Eager import of heavy/auxiliary module '${match?.[1]}' in entry file; prefer React.lazy() for /moodboard, charts, or 3D canvases.`,
        });
      }

      if (RE_EMOJI_SLOP.test(line)) {
        findings.push({
          rule: "no-emoji-ui-chrome",
          severity: "AVOID",
          file: filePath,
          line: lineno,
          detail: "Emoji UI chrome detected; replace with Priority 1-5 vector <AppIcon>.",
        });
      }
    });
  }

  if (sawAnimation && !sawReducedMotion) {
    findings.push({
      rule: "reduced-motion-guard",
      severity: "MUST",
      file: "<project>",
      line: 0,
      detail: "Animations detected but no `prefers-reduced-motion` or `isReduceMotionEnabled` guard found.",
    });
  }

  let chunks: Array<{ file: string; raw_kb: number; gzip_kb: number }> = [];
  if (distDir) {
    const distAudit = auditDistChunks(distDir, maxChunkKb);
    findings.push(...distAudit.findings);
    chunks = distAudit.chunks;
  }

  const mustCount = findings.filter((f) => f.severity === "MUST").length;
  const shouldCount = findings.filter((f) => f.severity === "SHOULD").length;

  return {
    files_scanned: files.length,
    must_failures: mustCount,
    should_warnings: shouldCount,
    total_findings: findings.length,
    status: mustCount === 0 ? "PASS" : "FAIL",
    ...(chunks.length > 0 ? { bundle_chunks: chunks } : {}),
    findings,
  };
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    console.log("Usage: node scripts/audit-ui-code.ts <target_dir_or_file> [--dist dist] [--max-chunk-kb 250]");
    process.exit(0);
  }

  let target = "";
  let distDir: string | null = null;
  let maxChunkKb = 250;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dist" && args[i + 1]) {
      distDir = args[++i];
    } else if (args[i] === "--max-chunk-kb" && args[i + 1]) {
      maxChunkKb = Number(args[++i]);
    } else if (!args[i].startsWith("--") && !target) {
      target = args[i];
    }
  }

  if (!target || !fs.existsSync(target)) {
    console.error(JSON.stringify({ error: `Path not found: ${target}` }, null, 2));
    process.exit(1);
  }

  // Auto-detect sibling dist/ folder when auditing src/ if --dist wasn't explicitly passed
  if (!distDir) {
    const candidate = path.join(path.dirname(path.resolve(target)), "dist");
    if (fs.existsSync(path.join(candidate, "assets"))) {
      distDir = candidate;
    }
  }

  const report = auditFiles(collectFiles(target), distDir, maxChunkKb);
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.status === "PASS" ? 0 : 1);
}

main();
