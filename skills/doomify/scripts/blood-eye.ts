#!/usr/bin/env node
/**
 * Blood Browser "Eye + Hands" CLI for /doomify (Pure TypeScript, Zero Dependencies).
 * Powered by `blood-browser` (~10-25 MB RAM single-binary headless browser, no GUI window).
 *
 * Subcommands:
 *   audit <url>  [--viewports 1440x900,768x1024,375x812] [--modes light,dark] [--out-dir DIR] [--full-page] [--delay-ms 200]
 *   flow <url>   [--steps JSON | --script FILE.js | --preset theme-and-dialog] [--viewport 1440x900] [--out-dir DIR]
 *   study <url>  [--viewport 1440x900] [--dark] [--out PNG] [--full-page] [--keep-banners]
 *   crop <url>   --selector CSS --out PNG [--viewport 1440x900] [--dark] [--animations finish|freeze|run] [--advance-ms 0]
 *   tree <url>   [--viewport 1440x900] [--dark]
 *   diff <before.png> <after.png> [--out diff.png] [--tolerance 8]
 *   mcp-config
 *
 * Pre-alpha guardrail: Use Blood Browser strictly for localhost visual QA and public
 * design inspiration/component docs — never pass private credentials or auth cookies.
 */

import crypto from "node:crypto";
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import zlib from "node:zlib";

const execFileAsync = promisify(execFile);

function validateHttpUrl(rawUrl: string): { url: URL; isLoopback: boolean } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported URL protocol "${parsed.protocol}"; only http: and https: are allowed.`);
  }
  const host = parsed.hostname.toLowerCase();
  const isLoopback = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  return { url: parsed, isLoopback };
}

function safePathInDir(dir: string, filename: string): string {
  const base = path.basename(String(filename || "")).replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!base || base === "." || base === "..") {
    throw new Error(`Invalid output filename: ${filename}`);
  }
  const resolvedDir = path.resolve(dir);
  const resolvedDest = path.resolve(resolvedDir, base);
  if (!resolvedDest.startsWith(resolvedDir + path.sep)) {
    throw new Error(`Path traversal rejected: ${filename}`);
  }
  return resolvedDest;
}

const DOM_AUDIT_JS = `(() => {
  const vw = window.innerWidth;
  const sw = document.documentElement.scrollWidth;
  const overflowX = Math.max(0, sw - vw);

  const overflowOffenders = [];
  if (overflowX > 1) {
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > vw + 2) {
        const cls = typeof el.className === 'string' ? el.className.trim().slice(0, 60) : '';
        overflowOffenders.push({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          className: cls || null,
          right: Math.round(r.right),
          overflowPx: Math.round(r.right - vw)
        });
        if (overflowOffenders.length >= 5) break;
      }
    }
  }

  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => ({
    level: Number(h.tagName[1]),
    text: (h.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 60)
  }));
  const h1Count = headings.filter(h => h.level === 1).length;
  const skippedLevels = [];
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) {
      skippedLevels.push('h' + headings[i - 1].level + '->h' + headings[i].level);
    }
  }

  const bodyCs = getComputedStyle(document.body);
  const h1El = document.querySelector('h1');
  const h1Cs = h1El ? getComputedStyle(h1El) : null;
  const loadedFonts = document.fonts ? document.fonts.size : -1;

  const brokenImages = [...document.querySelectorAll('img')]
    .filter(img => {
      const cs = getComputedStyle(img);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && img.complete && img.naturalWidth === 0;
    })
    .map(img => img.getAttribute('src') || '(no src)')
    .slice(0, 10);

  const zeroSvgs = [...document.querySelectorAll('svg')]
    .filter(svg => {
      const cs = getComputedStyle(svg);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = svg.getBoundingClientRect();
      return r.width === 0 || r.height === 0;
    }).length;

  const tinyTargets = [];
  for (const el of document.querySelectorAll('a,button,input,select,textarea,[role="button"]')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if ((r.width <= 1 && r.height <= 1) || cs.clip === 'rect(0px, 0px, 0px, 0px)') continue;
    if (r.width < 24 || r.height < 24) {
      tinyTargets.push({
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 32),
        w: Math.round(r.width),
        h: Math.round(r.height)
      });
      if (tinyTargets.length >= 8) break;
    }
  }

  const smallMobileInputs = [];
  if (vw <= 480) {
    for (const el of document.querySelectorAll('input,textarea,select')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const fs = parseFloat(cs.fontSize || '16');
      if (fs < 16) smallMobileInputs.push({ tag: el.tagName.toLowerCase(), fontSize: fs });
    }
  }

  function parseRgb(str) {
    const m = /rgba?\\(\\s*([\\d.]+)\\s*,\\s*([\\d.]+)\\s*,\\s*([\\d.]+)/i.exec(str || '');
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  }
  function relLum([r, g, b]) {
    const toLin = c => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  }
  function contrast(fgStr, bgStr) {
    const fg = parseRgb(fgStr);
    const bg = parseRgb(bgStr);
    if (!fg || !bg) return null;
    const l1 = relLum(fg), l2 = relLum(bg);
    return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
  }

  return {
    title: document.title,
    viewportWidth: vw,
    scrollWidth: sw,
    overflowX,
    overflowOffenders,
    h1Count,
    h1Text: h1El ? (h1El.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 80) : null,
    skippedHeadingLevels: skippedLevels,
    loadedFonts,
    bodyFont: bodyCs.fontFamily,
    h1Font: h1Cs ? h1Cs.fontFamily : null,
    bodyBg: bodyCs.backgroundColor,
    bodyColor: bodyCs.color,
    bodyContrast: contrast(bodyCs.color, bodyCs.backgroundColor),
    h1Contrast: h1Cs ? contrast(h1Cs.color, bodyCs.backgroundColor) : null,
    brokenImages,
    zeroSvgs,
    tinyTargets,
    smallMobileInputs
  };
})()`;

// Strips cookie popups, "Notify me", "Join waitlist", newsletter modals & promo bars when crawling public sites
const DISMISS_NOISE_JS = `(() => {
  const NOISE_TEXT = /(cookie|consent|notify me|join waitlist|waitlist|wishlist|subscribe|newsletter|accept all|reject all|got it|dismiss|no thanks|maybe later|sign up for updates|get notified)/i;
  let removed = 0;

  // 1. Click safe reject/dismiss/close buttons inside dialogs or banners
  for (const btn of document.querySelectorAll('button, [role="button"]')) {
    const txt = ((btn.textContent || '') + ' ' + (btn.getAttribute('aria-label') || '')).trim();
    const inDialog = !!btn.closest('[role="dialog"], [role="alertdialog"], [class*="cookie" i], [id*="cookie" i], [class*="banner" i], [class*="waitlist" i], [class*="newsletter" i], [class*="popup" i], [class*="modal" i]');
    if (inDialog && /^(close|dismiss|reject|decline|no thanks|maybe later|×|✕|x)$/i.test(txt)) {
      try { btn.click(); removed++; } catch {}
    }
  }

  // 2. Hide stubborn fixed/sticky overlays matching noise keywords (never hide main nav/header)
  for (const el of document.querySelectorAll('div, section, aside, form, [role="dialog"], [role="alertdialog"]')) {
    if (el.tagName === 'HEADER' || el.tagName === 'NAV' || el.closest('nav')) continue;
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    const txt = (el.textContent || '').slice(0, 400);
    const idCls = ((el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '')).toLowerCase();
    const looksNoisy = NOISE_TEXT.test(txt) || /(cookie|consent|waitlist|newsletter|intercom|crisp|hubspot|drift|promo-bar|announcement-bar)/.test(idCls);
    if (looksNoisy) {
      el.style.setProperty('display', 'none', 'important');
      removed++;
    }
  }

  // 3. Unlock scroll if a dismissed modal locked body overflow
  if (getComputedStyle(document.body).overflow === 'hidden') {
    document.body.style.overflow = 'auto';
  }
  return { dismissedCount: removed };
})()`;

function findBloodBrowser(): string | null {
  const candidates = [
    path.join(os.homedir(), ".local", "bin", "blood-browser"),
    "/usr/local/bin/blood-browser",
    "/usr/bin/blood-browser",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  const pathDirs = (process.env.PATH || "").split(path.delimiter);
  for (const d of pathDirs) {
    const full = path.join(d, "blood-browser");
    if (fs.existsSync(full)) return full;
  }
  return null;
}

async function runBlood(exe: string, args: string[], timeoutMs = 40000): Promise<{ ok: boolean; stdout: string; stderr: string; code: number }> {
  try {
    const { stdout, stderr } = await execFileAsync(exe, args, {
      timeout: timeoutMs,
      maxBuffer: 40 * 1024 * 1024,
    });
    return { ok: true, stdout: stdout.trim(), stderr: stderr.trim(), code: 0 };
  } catch (err: any) {
    return {
      ok: false,
      stdout: String(err.stdout || "").trim(),
      stderr: String(err.stderr || err.message || "").trim(),
      code: typeof err.code === "number" ? err.code : 1,
    };
  }
}

function parseCli(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  const boolFlags = new Set(["full-page", "dark", "keep-banners", "help", "h"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (boolFlags.has(key)) flags[key] = "true";
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) flags[key] = argv[++i];
      else flags[key] = "true";
    } else if (a === "-h") {
      flags.help = "true";
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

async function mapWithConcurrency<T, R>(items: T[], maxConcurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = idx++;
      out[cur] = await fn(items[cur]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(maxConcurrency, items.length) }, () => worker()));
  return out;
}

async function cmdAudit(exe: string, url: string, flags: Record<string, string>): Promise<number> {
  validateHttpUrl(url);
  const viewports = (flags.viewports || "1440x900,768x1024,375x812").split(",").map((s) => s.trim()).filter(Boolean);
  const modes = (flags.modes || "light,dark").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const outDir = flags["out-dir"] || null;
  const fullPage = flags["full-page"] === "true";
  const waitUntil = flags["wait-until"] || "settled";
  const delayMs = Number(flags["delay-ms"] ?? 200);
  if (outDir) fs.mkdirSync(outDir, { recursive: true });

  const tasks = modes.flatMap((mode) => viewports.map((vp) => ({ mode, vp })));
  const errors: string[] = [];
  const warnings: string[] = [];

  // Single-pass `blood-browser render --outputs screenshot,data` (2x faster than separate eval + screenshot)
  const checks = await mapWithConcurrency(tasks, 4, async ({ mode, vp }) => {
    const isDark = mode === "dark";
    const outputs = outDir ? "screenshot,data" : "data";
    const args = [
      "render",
      "--viewport", vp,
      "--wait-until", waitUntil,
      "--animations", "finish",
      "--outputs", outputs,
      "--script", DOM_AUDIT_JS,
    ];
    if (delayMs > 0) args.push("--delay-ms", String(delayMs));
    if (isDark) args.push("--dark");
    if (fullPage && outDir) args.push("--full-page");
    args.push(url);

    const res = await runBlood(exe, args);
    const entry: any = { mode, viewport: vp, ok: res.ok };
    if (!res.ok) {
      entry.error = res.stderr || res.stdout || `exit code ${res.code}`;
      errors.push(`[${mode} ${vp}] render failed: ${entry.error}`);
      return entry;
    }

    let payload: any;
    try {
      payload = JSON.parse(res.stdout);
    } catch (e: any) {
      entry.error = `JSON parse error: ${e.message}`;
      errors.push(`[${mode} ${vp}] ${entry.error}`);
      return entry;
    }

    const metrics = typeof payload.data === "string" ? JSON.parse(payload.data) : payload.data;
    entry.metrics = metrics;

    if (outDir && payload.screenshot?.base64) {
      const shotPath = path.resolve(outDir, `qa-${mode}-${vp}.png`);
      fs.writeFileSync(shotPath, Buffer.from(payload.screenshot.base64, "base64"));
      entry.screenshot = shotPath;
    }

    if (metrics.overflowX > 1) {
      errors.push(`[${mode} ${vp}] Horizontal overflow: ${metrics.overflowX}px (scrollWidth=${metrics.scrollWidth} > vw=${metrics.viewportWidth})`);
    }
    if (metrics.h1Count === 0) errors.push(`[${mode} ${vp}] Missing <h1> element`);
    else if (metrics.h1Count > 1) warnings.push(`[${mode} ${vp}] Multiple <h1> elements (${metrics.h1Count})`);
    if (metrics.skippedHeadingLevels?.length) warnings.push(`[${mode} ${vp}] Skipped heading levels: ${metrics.skippedHeadingLevels.join(", ")}`);
    if (metrics.brokenImages?.length) errors.push(`[${mode} ${vp}] Broken images: ${metrics.brokenImages.length}`);
    if (metrics.zeroSvgs > 0) warnings.push(`[${mode} ${vp}] Zero-sized visible SVGs: ${metrics.zeroSvgs}`);
    if (metrics.smallMobileInputs?.length) errors.push(`[${mode} ${vp}] Mobile inputs < 16px font-size`);
    if (metrics.tinyTargets?.length) warnings.push(`[${mode} ${vp}] ${metrics.tinyTargets.length} interactive target(s) below 24x24px WCAG floor`);
    if (metrics.bodyContrast !== null && metrics.bodyContrast < 4.5) {
      warnings.push(`[${mode} ${vp}] Low body text contrast: ${metrics.bodyContrast}:1 (< 4.5:1)`);
    }
    return entry;
  });

  const ver = (await runBlood(exe, ["version"])).stdout || "unknown";
  const status = errors.length ? "FAIL" : warnings.length ? "WARN" : "PASS";
  console.log(JSON.stringify({
    engine: "blood-browser",
    mode: "single-pass-render",
    binary: exe,
    version: ver,
    url,
    status,
    error_count: errors.length,
    warning_count: warnings.length,
    errors,
    warnings,
    checks,
  }, null, 2));
  return errors.length ? 1 : 0;
}

async function cmdFlow(exe: string, url: string, flags: Record<string, string>): Promise<number> {
  const { isLoopback } = validateHttpUrl(url);
  const outDir = flags["out-dir"] ? path.resolve(flags["out-dir"]) : null;
  if (outDir) fs.mkdirSync(outDir, { recursive: true });
  const viewport = flags.viewport || "1440x900";
  const [vw, vh] = viewport.split("x").map(Number);

  let scriptPath = flags.script ? path.resolve(flags.script) : null;
  let tmpDir: string | null = null;

  if (!scriptPath) {
    let body = "";
    if (flags.steps) {
      const steps = JSON.parse(flags.steps) as Array<Record<string, any>>;
      const lines = [
        `await page.goto(${JSON.stringify(url)});`,
        `const log = [];`,
        `const captures = [];`,
      ];
      steps.forEach((step, idx) => {
        if (step.click) lines.push(`await page.click(${JSON.stringify(step.click)}); log.push({ step: ${idx}, action: "click", target: ${JSON.stringify(step.click)} });`);
        else if (step.fill) lines.push(`await page.fill(${JSON.stringify(step.fill)}); log.push({ step: ${idx}, action: "fill" });`);
        else if (step.press) lines.push(`await page.press(${JSON.stringify(step.press)}); log.push({ step: ${idx}, action: "press", key: ${JSON.stringify(step.press)} });`);
        else if (step.hover) lines.push(`await page.hover(${JSON.stringify(step.hover)}); log.push({ step: ${idx}, action: "hover" });`);
        else if (step.scroll) lines.push(`await page.scroll(${JSON.stringify(step.scroll)}); log.push({ step: ${idx}, action: "scroll" });`);
        else if (step.wait) lines.push(`await page.wait(${Number(step.wait)}); log.push({ step: ${idx}, action: "wait", ms: ${Number(step.wait)} });`);
        else if (step.tree) lines.push(`log.push({ step: ${idx}, action: "tree", tree: (await page.tree()).slice(0, 2000) });`);
        else if (step.screenshot && outDir) {
          const fname = path.basename(String(step.screenshot));
          lines.push(`captures.push({ name: ${JSON.stringify(fname)}, base64: await page.screenshot() }); log.push({ step: ${idx}, action: "screenshot", name: ${JSON.stringify(fname)} });`);
        } else if (step.textOf) {
          lines.push(`log.push({ step: ${idx}, action: "textOf", selector: ${JSON.stringify(String(step.textOf))}, text: await page.evaluate((sel) => (document.querySelector(sel)?.textContent || "").trim().slice(0, 200), ${JSON.stringify(String(step.textOf))}) });`);
        }
      });
      lines.push(`const finalState = await page.evaluate(() => ({ url: location.href, theme: document.documentElement.getAttribute("data-theme"), darkClass: document.documentElement.classList.contains("dark"), scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, activeDialog: !!document.querySelector('[role="dialog"]') }));`);
      lines.push(`return { log, captures, finalState };`);
      body = lines.join("\n");
    } else {
      // Default built-in interactive smoke test: theme toggle + accessibility tree + screenshot
      body = `
await page.goto(${JSON.stringify(url)});
const initial = await page.evaluate(() => ({
  title: document.title,
  theme: document.documentElement.getAttribute("data-theme"),
  darkClass: document.documentElement.classList.contains("dark"),
  bg: getComputedStyle(document.body).backgroundColor,
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth
}));
const actions = [];
const themeBtn = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(el => /theme|dark|light/i.test((el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '') + ' ' + (el.textContent || '')));
  if (!b) return null;
  b.click();
  return (b.getAttribute('aria-label') || b.textContent || 'theme-button').trim();
});
if (themeBtn) {
  await page.wait(300);
  actions.push({ clicked: themeBtn });
}
const afterTheme = await page.evaluate(() => ({
  theme: document.documentElement.getAttribute("data-theme"),
  darkClass: document.documentElement.classList.contains("dark"),
  bg: getComputedStyle(document.body).backgroundColor,
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth
}));
const captures = ${outDir ? `[{ name: "flow-interacted.png", base64: await page.screenshot() }]` : `[]`};
const tree = await page.tree();
return {
  initial,
  actions,
  afterTheme,
  themeChanged: initial.bg !== afterTheme.bg || initial.theme !== afterTheme.theme || initial.darkClass !== afterTheme.darkClass,
  captures,
  a11yTreePreview: String(tree || "").slice(0, 1800)
};`;
    }
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "doomify-flow-"));
    scriptPath = path.join(tmpDir, `${crypto.randomBytes(8).toString("hex")}.js`);
    fs.writeFileSync(scriptPath, body, { encoding: "utf8", mode: 0o600 });
  }

  try {
    const args = ["run", scriptPath];
    if (isLoopback) args.push("--allow-private-networks");
    if (vw && vh) args.push("--window-size", `${vw}x${vh}`);
    const res = await runBlood(exe, args, 45000);
    if (!res.ok) {
      console.error(JSON.stringify({ status: "FAIL", error: res.stderr || res.stdout }, null, 2));
      return 1;
    }
    try {
      const parsed = JSON.parse(res.stdout);
      if (outDir && Array.isArray(parsed.captures)) {
        const saved: string[] = [];
        for (const c of parsed.captures) {
          if (c?.name && typeof c.base64 === "string") {
            const dest = safePathInDir(outDir, c.name);
            fs.writeFileSync(dest, Buffer.from(c.base64, "base64"));
            saved.push(dest);
          }
        }
        delete parsed.captures;
        parsed.screenshots = saved;
      }
      console.log(JSON.stringify(parsed, null, 2));
    } catch {
      console.log(res.stdout);
    }
    return 0;
  } finally {
    if (tmpDir && fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function cmdStudy(exe: string, url: string, flags: Record<string, string>): Promise<number> {
  validateHttpUrl(url);
  const viewport = flags.viewport || "1440x900";
  const dark = flags.dark === "true";
  const keepBanners = flags["keep-banners"] === "true";
  const fullPage = flags["full-page"] === "true";
  const outPng = flags.out ? path.resolve(flags.out) : null;
  if (outPng) fs.mkdirSync(path.dirname(outPng), { recursive: true });

  // Use single-pass `blood-browser render` with optional banner-dismiss action first
  const args = [
    "render",
    "--viewport", viewport,
    "--wait-until", flags["wait-until"] || "settled",
    "--animations", "finish",
    "--main-only",
    "--outputs", outPng ? "screenshot,markdown,data" : "markdown,data",
    "--script", `(() => {
      const dismissed = ${keepBanners ? "{ dismissedCount: 0 }" : DISMISS_NOISE_JS};
      const h1 = document.querySelector('h1');
      const bodyCs = getComputedStyle(document.body);
      const h1Cs = h1 ? getComputedStyle(h1) : null;
      return {
        title: document.title,
        dismissed,
        fonts: { body: bodyCs.fontFamily, h1: h1Cs ? h1Cs.fontFamily : null },
        colors: { bodyBg: bodyCs.backgroundColor, bodyColor: bodyCs.color },
        h1Text: h1 ? (h1.textContent || '').trim().slice(0, 100) : null,
        sectionCount: document.querySelectorAll('section, main > div').length
      };
    })()`,
  ];
  if (!keepBanners) {
    // Also execute dismiss BEFORE screenshot via --actions so captured PNG has no cookie/waitlist popups!
    args.push("--actions", JSON.stringify([{ evaluate: DISMISS_NOISE_JS }, { delay_ms: 150 }]));
  }
  if (dark) args.push("--dark");
  if (fullPage && outPng) args.push("--full-page");
  args.push(url);

  const res = await runBlood(exe, args, 45000);
  if (!res.ok) {
    console.error(JSON.stringify({ status: "FAIL", url, error: res.stderr || res.stdout }, null, 2));
    return 1;
  }

  const payload = JSON.parse(res.stdout);
  if (outPng && payload.screenshot?.base64) {
    fs.writeFileSync(outPng, Buffer.from(payload.screenshot.base64, "base64"));
  }

  console.log(JSON.stringify({
    engine: "blood-browser",
    url,
    viewport,
    dark,
    banners_stripped: !keepBanners,
    screenshot: outPng,
    inspection: payload.data,
    markdown_excerpt: String(payload.markdown || "").slice(0, Number(flags["max-chars"] || 2400)),
  }, null, 2));
  return 0;
}

async function cmdCrop(exe: string, url: string, flags: Record<string, string>): Promise<number> {
  validateHttpUrl(url);
  const selector = flags.selector;
  const outPng = flags.out ? path.resolve(flags.out) : null;
  if (!selector || !outPng) {
    console.error(JSON.stringify({ error: "crop requires --selector <css> and --out <path.png>" }));
    return 2;
  }
  fs.mkdirSync(path.dirname(outPng), { recursive: true });
  const args = [
    "screenshot",
    "--viewport", flags.viewport || "1440x900",
    "--selector", selector,
    "--animations", flags.animations || "finish",
    "--wait-until", flags["wait-until"] || "settled",
    "-o", outPng,
  ];
  if (flags.dark === "true") args.push("--dark");
  if (flags["advance-ms"]) args.push("--advance-ms", flags["advance-ms"]);
  args.push(url);

  const res = await runBlood(exe, args, 35000);
  if (!res.ok) {
    console.error(JSON.stringify({ status: "FAIL", error: res.stderr || res.stdout }));
    return 1;
  }
  console.log(JSON.stringify({ status: "OK", url, selector, screenshot: outPng }, null, 2));
  return 0;
}

async function cmdTree(exe: string, url: string, flags: Record<string, string>): Promise<number> {
  const { isLoopback } = validateHttpUrl(url);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "doomify-tree-"));
  const tmpScript = path.join(tmpDir, `${crypto.randomBytes(8).toString("hex")}.js`);
  const script = `await page.goto(${JSON.stringify(url)}); return await page.tree();`;
  fs.writeFileSync(tmpScript, script, { encoding: "utf8", mode: 0o600 });
  try {
    const args = ["run", tmpScript];
    if (isLoopback) args.push("--allow-private-networks");
    if (flags.viewport) args.push("--window-size", flags.viewport);
    const res = await runBlood(exe, args, 30000);
    if (!res.ok) {
      console.error(JSON.stringify({ status: "FAIL", error: res.stderr || res.stdout }));
      return 1;
    }
    console.log(res.stdout);
    return 0;
  } finally {
    if (fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// Pure-Node PNG decoder for zero-dep pixel regression diffing
function decodePngRgba(filePath: string): { width: number; height: number; rgba: Uint8Array } {
  const buf = fs.readFileSync(filePath);
  let offset = 8, width = 0, height = 0, colorType = 6;
  const idat: Buffer[] = [];
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    offset += 12 + len;
    if (type === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); colorType = data[9]; }
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
  }
  if (width <= 0 || height <= 0 || width > 10000 || height > 10000) {
    throw new Error(`Refusing PNG with excessive dimensions (${width}x${height})`);
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const inf = zlib.inflateSync(Buffer.concat(idat), { maxOutputLength: 64 * 1024 * 1024 });
  const stride = width * bpp;
  const recon = new Uint8Array(height * stride);
  let p = 0;
  for (let y = 0; y < height; y++) {
    const f = inf[p++];
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const raw = inf[p++];
      const a = x >= bpp ? recon[row + x - bpp] : 0;
      const b = y > 0 ? recon[row - stride + x] : 0;
      const c = x >= bpp && y > 0 ? recon[row - stride + x - bpp] : 0;
      let v = raw;
      if (f === 1) v = (raw + a) & 0xff;
      else if (f === 2) v = (raw + b) & 0xff;
      else if (f === 3) v = (raw + ((a + b) >> 1)) & 0xff;
      else if (f === 4) {
        const pr = a + b - c;
        const pa = Math.abs(pr - a), pb = Math.abs(pr - b), pc = Math.abs(pr - c);
        v = (raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
      recon[row + x] = v;
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4, s = i * bpp;
    rgba[o] = recon[s];
    rgba[o + 1] = bpp >= 3 ? recon[s + 1] : recon[s];
    rgba[o + 2] = bpp >= 3 ? recon[s + 2] : recon[s];
    rgba[o + 3] = bpp === 4 ? recon[s + 3] : 255;
  }
  return { width, height, rgba };
}

function cmdDiff(beforePath: string, afterPath: string, flags: Record<string, string>): number {
  const tol = Number(flags.tolerance ?? 8);
  const a = decodePngRgba(beforePath);
  const b = decodePngRgba(afterPath);
  const w = Math.min(a.width, b.width);
  const h = Math.min(a.height, b.height);
  let changed = 0;
  let minX = w, minY = h, maxX = 0, maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ia = (y * a.width + x) * 4;
      const ib = (y * b.width + x) * 4;
      const d = Math.max(
        Math.abs(a.rgba[ia] - b.rgba[ib]),
        Math.abs(a.rgba[ia + 1] - b.rgba[ib + 1]),
        Math.abs(a.rgba[ia + 2] - b.rgba[ib + 2])
      );
      if (d > tol) {
        changed++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const total = w * h;
  const pct = total ? Math.round((changed / total) * 10000) / 100 : 0;
  console.log(JSON.stringify({
    before: path.resolve(beforePath),
    after: path.resolve(afterPath),
    same_dimensions: a.width === b.width && a.height === b.height,
    dimensions_before: [a.width, a.height],
    dimensions_after: [b.width, b.height],
    tolerance: tol,
    changed_pixels: changed,
    total_pixels: total,
    changed_pct: pct,
    changed_bbox: changed > 0 ? { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 } : null,
  }, null, 2));
  return 0;
}

function cmdMcpConfig(exe: string | null): number {
  console.log(JSON.stringify({
    note: "Add this entry to your MCP config (Antigravity / Claude Code / Codex / OpenCode) to give the agent native live interactive Blood Browser eyes + hands:",
    mcpServers: {
      "blood-browser": {
        command: exe || "blood-browser",
        args: ["mcp", "--allow-private-networks", "--window-size", "1440x900"],
      },
    },
  }, null, 2));
  return 0;
}

async function main(): Promise<void> {
  const [, , cmd, ...rest] = process.argv;
  const exe = findBloodBrowser();

  if (!cmd || cmd === "-h" || cmd === "--help") {
    console.log(`Usage: node scripts/blood-eye.ts <command> [args]
Commands:
  audit <url>  [--viewports 1440x900,768x1024,375x812] [--modes light,dark] [--out-dir DIR] [--full-page] [--delay-ms 200]
  flow <url>   [--steps JSON | --script FILE.js] [--viewport 1440x900] [--out-dir DIR]
  study <url>  [--viewport 1440x900] [--dark] [--out PNG] [--full-page] [--keep-banners]
  crop <url>   --selector CSS --out PNG [--viewport 1440x900] [--dark] [--animations finish|freeze|run] [--advance-ms 0]
  tree <url>   [--viewport 1440x900]
  diff <before.png> <after.png> [--tolerance 8]
  mcp-config`);
    process.exit(0);
  }

  const { positional, flags } = parseCli(rest);

  if (cmd === "diff") {
    process.exit(cmdDiff(positional[0], positional[1], flags));
  }
  if (cmd === "mcp-config") {
    process.exit(cmdMcpConfig(exe));
  }
  if (!exe) {
    console.error(JSON.stringify({
      status: "ERROR",
      error: "blood-browser binary not found in PATH or ~/.local/bin/blood-browser",
      install: "https://github.com/context-dot-dev/blood-browser",
    }, null, 2));
    process.exit(2);
  }

  let code = 0;
  if (cmd === "audit") code = await cmdAudit(exe, positional[0], flags);
  else if (cmd === "flow") code = await cmdFlow(exe, positional[0], flags);
  else if (cmd === "study") code = await cmdStudy(exe, positional[0], flags);
  else if (cmd === "crop") code = await cmdCrop(exe, positional[0], flags);
  else if (cmd === "tree") code = await cmdTree(exe, positional[0], flags);
  else {
    console.error(JSON.stringify({ error: `Unknown command: ${cmd}` }));
    code = 2;
  }
  process.exit(code);
}

main();
