#!/usr/bin/env node
/**
 * Deterministic Priority-Aware Catalog Lookup CLI (Pure TypeScript, Zero Dependencies).
 * Run natively with Node 22.6+ / Node 26+: `node scripts/lookup.ts <subcommand> ...`
 *
 * Subcommands:
 *   component <query...>   [--platform web|rn|all] [--role auto|transitions|ui|charts|loaders] [--category CAT] [--tier free|pro|all] [--library ID] [--limit 5]
 *   icon <query...>        [--tone duotone|outline|filled|light|animated|any] [--pack PACK] [--platform web|rn] [--rn-native-only] [--all-priorities] [--limit 5]
 *   avatar [query]         [--pack PACK] [--limit 10]
 *   sticker <query...>     [--category CAT] [--limit 8]
 *   inspiration [query...] [--category all|galleries|reading|uncategorised] [--limit 8]
 *   font [query...]        [--band swiss|editorial|technical|expressive|saas|all] [--limit 6]
 *   brand <query...>       [--limit 5]  (queries live SVGL API https://api.svgl.app for official SVG brand logos)
 *   stats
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

// Component synonym expansion so natural prompts reliably surface top-priority libraries
const COMPONENT_SYNONYMS: Record<string, string[]> = {
  "theme-toggle": ["theme", "transition", "provider", "toggler", "switch", "dark"],
  "dark-mode": ["theme", "transition", "provider", "toggler"],
  navbar: ["navbar", "navigation", "nav", "header", "dock", "floating"],
  modal: ["modal", "dialog", "drawer", "sheet", "popup"],
  dialog: ["dialog", "modal", "drawer"],
  popover: ["popover", "tooltip", "dropdown", "menu"],
  tooltip: ["tooltip", "hover", "popover"],
  "command-palette": ["command", "kbar", "search", "palette", "menu"],
  toast: ["toast", "notification", "snackbar", "alert"],
  marquee: ["marquee", "ticker", "scroll", "infinite", "carousel"],
  carousel: ["carousel", "slider", "marquee", "deck", "stack"],
  accordion: ["accordion", "faq", "collapsible", "disclosure"],
  pricing: ["pricing", "plan", "tier", "card", "billing"],
  testimonial: ["testimonial", "testimonials", "review", "quote", "marquee"],
  hero: ["hero", "header", "banner", "landing"],
  bento: ["bento", "grid", "cards", "layout"],
  button: ["button", "cta", "liquid", "shimmer", "magnetic", "glow", "pill"],
  card: ["card", "spotlight", "tilt", "glow", "magic", "cursor", "hover"],
  text: ["text", "flip", "morph", "reveal", "blur", "typewriter", "kinetic", "split"],
  background: ["background", "orb", "shader", "grid", "beams", "aurora", "particles", "mesh"],
  blur: ["blur", "crossblur", "fade", "reveal", "progressive"],
  loader: ["loader", "dotmatrix", "spinner", "loading", "skeleton", "dots"],
};

const WEB_ROLE_PRIORITIES: Record<string, Record<string, number>> = {
  transitions: {
    "great-ui": 1,
    "transitions-dev": 2,
    smoothui: 3,
    magicui: 4,
    "toggle-supply": 5,
    rareui: 6,
    vengeanceui: 7,
    "obsidian-ui": 8,
    reactbits: 9,
    componentry: 10,
    opensourceui: 11,
    "watermelon-ui": 12,
    "unlumen-ui": 13,
    uiarc: 14,
    easyui: 15,
    beui: 16,
  },
  charts: {
    "bklit-charts": 1,
    "watermelon-ui": 2,
    uiarc: 3,
    rareui: 4,
    vengeanceui: 5,
    magicui: 6,
  },
  loaders: {
    dotmatrix: 1,
    rareui: 2,
    vengeanceui: 3,
    smoothui: 4,
    "great-ui": 5,
    magicui: 6,
    beui: 7,
  },
  ui: {
    rareui: 1,
    vengeanceui: 2,
    magicui: 3,
    "obsidian-ui": 4,
    reactbits: 5,
    componentry: 6,
    opensourceui: 7,
    smoothui: 8,
    "watermelon-ui": 9,
    "unlumen-ui": 10,
    uiarc: 11,
    easyui: 12,
    beui: 13,
    "toggle-supply": 14,
    "great-ui": 15,
    "transitions-dev": 16,
    "bklit-charts": 17,
    dotmatrix: 18,
  },
};

const TRANSITION_KEYWORDS = new Set([
  "transition", "transitions", "page", "theme", "wipe", "curtain",
  "cascade", "crossblur", "blur", "reveal", "fade", "route", "morph", "switch-theme",
]);
const CHART_KEYWORDS = new Set([
  "chart", "charts", "graph", "graphs", "area", "bar", "line", "pie",
  "candlestick", "sankey", "sparkline", "analytics", "donut", "radar", "heatmap",
]);
const LOADER_KEYWORDS = new Set([
  "loader", "loaders", "loading", "spinner", "dotmatrix", "matrix",
  "skeleton", "dots", "preloading", "preloader",
]);

const TONE_PATTERNS: Record<string, string[]> = {
  duotone: ["duotone", "bold-duotone", "line-duotone"],
  outline: ["outline", "linear", "basic", "regular", "broken"],
  filled: ["bold", "filled", "solid"],
  light: ["linear", "outline", "light", "thin"],
  animated: ["animated"],
};

const INSPIRATION_SYNONYMS: Record<string, string[]> = {
  portfolio: ["portfolio", "portfolios", "folios", "perfolios", "desengs", "personal"],
  hero: ["hero", "herogrids", "supahero", "sections"],
  nav: ["navbar", "navigation", "nav"],
  navbar: ["navbar", "navigation"],
  footer: ["footer", "footers"],
  dark: ["dark", "sombra", "dark-mode"],
  motion: ["motion", "60fps", "animation", "animations", "micro", "interactive", "hover"],
  animation: ["animation", "animations", "motion", "60fps", "hover"],
  micro: ["micro", "details", "spells", "hover", "tactile", "interaction"],
  saas: ["saas", "saaspo", "saasframe", "landing", "startup"],
  mobile: ["mobile", "mobbin", "ios", "app", "screenlane", "pttrns", "scrnshts"],
  glass: ["glass", "liquid", "glassmorphism"],
  minimal: ["minimal", "restrained", "clean", "simple"],
  typography: ["typography", "fonts", "font", "editorial", "reading"],
  background: ["background", "backgrounds", "wallpaper", "gradient"],
  backgrounds: ["background", "backgrounds"],
  cta: ["cta", "button", "banner", "converting"],
  ai: ["ai", "prompt", "prompts", "shape"],
  accessibility: ["inclusive", "accessible", "accessibility", "usability", "ux"],
};

function loadCatalog(filename: string): any | null {
  const gzPath = path.join(DATA_DIR, `${filename}.gz`);
  const rawPath = path.join(DATA_DIR, filename);
  if (fs.existsSync(gzPath)) {
    return JSON.parse(zlib.gunzipSync(fs.readFileSync(gzPath), { maxOutputLength: 32 * 1024 * 1024 }).toString("utf8"));
  }
  if (fs.existsSync(rawPath)) {
    return JSON.parse(fs.readFileSync(rawPath, "utf8"));
  }
  return null;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function detectWebRole(query: string, explicitRole: string): string {
  if (explicitRole && explicitRole !== "auto") return explicitRole;
  const tokens = tokenize(query);
  if (tokens.some((t) => CHART_KEYWORDS.has(t))) return "charts";
  if (tokens.some((t) => LOADER_KEYWORDS.has(t))) return "loaders";
  if (tokens.some((t) => TRANSITION_KEYWORDS.has(t))) return "transitions";
  return "ui";
}

function stripSolarWeightSuffix(slug: string): [string, string] {
  for (const suffix of ["-bold-duotone", "-line-duotone", "-outline", "-linear", "-broken", "-bold"]) {
    if (slug.endsWith(suffix)) {
      return [slug.slice(0, -suffix.length), suffix.slice(1)];
    }
  }
  return [slug, ""];
}

function expandComponentTerms(query: string, qTokens: string[]): string[] {
  const qSlug = qTokens.join("-");
  const extra = new Set<string>();
  if (COMPONENT_SYNONYMS[qSlug]) {
    for (const s of COMPONENT_SYNONYMS[qSlug]) extra.add(s);
  }
  for (const t of qTokens) {
    if (COMPONENT_SYNONYMS[t]) {
      for (const s of COMPONENT_SYNONYMS[t]) extra.add(s);
    }
  }
  for (const t of qTokens) extra.delete(t);
  return [...extra];
}

function scoreComponent(item: any, query: string, qTokens: string[], synTokens: string[]): number {
  const name = String(item.name || "").toLowerCase();
  const slug = String(item.slug || "").toLowerCase();
  const cat = String(item.category || "").toLowerCase();
  const tags: string[] = (item.tags || []).map((t: string) => t.toLowerCase());
  const desc = String(item.description || "").toLowerCase();
  const qNorm = query.toLowerCase().trim();
  const qSlug = qTokens.join("-");

  let score = 0;
  if (slug === qSlug || name === qNorm) score += 120;
  else if (qSlug && (slug.startsWith(qSlug) || name.includes(qNorm))) score += 80;
  else if (qSlug && slug.includes(qSlug)) score += 65;

  const nameTokens = new Set(tokenize(name));
  const slugTokens = new Set(tokenize(slug));
  const tagSet = new Set(tags);
  const tagTokens = new Set(tags.flatMap((tg) => tokenize(tg)));
  const descTokens = new Set(tokenize(desc));
  const combinedTokens = new Set([...slugTokens, ...tagTokens]);

  if (qTokens.length > 0) {
    let matched = 0;
    for (const qt of qTokens) {
      if (slugTokens.has(qt) || nameTokens.has(qt)) {
        score += 32;
        matched++;
      } else if (tagSet.has(qt) || tagTokens.has(qt)) {
        score += 22;
        matched++;
      } else if (qt === cat) {
        score += 18;
        matched++;
      } else if (qt.length >= 3 && [...combinedTokens].some((st) => st.startsWith(qt))) {
        score += 12;
        matched++;
      } else if (descTokens.has(qt)) {
        score += 6;
        matched++;
      }
    }
    if (matched === qTokens.length) score += 25;
    else if (matched === 0) {
      // Check synonym hits only if direct tokens missed
      let synHits = 0;
      for (const st of synTokens) {
        if (slugTokens.has(st) || nameTokens.has(st)) {
          score += 14;
          synHits++;
        } else if (tagTokens.has(st)) {
          score += 9;
          synHits++;
        }
      }
      if (synHits === 0) return 0;
    }
  }
  return score;
}

function parseCli(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  const boolFlags = new Set(["rn-native-only", "all-priorities", "help", "h"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (boolFlags.has(key)) {
        flags[key] = "true";
      } else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) {
        flags[key] = argv[++i];
      } else {
        flags[key] = "true";
      }
    } else if (a === "-h") {
      flags.help = "true";
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

function cmdComponent(queries: string[], flags: Record<string, string>) {
  const platform = flags.platform || "web";
  const tierFilter = flags.tier || "free";
  const roleFilter = flags.role || "auto";
  const category = flags.category?.toLowerCase() || null;
  const libraryFilter = flags.library?.toLowerCase() || null;
  const limit = Number(flags.limit || 5);

  const datasets: any[] = [];
  if (platform === "web" || platform === "all") {
    const d = loadCatalog("components-web.json");
    if (d) datasets.push(d);
  }
  if (platform === "rn" || platform === "all") {
    const d = loadCatalog("components-rn.json");
    if (d) datasets.push(d);
  }
  if (datasets.length === 0) return { error: `Component catalogs not found in ${DATA_DIR}` };

  const libMeta: Record<string, any> = {};
  const allItems: any[] = [];
  for (const ds of datasets) {
    for (const lib of ds.libraries || []) libMeta[lib.id] = lib;
    for (const item of ds.components || []) {
      if (category && String(item.category || "").toLowerCase() !== category) continue;
      if (libraryFilter && String(item.library || "").toLowerCase() !== libraryFilter) continue;
      const tier = String(item.tier || "free").toLowerCase();
      if (tierFilter === "free" && tier === "pro") continue;
      if (tierFilter === "pro" && tier !== "pro") continue;
      allItems.push(item);
    }
  }

  const results = queries.map((query) => {
    const qTokens = tokenize(query);
    const qSet = new Set(qTokens);
    const synTokens = expandComponentTerms(query, qTokens);
    const isProgressiveBlur = qSet.has("progressive") && qSet.has("blur");
    const activeRole = platform === "web" || platform === "all" ? detectWebRole(query, roleFilter) : "rn";
    const roleMap = platform === "web" || platform === "all" ? WEB_ROLE_PRIORITIES[activeRole] || WEB_ROLE_PRIORITIES.ui : null;

    const scored: Array<[number, number, number, any]> = [];
    for (const item of allItems) {
      const rawSc = scoreComponent(item, query, qTokens, synTokens);
      if (rawSc >= 18) {
        const libId = item.library;
        let prio = roleMap ? (roleMap[libId] ?? Number(item.priority ?? 99)) : Number(item.priority ?? 99);
        let prioBonus = Math.max(0, (20 - prio) * 4);
        if (isProgressiveBlur && libId === "magicui" && item.slug === "progressive-blur") {
          prio = 1;
          prioBonus += 120;
        }
        scored.push([rawSc + prioBonus, rawSc, prio, item]);
      }
    }
    scored.sort((a, b) => b[0] - a[0] || a[2] - b[2] || String(a[3].slug).localeCompare(String(b[3].slug)));

    const matches = scored.slice(0, limit).map(([, rawSc, prio, item]) => ({
      library: item.library,
      priority: prio,
      role: activeRole,
      name: item.name,
      slug: item.slug,
      category: item.category,
      tier: item.tier || "free",
      platforms: item.platforms || [],
      description: item.description || "",
      install_cmd: item.install_cmd || libMeta[item.library]?.install_pattern || null,
      url: item.url || null,
      score: Math.round(rawSc * 10) / 10,
    }));

    return {
      query,
      detected_role: activeRole,
      match_count: scored.length,
      matches,
      note: matches.length ? null : "No matching components found for filters (try --tier all or broader term).",
    };
  });

  return { platform, tier_filter: tierFilter, role_filter: roleFilter, results };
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
    if (term.length >= 4 && baseSlug.startsWith(term)) {
      return Math.max(45, 74 - idx * 2);
    }
  }
  return 0;
}

function cmdIcon(queries: string[], flags: Record<string, string>) {
  const data = loadCatalog("icons.json");
  if (!data) return { error: `icons.json(.gz) not found in ${DATA_DIR}` };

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
  return { platform, results };
}

function cmdAvatar(queries: string[], flags: Record<string, string>) {
  const data = loadCatalog("avatars-stickers.json");
  if (!data?.avatars) return { error: `avatars-stickers.json(.gz) not found in ${DATA_DIR}` };
  const av = data.avatars;
  const packFilter = flags.pack?.toLowerCase() || null;
  const limit = Number(flags.limit || 10);
  const q = (queries[0] || "").toLowerCase().trim();

  let packs = av.packs || [];
  if (packFilter) packs = packs.filter((p: any) => String(p.name || "").toLowerCase() === packFilter);

  const matchedPacks = [];
  for (const p of packs) {
    const items: string[] = p.items || [];
    if (q) {
      const filtered = String(p.name || "").toLowerCase().includes(q)
        ? items.slice(0, limit)
        : items.filter((it) => it.toLowerCase().includes(q)).slice(0, limit);
      if (filtered.length) matchedPacks.push({ pack: p.name, total_in_pack: p.count ?? items.length, matches: filtered });
    } else {
      matchedPacks.push({ pack: p.name, total_in_pack: p.count ?? items.length, sample: items.slice(0, limit) });
    }
  }
  return {
    library: av.library,
    priority: av.priority,
    url: av.url,
    install_cmd: av.install_cmd,
    url_api: av.url_api,
    packs: matchedPacks,
  };
}

function cmdSticker(queries: string[], flags: Record<string, string>) {
  const data = loadCatalog("avatars-stickers.json");
  if (!data?.stickers) return { error: `avatars-stickers.json(.gz) not found in ${DATA_DIR}` };
  const st = data.stickers;
  const tagsMap: Record<string, string[]> = st.tags || {};
  const namesMap: Record<string, string> = st.names || {};
  const catFilter = flags.category?.toLowerCase() || null;
  const limit = Number(flags.limit || 8);

  const catMap: Record<string, string> = {};
  for (const [cat, slugs] of Object.entries<string[]>(st.categories || {})) {
    for (const sl of slugs) catMap[sl] = cat;
  }

  const results = queries.map((query) => {
    const qTokens = tokenize(query);
    const scored: Array<[number, string, string, string, string[]]> = [];
    for (const sl of st.items || []) {
      const cat = catMap[sl] || "";
      if (catFilter && cat.toLowerCase() !== catFilter) continue;
      const itemTags = (tagsMap[sl] || []).map((t) => t.toLowerCase());
      const itemName = (namesMap[sl] || sl).toLowerCase();
      const slugTokens = new Set([...tokenize(sl), ...tokenize(itemName)]);
      const tagTokens = new Set(itemTags.flatMap((tg) => tokenize(tg)));
      let sc = 0;
      for (const qt of qTokens) {
        if (slugTokens.has(qt)) sc += 40;
        else if (qt === cat.toLowerCase()) sc += 28;
        else if (tagTokens.has(qt) || itemTags.some((tg) => tg.includes(qt))) sc += 22;
      }
      if (sc > 0) scored.push([sc, sl, namesMap[sl] || sl, cat, tagsMap[sl] || []]);
    }
    scored.sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1]));
    return {
      query,
      matches: scored.slice(0, limit).map(([, sl, nm, cat, tgs]) => ({
        slug: sl,
        name: nm,
        category: cat,
        tags: tgs.slice(0, 5),
      })),
    };
  });

  return {
    library: st.library,
    priority: st.priority,
    url: st.url,
    install_cmd: st.install_cmd,
    available_categories: Object.keys(st.categories || {}).sort(),
    results,
  };
}

function cmdInspiration(queries: string[], flags: Record<string, string>) {
  const data = loadCatalog("inspirations.json");
  if (!data) return { error: `inspirations.json(.gz) not found in ${DATA_DIR}` };
  const catFilter = (flags.category || "all").toLowerCase();
  const limit = Number(flags.limit || 8);

  let items: any[] = data.items || [];
  if (catFilter !== "all") items = items.filter((it) => String(it.category || "").toLowerCase() === catFilter);

  if (queries.length === 0) {
    return {
      source: data.source,
      total_indexed: data.total ?? items.length,
      categories: data.categories || {},
      category_filter: catFilter,
      matches: items.slice(0, limit).map((it) => ({
        name: it.name,
        url: it.url,
        category: it.category,
        description: it.description || "",
      })),
    };
  }

  const results = queries.map((query) => {
    const qNorm = query.toLowerCase().trim();
    const qTokens = tokenize(qNorm);
    const expanded = new Set(qTokens);
    for (const qt of qTokens) {
      for (const s of INSPIRATION_SYNONYMS[qt] || []) expanded.add(s);
    }

    const scored: Array<[number, any]> = [];
    for (const it of items) {
      const name = String(it.name || "").toLowerCase();
      const slug = String(it.slug || "").toLowerCase();
      const desc = String(it.description || "").toLowerCase();
      const url = String(it.url || "").toLowerCase();
      const cat = String(it.category || "").toLowerCase();
      const nameTokens = new Set([...tokenize(name), ...tokenize(slug)]);
      const descTokens = new Set([...tokenize(desc), ...tokenize(url)]);
      const allToks = new Set([...nameTokens, ...descTokens]);

      let sc = 0;
      if (qNorm && (qNorm === name || qNorm === slug)) sc += 120;
      else if (qNorm && (name.includes(qNorm) || slug.includes(qNorm))) sc += 75;
      else if (qNorm && desc.includes(qNorm)) sc += 55;

      let directHits = 0;
      for (const qt of qTokens) {
        if (nameTokens.has(qt)) { sc += 36; directHits++; }
        else if (descTokens.has(qt)) { sc += 24; directHits++; }
        else if (qt === cat) { sc += 18; directHits++; }
        else if (qt.length >= 3 && [...allToks].some((t) => t.startsWith(qt))) { sc += 14; directHits++; }
      }
      for (const syn of expanded) {
        if (qTokens.includes(syn)) continue;
        if (nameTokens.has(syn)) sc += 16;
        else if (descTokens.has(syn)) sc += 10;
      }
      if (qTokens.length && directHits === qTokens.length) sc += 20;
      if (sc >= 14) scored.push([sc, it]);
    }
    scored.sort((a, b) => b[0] - a[0] || String(a[1].name).localeCompare(String(b[1].name)));
    return {
      query,
      match_count: scored.length,
      matches: scored.slice(0, limit).map(([sc, it]) => ({
        name: it.name,
        url: it.url,
        category: it.category,
        description: it.description || "",
        score: Math.round(sc * 10) / 10,
      })),
    };
  });

  return {
    source: data.source,
    total_indexed: data.total ?? (data.items || []).length,
    categories: data.categories || {},
    category_filter: catFilter,
    results,
  };
}

function cmdFont(queries: string[], flags: Record<string, string>) {
  const data = loadCatalog("fonts.json");
  if (!data) return { error: `fonts.json(.gz) not found in ${DATA_DIR}` };
  const bandFilter = (flags.band || "all").toLowerCase();
  const limit = Number(flags.limit || 6);

  let pairings: any[] = data.pairings || [];
  if (bandFilter !== "all") {
    pairings = pairings.filter((p) => String(p.band || "").toLowerCase() === bandFilter);
  }

  if (queries.length === 0) {
    return { total_pairings: (data.pairings || []).length, band_filter: bandFilter, matches: pairings.slice(0, limit) };
  }

  const results = queries.map((query) => {
    const qTokens = tokenize(query);
    const scored: Array<[number, any]> = [];
    for (const p of pairings) {
      const hay = [
        p.id, p.name, p.band, p.display, p.body, p.mono,
        ...(p.tags || []), p.best_for || "",
      ].join(" ").toLowerCase();
      const hayTokens = new Set(tokenize(hay));
      let sc = 0;
      for (const qt of qTokens) {
        if (hayTokens.has(qt)) sc += 30;
        else if (hay.includes(qt)) sc += 18;
      }
      if (sc > 0) scored.push([sc, p]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    return { query, matches: scored.slice(0, limit).map(([, p]) => p) };
  });

  return { total_pairings: (data.pairings || []).length, band_filter: bandFilter, results };
}

async function cmdBrand(queries: string[], flags: Record<string, string>) {
  const limit = Number(flags.limit || 5);
  const results = [];
  for (const query of queries) {
    try {
      const url = `https://api.svgl.app?search=${encodeURIComponent(query)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = (await res.json()) as any[];
      results.push({
        query,
        match_count: items.length,
        matches: items.slice(0, limit).map((it) => ({
          title: it.title,
          category: it.category,
          route: it.route,
          wordmark: it.wordmark || null,
          brand_url: it.url || null,
        })),
      });
    } catch (err) {
      results.push({
        query,
        error: err instanceof Error ? err.message : String(err),
        fallback: `Check PixilUI / Boxicons brands via: node scripts/lookup.ts icon "${query}" --all-priorities`,
      });
    }
  }
  return { source: "https://svgl.app/", api: "https://api.svgl.app", results };
}

function cmdStats() {
  const manifest = loadCatalog("manifest.json");
  if (manifest) {
    return {
      scraped_at: manifest.scraped_at,
      totals: manifest.totals,
      source_count: (manifest.sources || []).length,
    };
  }
  return { data_dir: DATA_DIR };
}

async function main(): Promise<void> {
  const [, , sub, ...rest] = process.argv;
  if (!sub || sub === "-h" || sub === "--help") {
    console.log(`Usage: node scripts/lookup.ts <command> [args]
Commands:
  component <query...>   [--platform web|rn|all] [--role auto|transitions|ui|charts|loaders] [--category CAT] [--tier free|pro|all] [--library ID] [--limit 5]
  icon <query...>        [--tone duotone|outline|filled|light|animated|any] [--pack PACK] [--platform web|rn] [--rn-native-only] [--all-priorities] [--limit 5]
  avatar [query]         [--pack PACK] [--limit 10]
  sticker <query...>     [--category CAT] [--limit 8]
  inspiration [query...] [--category all|galleries|reading|uncategorised] [--limit 8]
  font [query...]        [--band swiss|editorial|technical|expressive|saas|all] [--limit 6]
  brand <query...>       [--limit 5]
  stats`);
    process.exit(0);
  }

  const { positional, flags } = parseCli(rest);
  let out: unknown;

  if (sub === "component") out = cmdComponent(positional, flags);
  else if (sub === "icon") out = cmdIcon(positional, flags);
  else if (sub === "avatar") out = cmdAvatar(positional, flags);
  else if (sub === "sticker") out = cmdSticker(positional, flags);
  else if (sub === "inspiration") out = cmdInspiration(positional, flags);
  else if (sub === "font") out = cmdFont(positional, flags);
  else if (sub === "brand") out = await cmdBrand(positional, flags);
  else if (sub === "stats") out = cmdStats();
  else {
    console.error(JSON.stringify({ error: `Unknown subcommand: ${sub}` }, null, 2));
    process.exit(1);
  }

  console.log(JSON.stringify(out, null, 2));
}

main();
