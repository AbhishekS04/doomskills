#!/usr/bin/env node
/**
 * 100% Offline Avatar & Sticker Lookup CLI (Pure TypeScript, Zero Dependencies, Zero Network Calls).
 * Reads only the bundled local `../data/avatars-stickers.json.gz` catalog.
 *
 * Usage:
 *   node scripts/lookup.ts avatar [query] [--pack PACK] [--limit 10]
 *   node scripts/lookup.ts sticker <query...> [--category CAT] [--limit 8]
 *   node scripts/lookup.ts stats
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.normalize(path.join(SCRIPT_DIR, "..", "data"));

function loadCatalog(): any | null {
  const gzPath = path.join(DATA_DIR, "avatars-stickers.json.gz");
  if (fs.existsSync(gzPath)) {
    return JSON.parse(zlib.gunzipSync(fs.readFileSync(gzPath), { maxOutputLength: 16 * 1024 * 1024 }).toString("utf8"));
  }
  const rawPath = path.join(DATA_DIR, "avatars-stickers.json");
  if (fs.existsSync(rawPath)) {
    return JSON.parse(fs.readFileSync(rawPath, "utf8"));
  }
  return null;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function parseCli(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  const boolFlags = new Set(["help", "h"]);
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

function cmdAvatar(queries: string[], flags: Record<string, string>) {
  const data = loadCatalog();
  if (!data?.avatars) return { error: `avatars-stickers.json.gz not found in ${DATA_DIR}` };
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
    offline: true,
    library: av.library,
    priority: av.priority,
    url: av.url,
    install_cmd: av.install_cmd,
    url_api: av.url_api,
    packs: matchedPacks,
  };
}

function cmdSticker(queries: string[], flags: Record<string, string>) {
  const data = loadCatalog();
  if (!data?.stickers) return { error: `avatars-stickers.json.gz not found in ${DATA_DIR}` };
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
    offline: true,
    library: st.library,
    priority: st.priority,
    url: st.url,
    install_cmd: st.install_cmd,
    available_categories: Object.keys(st.categories || {}).sort(),
    results,
  };
}

function cmdStats() {
  const data = loadCatalog();
  if (!data) return { error: `avatars-stickers.json.gz not found in ${DATA_DIR}` };
  return {
    offline: true,
    scraped_at: data.scraped_at,
    avatars_count: (data.avatars?.packs || []).reduce((acc: number, p: any) => acc + (p.count ?? (p.items || []).length), 0),
    avatar_packs: (data.avatars?.packs || []).length,
    stickers_count: (data.stickers?.items || []).length,
    sticker_categories: Object.keys(data.stickers?.categories || {}).length,
  };
}

function main(): void {
  const [, , sub, ...rest] = process.argv;
  if (!sub || sub === "-h" || sub === "--help") {
    console.log(`Usage: node scripts/lookup.ts <command> [args]
Commands:
  avatar [query]     [--pack PACK] [--limit 10]
  sticker <query...> [--category CAT] [--limit 8]
  stats`);
    process.exit(0);
  }
  const { positional, flags } = parseCli(rest);
  if (sub === "avatar") console.log(JSON.stringify(cmdAvatar(positional, flags), null, 2));
  else if (sub === "sticker") console.log(JSON.stringify(cmdSticker(positional, flags), null, 2));
  else if (sub === "stats") console.log(JSON.stringify(cmdStats(), null, 2));
  else {
    console.error(JSON.stringify({ error: `Unknown subcommand: ${sub}` }, null, 2));
    process.exit(1);
  }
}

main();
