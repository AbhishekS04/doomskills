#!/usr/bin/env python3
"""Deterministic Priority-Aware Catalog Lookup CLI (Zero External Dependencies).

Queries the bundled compressed JSON catalogs in ../data/ without loading huge
files into LLM context. Works standalone in doomify, doomify-icons, and
doomify-avatars.

Subcommands:
  component <query...> [--platform web|rn|all] [--category CAT] [--tier free|pro|all] [--library ID] [--limit 5]
  icon <query...>      [--tone duotone|outline|filled|light|animated|any] [--pack PACK] [--platform web|rn] [--all-priorities] [--limit 5]
  avatar [query]       [--pack PACK] [--limit 10]
  sticker <query...>   [--category CAT] [--limit 8]
  stats
"""

import argparse
import gzip
import json
import os
import re
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.normpath(os.path.join(SCRIPT_DIR, "..", "data"))

# Curated UI icon synonyms (bridges common prompt words to Solar / Reicon / Boxicons names)
ICON_SYNONYMS: dict[str, list[str]] = {
    "search": ["search", "magnifier", "magnifer", "magnifying-glass", "loupe"],
    "chevron": ["chevron", "alt-arrow", "angle", "caret"],
    "arrow": ["arrow", "alt-arrow", "angle"],
    "mail": ["mail", "letter", "envelope", "inbox"],
    "email": ["mail", "letter", "envelope"],
    "settings": ["settings", "gear", "cog", "tuning", "sliders"],
    "delete": ["trash", "trash-bin", "delete", "bin", "remove"],
    "trash": ["trash", "trash-bin", "bin"],
    "edit": ["pen", "pencil", "edit"],
    "close": ["close", "x", "cross", "times"],
    "menu": ["hamburger", "menu", "bars", "list"],
    "filter": ["filter", "funnel", "tuning", "sliders"],
    "chart": ["chart", "graph", "pie-chart", "bar-chart", "diagram"],
    "analytics": ["chart", "graph", "diagram", "pulse"],
    "ai": ["stars", "sparkle", "sparkles", "magic", "reasoning", "cpu", "atom"],
    "sparkle": ["stars", "sparkle", "sparkles", "magic"],
    "warning": ["danger", "warning", "alert", "exclamation"],
    "error": ["close-circle", "danger", "alert", "error", "x-circle"],
    "success": ["check-circle", "check", "verified", "done"],
    "loading": ["spinner", "loader", "refresh", "queued", "working"],
    "spinner": ["spinner", "loader", "refresh", "restart"],
    "user": ["user", "person", "profile", "account"],
    "users": ["users", "group", "team", "people"],
    "chat": ["chat", "message", "comment", "dialog"],
    "message": ["chat", "message", "letter"],
    "notification": ["bell", "notification"],
    "lock": ["lock", "keyhole", "shield", "security"],
    "unlock": ["unlock", "lock-unlocked"],
    "calendar": ["calendar", "date"],
    "clock": ["clock", "time", "history", "alarm"],
    "folder": ["folder", "directory"],
    "file": ["document", "file", "page", "note"],
    "document": ["document", "file", "notes"],
    "code": ["code", "brackets", "programming", "terminal"],
    "terminal": ["terminal", "command", "programming", "console"],
    "copy": ["copy", "clipboard", "duplicate"],
    "download": ["download", "cloud-download"],
    "upload": ["upload", "cloud-upload"],
    "share": ["share", "forward", "export"],
    "link": ["link", "chain", "hyperlink"],
    "external": ["arrow-right-up", "arrow-up-right", "external", "square-top-down"],
    "sun": ["sun", "light-mode", "brightness"],
    "moon": ["moon", "dark-mode", "night"],
    "eye": ["eye", "visibility", "view"],
    "home": ["home", "house"],
    "dashboard": ["widget", "dashboard", "grid", "layout"],
    "wallet": ["wallet", "card", "money", "bill"],
    "card": ["card", "credit-card", "wallet"],
    "cart": ["cart", "bag", "shopping"],
    "plus": ["plus", "add", "add-circle"],
    "minus": ["minus", "remove", "minus-circle"],
    "send": ["send", "plain", "paper-plane"],
    "bookmark": ["bookmark", "save"],
    "heart": ["heart", "like", "favorite"],
    "star": ["star", "rating", "favorite"],
    "more": ["menu-dots", "dots", "more", "ellipsis"],
    "refresh": ["refresh", "restart", "sync", "regenerate"],
    "phone": ["phone", "call"],
    "globe": ["global", "globe", "earth", "world"],
    "database": ["database", "server", "storage"],
    "cloud": ["cloud", "server"],
    "key": ["key", "password", "token"],
    "shield": ["shield", "verified", "security"],
    "image": ["gallery", "image", "photo", "picture"],
    "video": ["video", "camera", "play"],
    "play": ["play", "resume"],
    "pause": ["pause", "stop"],
    "attach": ["paperclip", "attach", "clip"],
    "tag": ["tag", "label", "price"],
    "receipt": ["bill", "receipt", "invoice"],
}

TONE_PATTERNS: dict[str, list[str]] = {
    "duotone": ["duotone", "bold-duotone", "line-duotone"],
    "outline": ["outline", "linear", "basic", "regular", "broken"],
    "filled": ["bold", "filled", "solid"],
    "light": ["linear", "outline", "light", "thin"],
    "animated": ["animated"],
}


def load_catalog(filename: str) -> dict | None:
    gz_path = os.path.join(DATA_DIR, f"{filename}.gz")
    raw_path = os.path.join(DATA_DIR, filename)
    if os.path.exists(gz_path):
        with gzip.open(gz_path, "rt", encoding="utf-8") as f:
            return json.load(f)
    if os.path.exists(raw_path):
        with open(raw_path, "r", encoding="utf-8") as f:
            return json.load(f)
    return None


def tokenize(text: str) -> list[str]:
    return [t for t in re.split(r"[^a-z0-9]+", text.lower()) if t]


def strip_solar_weight_suffix(slug: str) -> tuple[str, str]:
    for suffix in ("-bold-duotone", "-line-duotone", "-outline", "-linear", "-broken", "-bold"):
        if slug.endswith(suffix):
            return slug[: -len(suffix)], suffix.lstrip("-")
    return slug, ""


def score_component(item: dict, query: str, q_tokens: list[str]) -> float:
    name = item.get("name", "").lower()
    slug = item.get("slug", "").lower()
    cat = item.get("category", "").lower()
    tags = [t.lower() for t in item.get("tags", [])]
    desc = item.get("description", "").lower()
    q_norm = query.lower().strip()
    q_slug = "-".join(q_tokens)

    score = 0.0
    if slug == q_slug or name == q_norm:
        score += 120.0
    elif q_slug and (slug.startswith(q_slug) or q_norm in name):
        score += 80.0
    elif q_slug and q_slug in slug:
        score += 65.0

    name_tokens = set(tokenize(name))
    slug_tokens = set(tokenize(slug))
    tag_set = set(tags)
    tag_tokens = set(t for tg in tags for t in tokenize(tg))
    desc_tokens = set(tokenize(desc))

    if q_tokens:
        matched_tokens = 0
        for qt in q_tokens:
            if qt in slug_tokens or qt in name_tokens:
                score += 32.0
                matched_tokens += 1
            elif qt in tag_set or qt in tag_tokens:
                score += 22.0
                matched_tokens += 1
            elif qt == cat:
                score += 18.0
                matched_tokens += 1
            elif any(st.startswith(qt) for st in slug_tokens | tag_tokens) and len(qt) >= 3:
                score += 12.0
                matched_tokens += 1
            elif qt in desc_tokens:
                score += 6.0
                matched_tokens += 1
        if matched_tokens == len(q_tokens):
            score += 25.0
        elif matched_tokens == 0:
            return 0.0
    return score


def cmd_component(args: argparse.Namespace) -> dict:
    datasets = []
    if args.platform in ("web", "all"):
        d = load_catalog("components-web.json")
        if d:
            datasets.append(d)
    if args.platform in ("rn", "all"):
        d = load_catalog("components-rn.json")
        if d:
            datasets.append(d)
    if not datasets:
        return {"error": f"Component catalogs not found in {DATA_DIR}"}

    lib_meta = {}
    all_items = []
    for ds in datasets:
        for lib in ds.get("libraries", []):
            lib_meta[lib["id"]] = lib
        for item in ds.get("components", []):
            if args.category and item.get("category", "").lower() != args.category.lower():
                continue
            if args.library and item.get("library", "").lower() != args.library.lower():
                continue
            tier = item.get("tier", "free").lower()
            if args.tier == "free" and tier == "pro":
                continue
            if args.tier == "pro" and tier != "pro":
                continue
            all_items.append(item)

    results = []
    for query in args.queries:
        q_tokens = tokenize(query)
        scored = []
        for item in all_items:
            sc = score_component(item, query, q_tokens)
            if sc >= 18.0:
                prio = int(item.get("priority", 99))
                # Priority bonus rewards higher-priority libraries among strong matches
                prio_bonus = max(0.0, (20 - prio) * 3.5)
                scored.append((sc + prio_bonus, sc, prio, item))
        scored.sort(key=lambda x: (-x[0], x[2], x[3].get("slug", "")))

        top = []
        for total_sc, raw_sc, prio, item in scored[: args.limit]:
            top.append(
                {
                    "library": item["library"],
                    "priority": prio,
                    "name": item["name"],
                    "slug": item["slug"],
                    "category": item.get("category"),
                    "tier": item.get("tier", "free"),
                    "platforms": item.get("platforms", []),
                    "description": item.get("description", ""),
                    "install_cmd": item.get("install_cmd") or lib_meta.get(item["library"], {}).get("install_pattern"),
                    "url": item.get("url"),
                    "score": round(raw_sc, 1),
                }
            )
        results.append(
            {
                "query": query,
                "match_count": len(scored),
                "matches": top,
                "note": None if top else "No matching components found for filters (try --tier all or broader term).",
            }
        )
    return {"platform": args.platform, "tier_filter": args.tier, "results": results}


def expand_icon_terms(query: str) -> list[str]:
    q_norm = query.lower().strip()
    q_tokens = tokenize(q_norm)
    terms = []
    if q_norm:
        terms.append("-".join(q_tokens))
    if q_norm in ICON_SYNONYMS:
        terms.extend(ICON_SYNONYMS[q_norm])
    elif len(q_tokens) == 1 and q_tokens[0] in ICON_SYNONYMS:
        terms.extend(ICON_SYNONYMS[q_tokens[0]])
    # Preserve order, deduplicate
    seen = set()
    out = []
    for t in terms:
        if t and t not in seen:
            seen.add(t)
            out.append(t)
    return out


def tone_matches_icon(lib_id: str, pack: dict, icon_slug: str, tone: str) -> tuple[bool, str]:
    if tone == "any":
        _, suf = strip_solar_weight_suffix(icon_slug)
        return True, suf or (pack.get("weights", [""])[0] if pack.get("weights") else "")
    wanted = TONE_PATTERNS.get(tone, [tone])
    # Check Solar weight suffix first
    if lib_id == "d2studio-icons" and pack.get("pack") == "solar":
        _, suf = strip_solar_weight_suffix(icon_slug)
        if tone == "duotone":
            return suf in ("line-duotone", "bold-duotone"), suf
        if tone == "outline":
            return suf in ("linear", "outline", "broken"), suf
        if tone == "filled":
            return suf == "bold", suf
        if tone == "light":
            return suf in ("linear", "outline"), suf
        return False, suf
    pack_weights = [w.lower() for w in pack.get("weights", [])]
    pack_name = pack.get("pack", "").lower()
    for w in wanted:
        if w == pack_name or any(w in pw for pw in pack_weights):
            return True, pack_name or ",".join(pack.get("weights", []))
    return False, pack_name


def score_icon_slug(lib_id: str, pack_name: str, icon_slug: str, query_tokens: list[str], expanded_terms: list[str]) -> float:
    base_slug = strip_solar_weight_suffix(icon_slug)[0] if (lib_id == "d2studio-icons" and pack_name == "solar") else icon_slug.lower()
    base_tokens = set(tokenize(base_slug))
    q_joined = "-".join(query_tokens)

    # Exact match on primary query or exact synonym
    if base_slug == q_joined:
        return 100.0
    for idx, term in enumerate(expanded_terms):
        if base_slug == term:
            return 95.0 - min(idx, 5)
    # Multi-word query: require ALL significant tokens to match (prevents false positives on niche concepts like "zettelkasten bidirectional citation graph")
    if len(query_tokens) >= 2:
        hit = sum(1 for qt in query_tokens if qt in base_tokens or any(bt.startswith(qt) and len(qt) >= 4 for bt in base_tokens))
        if hit == len(query_tokens):
            return 85.0 - max(0, len(base_tokens) - len(query_tokens)) * 3.0
        # Allow synonym-expanded match only if query has <= 2 tokens and synonym matches cleanly
        if len(query_tokens) == 2:
            for term in expanded_terms[1:]:
                tt = tokenize(term)
                if tt and all(t in base_tokens for t in tt):
                    return 72.0
        return 0.0

    # Single-word query: match prefix/token on base slug or synonyms
    for idx, term in enumerate(expanded_terms):
        t_tokens = tokenize(term)
        if not t_tokens:
            continue
        if all(t in base_tokens for t in t_tokens):
            penalty = max(0, len(base_tokens) - len(t_tokens)) * 4.0
            return max(50.0, 82.0 - idx * 2.0 - penalty)
        if len(term) >= 4 and base_slug.startswith(term):
            return max(45.0, 74.0 - idx * 2.0)
    return 0.0


def cmd_icon(args: argparse.Namespace) -> dict:
    data = load_catalog("icons.json")
    if not data:
        return {"error": f"icons.json(.gz) not found in {DATA_DIR}"}

    libraries = sorted(data.get("libraries", []), key=lambda x: int(x.get("priority", 99)))
    results = []

    for query in args.queries:
        q_tokens = tokenize(query)
        expanded = expand_icon_terms(query)
        per_lib_hits = []

        for lib in libraries:
            lib_id = lib["id"]
            if args.platform == "rn" and args.rn_native_only and not lib.get("supports_rn"):
                continue

            best_in_lib = []
            fallback_in_lib = []
            for pack in lib.get("packs", []):
                pack_name = pack.get("pack", "")
                if args.pack and pack_name.lower() != args.pack.lower():
                    continue
                # For Priority 1 without explicit --pack, deprioritize pixelarticons/sticker unless tone/query asks
                pack_penalty = 0.0
                if lib_id == "d2studio-icons" and not args.pack:
                    if pack_name in ("pixelarticons", "sticker") and pack_name not in q_tokens:
                        pack_penalty = 20.0
                    elif pack_name == "vadivam":
                        pack_penalty = 8.0

                for slug in pack.get("icons", []):
                    raw_sc = score_icon_slug(lib_id, pack_name, slug, q_tokens, expanded)
                    if raw_sc < 45.0:
                        continue
                    t_ok, detected_weight = tone_matches_icon(lib_id, pack, slug, args.tone)
                    # Prefer line-duotone slightly over bold-duotone and linear over broken
                    weight_bonus = 0.0
                    if detected_weight in ("line-duotone", "linear", "outline"):
                        weight_bonus = 2.0
                    row = (raw_sc - pack_penalty + weight_bonus, raw_sc, pack_name, slug, detected_weight)
                    if args.tone == "any" or t_ok:
                        best_in_lib.append(row)
                    elif lib["priority"] > 1:
                        # Fallback libraries (P2-P5) may lack native duotone/light; keep as harmonization fallback
                        fallback_in_lib.append(row)

            chosen = best_in_lib if best_in_lib else fallback_in_lib
            needs_harmonize = (not best_in_lib) and bool(fallback_in_lib) and args.tone != "any"
            if chosen:
                chosen.sort(key=lambda x: (-x[0], len(x[3]), x[3]))
                seen_s = set()
                matches = []
                for _, raw_sc, pk, sl, wt in chosen:
                    if (pk, sl) in seen_s:
                        continue
                    seen_s.add((pk, sl))
                    matches.append({"pack": pk, "icon": sl, "weight": wt, "score": round(raw_sc, 1)})
                    if len(matches) >= args.limit:
                        break
                hit_obj = {
                    "priority": lib["priority"],
                    "library": lib_id,
                    "name": lib["name"],
                    "url": lib["url"],
                    "packages": lib.get("packages", {}),
                    "supports_rn": lib.get("supports_rn", False),
                    "matches": matches,
                }
                if needs_harmonize:
                    hit_obj["harmonize_required"] = (
                        f"Fallback library lacks native '{args.tone}'; harmonize stroke/opacity inside <AppIcon> to match Priority 1."
                    )
                per_lib_hits.append(hit_obj)
                if not args.all_priorities:
                    break

        if per_lib_hits:
            entry = {
                "query": query,
                "status": "FOUND",
                "tone_filter": args.tone,
                "resolved_priority": per_lib_hits[0]["priority"],
                "resolved_library": per_lib_hits[0]["library"],
                "hits": per_lib_hits,
            }
            if args.platform == "rn" and not per_lib_hits[0]["supports_rn"]:
                entry["rn_note"] = "Resolved library has no native RN package; import static SVG via react-native-svg or re-run with --rn-native-only."
            results.append(entry)
        else:
            results.append(
                {
                    "query": query,
                    "status": "NOT_FOUND",
                    "tone_filter": args.tone,
                    "searched_priorities": [f"P{l['priority']}:{l['id']}" for l in libraries],
                    "action": "STOP AND ESCALATE TO USER — do NOT silently substitute an unrelated icon or emoji.",
                }
            )
    return {"platform": args.platform, "results": results}


def cmd_avatar(args: argparse.Namespace) -> dict:
    data = load_catalog("avatars-stickers.json")
    if not data or "avatars" not in data:
        return {"error": f"avatars-stickers.json(.gz) not found in {DATA_DIR}"}
    av = data["avatars"]
    packs = av.get("packs", [])
    if args.pack:
        packs = [p for p in packs if p.get("name", "").lower() == args.pack.lower()]
    q = (args.query or "").lower().strip()
    matched_packs = []
    for p in packs:
        items = p.get("items", [])
        if q:
            if q in p.get("name", "").lower():
                filtered = items[: args.limit]
            else:
                filtered = [it for it in items if q in it.lower()][: args.limit]
            if not filtered:
                continue
            matched_packs.append({"pack": p["name"], "total_in_pack": p.get("count", len(items)), "matches": filtered})
        else:
            matched_packs.append({"pack": p["name"], "total_in_pack": p.get("count", len(items)), "sample": items[: args.limit]})
    return {
        "library": av["library"],
        "priority": av["priority"],
        "url": av["url"],
        "install_cmd": av.get("install_cmd"),
        "url_api": av.get("url_api"),
        "packs": matched_packs,
    }


def cmd_sticker(args: argparse.Namespace) -> dict:
    data = load_catalog("avatars-stickers.json")
    if not data or "stickers" not in data:
        return {"error": f"avatars-stickers.json(.gz) not found in {DATA_DIR}"}
    st = data["stickers"]
    tags_map = st.get("tags", {})
    names_map = st.get("names", {})
    cat_map = {}
    for cat, slugs in st.get("categories", {}).items():
        for sl in slugs:
            cat_map[sl] = cat

    results = []
    for query in args.queries:
        q_tokens = tokenize(query)
        scored = []
        for sl in st.get("items", []):
            cat = cat_map.get(sl, "")
            if args.category and cat.lower() != args.category.lower():
                continue
            item_tags = [t.lower() for t in tags_map.get(sl, [])]
            item_name = names_map.get(sl, sl).lower()
            slug_tokens = set(tokenize(sl)) | set(tokenize(item_name))
            tag_tokens = set(t for tg in item_tags for t in tokenize(tg))
            sc = 0.0
            for qt in q_tokens:
                if qt in slug_tokens:
                    sc += 40.0
                elif qt == cat.lower():
                    sc += 28.0
                elif qt in tag_tokens or any(qt in tg for tg in item_tags):
                    sc += 22.0
            if sc > 0:
                scored.append((sc, sl, names_map.get(sl, sl), cat, tags_map.get(sl, [])))
        scored.sort(key=lambda x: (-x[0], x[1]))
        results.append(
            {
                "query": query,
                "matches": [
                    {"slug": sl, "name": nm, "category": cat, "tags": tgs[:5]}
                    for _, sl, nm, cat, tgs in scored[: args.limit]
                ],
            }
        )
    return {
        "library": st["library"],
        "priority": st["priority"],
        "url": st["url"],
        "install_cmd": st.get("install_cmd"),
        "available_categories": sorted(st.get("categories", {}).keys()),
        "results": results,
    }


def cmd_stats(_: argparse.Namespace) -> dict:
    manifest = load_catalog("manifest.json")
    if manifest:
        return {
            "scraped_at": manifest.get("scraped_at"),
            "totals": manifest.get("totals"),
            "source_count": len(manifest.get("sources", [])),
        }
    loaded = {}
    for fn in ("components-web.json", "components-rn.json", "icons.json", "avatars-stickers.json"):
        d = load_catalog(fn)
        if d:
            loaded[fn] = True
    return {"data_dir": DATA_DIR, "loaded_catalogs": list(loaded.keys())}


def main() -> None:
    parser = argparse.ArgumentParser(description="Deterministic priority-aware catalog lookup for doomskills.")
    sub = parser.add_subparsers(dest="command", required=True)

    p_comp = sub.add_parser("component", help="Search Web (1-16) and/or React Native (1-4) component catalogs")
    p_comp.add_argument("queries", nargs="+")
    p_comp.add_argument("--platform", choices=["web", "rn", "all"], default="web")
    p_comp.add_argument("--category", default=None)
    p_comp.add_argument("--tier", choices=["free", "pro", "all"], default="free")
    p_comp.add_argument("--library", default=None)
    p_comp.add_argument("--limit", type=int, default=5)
    p_comp.set_defaults(func=cmd_component)

    p_icon = sub.add_parser("icon", help="Resolve icons in strict Priority 1->5 order")
    p_icon.add_argument("queries", nargs="+")
    p_icon.add_argument("--tone", choices=["duotone", "outline", "filled", "light", "animated", "any"], default="any")
    p_icon.add_argument("--pack", default=None, help="Optional pack filter (e.g., solar, basic, brands)")
    p_icon.add_argument("--platform", choices=["web", "rn"], default="web")
    p_icon.add_argument("--rn-native-only", action="store_true", help="Only search libraries with native RN packages")
    p_icon.add_argument("--all-priorities", action="store_true", help="Show matches across all 5 libraries instead of stopping at first priority hit")
    p_icon.add_argument("--limit", type=int, default=5)
    p_icon.set_defaults(func=cmd_icon)

    p_av = sub.add_parser("avatar", help="Browse or search Winkfold avatar packs")
    p_av.add_argument("query", nargs="?", default=None)
    p_av.add_argument("--pack", default=None)
    p_av.add_argument("--limit", type=int, default=10)
    p_av.set_defaults(func=cmd_avatar)

    p_st = sub.add_parser("sticker", help="Search Trazo sticker catalog")
    p_st.add_argument("queries", nargs="+")
    p_st.add_argument("--category", default=None)
    p_st.add_argument("--limit", type=int, default=8)
    p_st.set_defaults(func=cmd_sticker)

    p_stats = sub.add_parser("stats", help="Show bundled catalog counts")
    p_stats.set_defaults(func=cmd_stats)

    args = parser.parse_args()
    result = args.func(args)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
