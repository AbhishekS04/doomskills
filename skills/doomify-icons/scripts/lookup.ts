#!/usr/bin/env node
/**
 * 100% Offline Priority-Aware Icon Lookup CLI (Pure TypeScript, Zero Dependencies, Zero Network Calls).
 * Reads only the bundled local `../data/icons.json.gz` catalog.
 *
 * Usage:
 *   node scripts/lookup.ts icon <query...> [--tone duotone|outline|filled|light|animated|any] [--pack PACK] [--platform web|rn] [--rn-native-only] [--all-priorities] [--limit 5]
 *   node scripts/lookup.ts stats
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.normalize(path.join(SCRIPT_DIR, "..", "data"));

const ICON_SYNONYMS: Record<string, string[]> = {
  search: ["search", "magnifier", "magnifer", "magnifying-glass", "loupe"],
  chevron: ["chevron", "alt-arrow", "angle", "caret"],
  arrow: ["arrow", "alt-arrow", "angle"],
  mail: ["mail", "letter", "envelope", "inbox"],
  email: ["mail", "letter", "envelope"],
  settings: ["settings", "gear", "cog", "tuning", "sliders"],
  delete: ["trash", "trash-bin", "delete", "bin", "remove"],
  trash: ["trash", "trash-bin", "bin"],
  edit: ["pen", "pencil", "edit"],
  close: ["close", "x", "cross", "times"],
  menu: ["hamburger", "menu", "bars", "list"],
  filter: ["filter", "funnel", "tuning", "sliders"],
  chart: ["chart", "graph", "pie-chart", "bar-chart", "diagram"],
  analytics: ["chart", "graph", "diagram", "pulse"],
  ai: ["stars", "sparkle", "sparkles", "magic", "reasoning", "cpu", "atom"],
  sparkle: ["stars", "sparkle", "sparkles", "magic"],
  warning: ["danger", "warning", "alert", "exclamation"],
  error: ["close-circle", "danger", "alert", "error", "x-circle"],
  success: ["check-circle", "check", "verified", "done"],
  loading: ["spinner", "loader", "refresh", "queued", "working"],
  spinner: ["spinner", "loader", "refresh", "restart"],
  user: ["user", "person", "profile", "account"],
  users: ["users", "group", "team", "people"],
  chat: ["chat", "message", "comment", "dialog"],
  message: ["chat", "message", "letter"],
  notification: ["bell", "notification"],
  lock: ["lock", "keyhole", "shield", "security"],
  unlock: ["unlock", "lock-unlocked"],
  calendar: ["calendar", "date"],
  clock: ["clock", "time", "history", "alarm"],
  folder: ["folder", "directory"],
  file: ["document", "file", "page", "note"],
  document: ["document", "file", "notes"],
  code: ["code", "brackets", "programming", "terminal"],
  terminal: ["terminal", "command", "programming", "console"],
  copy: ["copy", "clipboard", "duplicate"],
  download: ["download", "cloud-download"],
  upload: ["upload", "cloud-upload"],
  share: ["share", "forward", "export"],
  link: ["link", "chain", "hyperlink"],
  external: ["arrow-right-up", "arrow-up-right", "external", "square-top-down"],
  sun: ["sun", "light-mode", "brightness"],
  moon: ["moon", "dark-mode", "night"],
  eye: ["eye", "visibility", "view"],
  home: ["home", "house"],
  dashboard: ["widget", "dashboard", "grid", "layout"],
  wallet: ["wallet", "card", "money", "bill"],
  card: ["card", "credit-card", "wallet"],
  cart: ["cart", "bag", "shopping"],
  plus: ["plus", "add", "add-circle"],
  minus: ["minus", "remove", "minus-circle"],
  send: ["send", "plain", "paper-plane"],
  bookmark: ["bookmark", "save"],
  heart: ["heart", "like", "favorite"],
  star: ["star", "rating", "favorite"],
  more: ["menu-dots", "dots", "more", "ellipsis"],
  refresh: ["refresh", "restart", "sync", "regenerate"],
  phone: ["phone", "call"],
  globe: ["global", "globe", "earth", "world"],
  database: ["database", "server", "storage"],
  cloud: ["cloud", "server"],
  key: ["key", "password", "token"],
  shield: ["shield", "verified", "security"],
  image: ["gallery", "image", "photo", "picture"],
  video: ["video", "camera", "play"],
  play: ["play", "resume"],
  pause: ["pause", "stop"],
  attach: ["paperclip", "attach", "clip"],
  tag: ["tag", "label", "price"],
  receipt: ["bill", "receipt", "invoice"],
};

const TONE_PATTERNS: Record<string, string[]> = {
  duotone: ["duotone", "bold-duotone", "line-duotone"],
  outline: ["outline", "linear", "basic", "regular", "broken"],
  filled: ["bold", "filled", "solid"],
  light: ["linear", "outline", "light", "thin"],
  animated: ["animated"],
};

function loadIconsCatalog(): any | null {
  const gzPath = path.join(DATA_DIR, "icons.json.gz");
  if (fs.existsSync(gzPath)) {
    return JSON.parse(zlib.gunzipSync(fs.readFileSync(gzPath), { maxOutputLength: 32 * 1024 * 1024 }).toString("utf8"));
  }
  const rawPath = path.join(DATA_DIR, "icons.json");
  if (fs.existsSync(rawPath)) {
    return JSON.parse(fs.readFileSync(rawPath, "utf8"));
  }
  return null;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function stripSolarWeightSuffix(slug: string): [string, string] {
  for (const suffix of ["-bold-duotone", "-line-duotone", "-outline", "-linear", "-broken", "-bold"]) {
    if (slug.endsWith(suffix)) return [slug.slice(0, -suffix.length), suffix.slice(1)];
  }
  return [slug, ""];
}

function expandIconTerms(query: string): string[] {
  const qNorm = query.toLowerCase().trim();
  const qTokens = tokenize(qNorm);
  const terms: string[] = [];
  if (qNorm) terms.push(qTokens.join("-"));
  if (ICON_SYNONYMS[qNorm]) terms.push(...ICON_SYNONYMS[qNorm]);
  else if (qTokens.length === 1 && ICON_SYNONYMS[qTokens[0]]) terms.push(...ICON_SYNONYMS[qTokens[0]]);
  return [...new Set(terms.filter(Boolean))];
}

function toneMatchesIcon(libId: string, pack: any, iconSlug: string, tone: string): [boolean, string] {
  if (tone === "any") {
    const [, suf] = stripSolarWeightSuffix(iconSlug);
    return [true, suf || (pack.weights?.[0] || "")];
  }
  const wanted = TONE_PATTERNS[tone] || [tone];
  if (libId === "d2studio-icons" && pack.pack === "solar") {
    const [, suf] = stripSolarWeightSuffix(iconSlug);
    if (tone === "duotone") return [suf === "line-duotone" || suf === "bold-duotone", suf];
    if (tone === "outline") return [suf === "linear" || suf === "outline" || suf === "broken", suf];
    if (tone === "filled") return [suf === "bold", suf];
    if (tone === "light") return [suf === "linear" || suf === "outline", suf];
    return [false, suf];
  }
  const packWeights: string[] = (pack.weights || []).map((w: string) => w.toLowerCase());
  const packName = String(pack.pack || "").toLowerCase();
  for (const w of wanted) {
    if (w === packName || packWeights.some((pw) => pw.includes(w))) {
      return [true, packName || (pack.weights || []).join(",")];
    }
  }
  return [false, packName];
}

function scoreIconSlug(libId: string, packName: string, iconSlug: string, qTokens: string[], expanded: string[]): number {
  const baseSlug = libId === "d2studio-icons" && packName === "solar" ? stripSolarWeightSuffix(iconSlug)[0] : iconSlug.toLowerCase();
  const baseTokens = new Set(tokenize(baseSlug));
  const qJoined = qTokens.join("-");

  if (baseSlug === qJoined) return 100;
  for (let i = 0; i < expanded.length; i++) {
    if (baseSlug === expanded[i]) return 95 - Math.min(i, 5);
  }
  if (qTokens.length >= 2) {
    const hit = qTokens.filter((qt) => baseTokens.has(qt) || (qt.length >= 4 && [...baseTokens].some((bt) => bt.startsWith(qt)))).length;
    if (hit === qTokens.length) return 85 - Math.max(0, baseTokens.size - qTokens.length) * 3;
    if (qTokens.length === 2) {
      for (const term of expanded.slice(1)) {
        const tt = tokenize(term);
        if (tt.length && tt.every((t) => baseTokens.has(t))) return 72;
      }
    }
    return 0;
  }
  for (let idx = 0; idx < expanded.length; idx++) {
    const term = expanded[idx];
    const tTokens = tokenize(term);
    if (!tTokens.length) continue;
    if (tTokens.every((t) => baseTokens.has(t))) {
      const penalty = Math.max(0, baseTokens.size - tTokens.length) * 4;
      return Math.max(50, 82 - idx * 2 - penalty);
    }
    if (term.length >= 4 && baseSlug.startsWith(term)) return Math.max(45, 74 - idx * 2);
  }
  return 0;
}

function parseCli(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  const boolFlags = new Set(["rn-native-only", "all-priorities", "help", "h"]);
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

function cmdIcon(queries: string[], flags: Record<string, string>) {
  const data = loadIconsCatalog();
  if (!data) return { error: `icons.json.gz not found in ${DATA_DIR}` };

  const tone = flags.tone || "any";
  const packFilter = flags.pack?.toLowerCase() || null;
  const platform = flags.platform || "web";
  const rnNativeOnly = flags["rn-native-only"] === "true";
  const allPriorities = flags["all-priorities"] === "true";
  const limit = Number(flags.limit || 5);

  const libraries = [...(data.libraries || [])].sort((a, b) => Number(a.priority ?? 99) - Number(b.priority ?? 99));
  const results = [];

  for (const query of queries) {
    const qTokens = tokenize(query);
    const expanded = expandIconTerms(query);
    const perLibHits: any[] = [];

    for (const lib of libraries) {
      const libId = lib.id;
      if (platform === "rn" && rnNativeOnly && !lib.supports_rn) continue;

      const bestInLib: Array<[number, number, string, string, string]> = [];
      const fallbackInLib: Array<[number, number, string, string, string]> = [];

      for (const pack of lib.packs || []) {
        const packName = String(pack.pack || "");
        if (packFilter && packName.toLowerCase() !== packFilter) continue;

        let packPenalty = 0;
        if (libId === "d2studio-icons" && !packFilter) {
          if ((packName === "pixelarticons" || packName === "sticker") && !qTokens.includes(packName)) packPenalty = 20;
          else if (packName === "vadivam") packPenalty = 8;
        }

        for (const slug of pack.icons || []) {
          const rawSc = scoreIconSlug(libId, packName, slug, qTokens, expanded);
          if (rawSc < 45) continue;
          const [tOk, detectedWeight] = toneMatchesIcon(libId, pack, slug, tone);
          const weightBonus = detectedWeight === "line-duotone" || detectedWeight === "linear" || detectedWeight === "outline" ? 2 : 0;
          const row: [number, number, string, string, string] = [rawSc - packPenalty + weightBonus, rawSc, packName, slug, detectedWeight];
          if (tone === "any" || tOk) bestInLib.push(row);
          else if (lib.priority > 1) fallbackInLib.push(row);
        }
      }

      const chosen = bestInLib.length ? bestInLib : fallbackInLib;
      const needsHarmonize = bestInLib.length === 0 && fallbackInLib.length > 0 && tone !== "any";
      if (chosen.length) {
        chosen.sort((a, b) => b[0] - a[0] || a[3].length - b[3].length || a[3].localeCompare(b[3]));
        const seen = new Set<string>();
        const matches = [];
        for (const [, rawSc, pk, sl, wt] of chosen) {
          const key = `${pk}:${sl}`;
          if (seen.has(key)) continue;
          seen.add(key);
          matches.push({ pack: pk, icon: sl, weight: wt, score: Math.round(rawSc * 10) / 10 });
          if (matches.length >= limit) break;
        }
        const hitObj: any = {
          priority: lib.priority,
          library: libId,
          name: lib.name,
          url: lib.url,
          packages: lib.packages || {},
          supports_rn: Boolean(lib.supports_rn),
          matches,
        };
        if (needsHarmonize) {
          hitObj.harmonize_required = `Fallback library lacks native '${tone}'; harmonize stroke/opacity inside <AppIcon> to match Priority 1.`;
        }
        perLibHits.push(hitObj);
        if (!allPriorities) break;
      }
    }

    if (perLibHits.length) {
      const entry: any = {
        query,
        status: "FOUND",
        tone_filter: tone,
        resolved_priority: perLibHits[0].priority,
        resolved_library: perLibHits[0].library,
        hits: perLibHits,
      };
      if (platform === "rn" && !perLibHits[0].supports_rn) {
        entry.rn_note = "Resolved library has no native RN package; import static SVG via react-native-svg or re-run with --rn-native-only.";
      }
      results.push(entry);
    } else {
      results.push({
        query,
        status: "NOT_FOUND",
        tone_filter: tone,
        searched_priorities: libraries.map((l) => `P${l.priority}:${l.id}`),
        action: "STOP AND ESCALATE TO USER — do NOT silently substitute an unrelated icon or emoji.",
      });
    }
  }
  return { platform, offline: true, results };
}

function cmdStats() {
  const data = loadIconsCatalog();
  if (!data) return { error: `icons.json.gz not found in ${DATA_DIR}` };
  const libs = (data.libraries || []).map((l: any) => ({
    priority: l.priority,
    id: l.id,
    packs: (l.packs || []).length,
    icon_count: (l.packs || []).reduce((acc: number, p: any) => acc + (p.icons || []).length, 0),
  }));
  return {
    offline: true,
    scraped_at: data.scraped_at,
    total_icons: libs.reduce((a: number, b: any) => a + b.icon_count, 0),
    libraries: libs,
  };
}

function main(): void {
  const [, , sub, ...rest] = process.argv;
  if (!sub || sub === "-h" || sub === "--help") {
    console.log(`Usage: node scripts/lookup.ts <command> [args]
Commands:
  icon <query...> [--tone duotone|outline|filled|light|animated|any] [--pack PACK] [--platform web|rn] [--rn-native-only] [--all-priorities] [--limit 5]
  stats`);
    process.exit(0);
  }
  const { positional, flags } = parseCli(rest);
  if (sub === "icon") console.log(JSON.stringify(cmdIcon(positional, flags), null, 2));
  else if (sub === "stats") console.log(JSON.stringify(cmdStats(), null, 2));
  else {
    console.error(JSON.stringify({ error: `Unknown subcommand: ${sub}` }, null, 2));
    process.exit(1);
  }
}

main();
