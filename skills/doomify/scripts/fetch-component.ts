#!/usr/bin/env node
/**
 * 1-Command Component Registry Fetcher & Auto-Retokenizer (Pure TypeScript, Zero Dependencies).
 * Pulls live shadcn-compatible registry JSON from Great UI, Rare UI, Vengeance UI, Magic UI,
 * SmoothUI, BeUI, Bklit Charts, Dotmatrix, etc., writes files into the project, fixes `@/lib/utils`,
 * remaps raw neutral/zinc/slate Tailwind utilities to `--semantic-*` tokens, and flags any leaked
 * `lucide-react` / `@heroicons` imports with exact Priority 1-5 `<AppIcon>` lookup commands.
 *
 * Usage:
 *   node scripts/fetch-component.ts --library magicui --slug progressive-blur [--out src/components/magicui] [--raw]
 *   node scripts/fetch-component.ts https://www.great-ui.com/r/blur-fade-theme-transition.json [--out src/components/great-ui]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.normalize(path.join(SCRIPT_DIR, "..", "data"));

// Safe semantic retokenization rules for raw copy-in registry defaults
const RETOKENIZE_RULES: Array<[RegExp, string]> = [
  [/\bbg-white\b(?!\/)/g, "bg-[var(--semantic-bg-surface)]"],
  [/\bdark:bg-(?:neutral|zinc|slate|gray)-950\b/g, "dark:bg-[var(--semantic-bg-canvas)]"],
  [/\bdark:bg-(?:neutral|zinc|slate|gray)-900\b/g, "dark:bg-[var(--semantic-bg-surface)]"],
  [/\bbg-(?:neutral|zinc|slate|gray)-950\b/g, "bg-[var(--semantic-bg-canvas)]"],
  [/\bbg-(?:neutral|zinc|slate|gray)-50\b/g, "bg-[var(--semantic-bg-subtle)]"],
  [/\bbg-(?:neutral|zinc|slate|gray)-100\b/g, "bg-[var(--semantic-bg-subtle)]"],
  [/\btext-(?:black|(?:neutral|zinc|slate|gray)-900|(?:neutral|zinc|slate|gray)-950)\b/g, "text-[var(--semantic-text-primary)]"],
  [/\bdark:text-(?:white|(?:neutral|zinc|slate|gray)-50|(?:neutral|zinc|slate|gray)-100)\b/g, "dark:text-[var(--semantic-text-primary)]"],
  [/\btext-(?:neutral|zinc|slate|gray)-(?:500|600)\b/g, "text-[var(--semantic-text-secondary)]"],
  [/\bdark:text-(?:neutral|zinc|slate|gray)-400\b/g, "dark:text-[var(--semantic-text-secondary)]"],
  [/\bborder-(?:neutral|zinc|slate|gray)-(?:200|300)\b/g, "border-[var(--semantic-border-subtle)]"],
  [/\bdark:border-(?:neutral|zinc|slate|gray)-(?:700|800)\b/g, "dark:border-[var(--semantic-border-subtle)]"],
  [/\bborder-1\.5\b/g, "border-[1.5px]"],
];

function parseCli(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  const boolFlags = new Set(["raw", "dry-run", "help", "h"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (boolFlags.has(key)) flags[key] = "true";
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) flags[key] = argv[++i];
      else flags[key] = "true";
    } else if (a === "-h") flags.help = "true";
    else positional.push(a);
  }
  return { positional, flags };
}

function resolveFromCatalog(library: string, slug: string): { registryUrl: string; docsUrl: string | null; name: string } | null {
  const gzPath = path.join(DATA_DIR, "components-web.json.gz");
  if (!fs.existsSync(gzPath)) return null;
  const ds = JSON.parse(zlib.gunzipSync(fs.readFileSync(gzPath), { maxOutputLength: 32 * 1024 * 1024 }).toString("utf8"));
  const hit = (ds.components || []).find(
    (c: any) => String(c.library).toLowerCase() === library.toLowerCase() && String(c.slug).toLowerCase() === slug.toLowerCase()
  );
  if (!hit) return null;

  const cmd = String(hit.install_cmd || "");
  const urlMatch = cmd.match(/https?:\/\/[^\s"']+\.json/i);
  let registryUrl = urlMatch ? urlMatch[0] : "";

  if (!registryUrl) {
    // Derive known registry patterns cleanly
    const map: Record<string, string> = {
      magicui: `https://magicui.design/r/${slug}.json`,
      vengeanceui: `https://www.vengenceui.com/r/${slug}.json`,
      "great-ui": `https://www.great-ui.com/r/${slug}.json`,
      rareui: `https://www.rareui.com/r/${slug}.json`,
      smoothui: `https://smoothui.dev/r/${slug}.json`,
      beui: `https://beui.dev/r/${slug}.json`,
      "obsidian-ui": `https://www.obsidianui.dev/r/${slug}.json`,
      "unlumen-ui": `https://ui.unlumen.com/r/${slug}.json`,
      componentry: `https://componentry.dev/r/${slug}.json`,
      "bklit-charts": `https://bklit.com/r/${slug}.json`,
      dotmatrix: `https://dotmatrix.zzzzshawn.cloud/r/${slug}.json`,
    };
    registryUrl = map[library.toLowerCase()] || "";
  }
  if (!registryUrl) return null;
  return { registryUrl, docsUrl: hit.url || null, name: hit.name || slug };
}

function detectCnImport(outDir: string): string {
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, "src", "lib", "cn.ts"),
    path.join(cwd, "src", "lib", "utils.ts"),
    path.join(cwd, "lib", "utils.ts"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      let rel = path.relative(outDir, c).replace(/\\/g, "/").replace(/\.(ts|tsx|js)$/, "");
      if (!rel.startsWith(".")) rel = "./" + rel;
      return rel;
    }
  }
  return "@/lib/utils";
}

function retokenizeSource(code: string, cnImport: string, sourceHeader: string, raw: boolean): {
  transformed: string;
  retokenizedCount: number;
  leakedIcons: string[];
  rawHexHits: string[];
} {
  let out = code;
  let retokenizedCount = 0;

  // Always normalize @/lib/utils when a local relative cn/utils exists
  if (cnImport !== "@/lib/utils") {
    out = out.replace(/from\s+["']@\/lib\/utils["']/g, `from "${cnImport}"`);
  }

  // Normalize framer-motion -> motion/react if project uses `motion`
  const pkgPath = path.join(process.cwd(), "package.json");
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (deps.motion && !deps["framer-motion"]) {
        out = out.replace(/from\s+["']framer-motion["']/g, 'from "motion/react"');
      }
    } catch {}
  }

  if (!raw) {
    for (const [re, replacement] of RETOKENIZE_RULES) {
      const matches = out.match(re);
      if (matches) {
        retokenizedCount += matches.length;
        out = out.replace(re, replacement);
      }
    }
  }

  // Detect leaked third-party icon imports
  const leakedIcons: string[] = [];
  const iconImportRe = /import\s+\{([^}]+)\}\s+from\s+["'](?:lucide-react|@heroicons\/react[^"']*|@tabler\/icons-react)["']/g;
  for (const m of out.matchAll(iconImportRe)) {
    const names = m[1].split(",").map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean);
    leakedIcons.push(...names);
  }

  const rawHexHits = [...new Set(out.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [])];

  if (!out.startsWith("// Source:")) {
    out = `${sourceHeader}\n${out}`;
  }

  return { transformed: out, retokenizedCount, leakedIcons, rawHexHits };
}

const ALLOWED_REGISTRY_HOSTS = new Set([
  "magicui.design",
  "www.vengenceui.com",
  "vengenceui.com",
  "www.great-ui.com",
  "great-ui.com",
  "www.rareui.com",
  "rareui.com",
  "smoothui.dev",
  "beui.dev",
  "www.obsidianui.dev",
  "obsidianui.dev",
  "ui.unlumen.com",
  "componentry.dev",
  "bklit.com",
  "dotmatrix.zzzzshawn.cloud",
  "registry.watermelon.sh",
  "ui.watermelon.sh",
  "easyui.site",
  "uiarc.dev",
  "reactbits.dev",
  "opensourceui.in",
  "transitions.dev",
  "www.toggle.supply",
  "toggle.supply",
  "raw.githubusercontent.com",
]);

function validateRegistryUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid registry URL: ${rawUrl}`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`Only https:// registry URLs are permitted (got "${parsed.protocol}")`);
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_REGISTRY_HOSTS.has(host)) {
    throw new Error(`Refusing untrusted registry host "${host}". Only allowlisted catalog registry domains are permitted.`);
  }
  return parsed;
}

const ALLOWED_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".json"]);

function safeDestPath(outDir: string, candidateName: string): string {
  const baseName = path.basename(candidateName).replace(/[^a-zA-Z0-9._-]/g, "_");
  const ext = path.extname(baseName).toLowerCase();
  if (!baseName || baseName === "." || baseName === ".." || !ALLOWED_EXTS.has(ext)) {
    throw new Error(`Refusing unsafe registry file name: ${candidateName}`);
  }
  const resolvedOut = path.resolve(outDir);
  const dest = path.resolve(resolvedOut, baseName);
  if (!dest.startsWith(resolvedOut + path.sep)) {
    throw new Error(`Path traversal rejected for: ${candidateName}`);
  }
  return dest;
}

async function main(): Promise<void> {
  const { positional, flags } = parseCli(process.argv.slice(2));
  if (flags.help || (positional.length === 0 && !flags.library)) {
    console.log(`Usage:
  node scripts/fetch-component.ts --library <id> --slug <slug> [--out src/components/<lib>] [--raw] [--dry-run]
  node scripts/fetch-component.ts <registry-json-url> [--out src/components/pulled] [--raw] [--dry-run]`);
    process.exit(0);
  }

  let registryUrl = positional[0] || "";
  let docsUrl: string | null = null;
  let libName = flags.library || "pulled";
  let compName = flags.slug || "";

  if (flags.library && flags.slug) {
    const resolved = resolveFromCatalog(flags.library, flags.slug);
    if (!resolved) {
      console.error(JSON.stringify({
        error: `Could not resolve ${flags.library}/${flags.slug} in catalog`,
        hint: `Search first with: node scripts/lookup.ts component "${flags.slug}"`,
      }, null, 2));
      process.exit(1);
    }
    registryUrl = resolved.registryUrl;
    docsUrl = resolved.docsUrl;
    compName = resolved.name;
  }

  try {
    validateRegistryUrl(registryUrl);
  } catch (err: any) {
    console.error(JSON.stringify({ error: err.message }));
    process.exit(1);
  }

  const res = await fetch(registryUrl, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) {
    console.error(JSON.stringify({ error: `Registry fetch failed: HTTP ${res.status}`, url: registryUrl }, null, 2));
    process.exit(1);
  }
  const json = (await res.json()) as any;
  const files: Array<{ path?: string; target?: string; content?: string }> = json.files || [];
  if (!files.length) {
    console.error(JSON.stringify({ error: "Registry JSON returned no files[]", url: registryUrl }, null, 2));
    process.exit(1);
  }

  const outDir = path.resolve(flags.out || path.join("src", "components", libName));
  const cnImport = flags["cn-import"] || detectCnImport(outDir);
  const raw = flags.raw === "true";
  const dryRun = flags["dry-run"] === "true";
  const header = `// Source: ${libName} (${compName || json.name || "component"}) — ${docsUrl || registryUrl}`;

  if (!dryRun) fs.mkdirSync(outDir, { recursive: true });

  const written: any[] = [];
  const allLeakedIcons = new Set<string>();
  const allRawHex = new Set<string>();

  for (const f of files) {
    if (!f.content) continue;
    const dest = safeDestPath(outDir, f.target || f.path || `${json.name || "component"}.tsx`);
    const { transformed, retokenizedCount, leakedIcons, rawHexHits } = retokenizeSource(f.content, cnImport, header, raw);
    for (const ic of leakedIcons) allLeakedIcons.add(ic);
    for (const hx of rawHexHits) allRawHex.add(hx);
    if (!dryRun) fs.writeFileSync(dest, transformed, "utf8");
    written.push({ file: dest, retokenized_classes: retokenizedCount, leaked_icons: leakedIcons, remaining_hex: rawHexHits });
  }

  const deps: string[] = json.dependencies || [];
  const regDeps: string[] = json.registryDependencies || [];
  const leakedList = [...allLeakedIcons];

  console.log(JSON.stringify({
    status: "OK",
    dry_run: dryRun,
    registry_url: registryUrl,
    docs_url: docsUrl,
    cn_import_used: cnImport,
    written_files: written,
    install_dependencies_cmd: deps.length ? `npm install ${deps.join(" ")}` : null,
    registry_dependencies: regDeps,
    next_actions: [
      ...(deps.length ? [`Install dependencies: npm install ${deps.join(" ")}`] : []),
      ...(leakedList.length
        ? [`Replace leaked third-party icons (${leakedList.join(", ")}) with Priority 1-5 <AppIcon>: node scripts/lookup.ts icon ${leakedList.map((n) => JSON.stringify(n.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase())).join(" ")}`]
        : []),
      ...(allRawHex.size
        ? [`Inspect remaining hex literals (${[...allRawHex].join(", ")}) and bind to semantic tokens.`]
        : []),
    ],
  }, null, 2));
}

main();
