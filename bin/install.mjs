#!/usr/bin/env node
/**
 * Zero-dependency CLI installer for the `doomify` Agent Skills suite.
 *
 * Skills included:
 *   - doomify            (Universal end-to-end UI design engineering)
 *   - doomify-alignment  (Surgical spacing, padding, optical alignment & grids)
 *   - doomify-icons      (Strict Priority 1->5 icon pipeline & harmonization)
 *   - doomify-avatars    (Winkfold avatars, Trazo stickers & empty states)
 *
 * Usage:
 *   node bin/install.mjs                                # Install all 4 skills into ./.agents/skills/
 *   node bin/install.mjs --skill doomify-icons          # Install a single skill into ./.agents/skills/
 *   node bin/install.mjs --global                       # Install globally into ~/.gemini/config/skills/
 *   node bin/install.mjs --agent claude                 # Target ./.claude/skills/ (or ~/.claude/skills/ with --global)
 *   node bin/install.mjs --agent all --global --force   # Install all 4 skills across all supported agents
 *   node bin/install.mjs --list                         # List available skills in this package
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILLS_ROOT = path.resolve(__dirname, "..", "skills");

const AGENT_DIRS = {
  agents: { local: [".agents", "skills"], global: [".gemini", "config", "skills"] },
  antigravity: { local: [".agents", "skills"], global: [".gemini", "config", "skills"] },
  claude: { local: [".claude", "skills"], global: [".claude", "skills"] },
  cursor: { local: [".cursor", "skills"], global: [".cursor", "skills"] },
  codex: { local: [".codex", "skills"], global: [".codex", "skills"] },
};

function discoverSkills() {
  if (!fs.existsSync(SKILLS_ROOT)) return [];
  return fs
    .readdirSync(SKILLS_ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(SKILLS_ROOT, d.name, "SKILL.md")))
    .map((d) => d.name)
    .sort();
}

function printHelp(available) {
  console.log(`
doomify-skills — Install the Doomify UI Design Engineering Agent Skills

Available skills:
  ${available.join(", ")}

Usage:
  doomify-skills [options]

Options:
  -s, --skill <name>    Install specific skill(s) (repeatable or comma-separated); defaults to all
  -g, --global          Install globally in home directory instead of current project
  -a, --agent <name>    Target agent: agents (default), antigravity, claude, cursor, codex, all
  -f, --force           Overwrite existing installations
      --dry-run         Preview destination paths without copying files
  -l, --list            List available skills in this package
  -h, --help            Show this help message

Also compatible with Vercel's Skills CLI:
  npx skills add <your-github-user>/<repo>
  npx skills add <your-github-user>/<repo> --skill doomify-icons
`.trim());
}

function parseArgs(argv) {
  const opts = { global: false, agent: "agents", skills: [], force: false, dryRun: false, list: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-g" || arg === "--global") opts.global = true;
    else if (arg === "-f" || arg === "--force") opts.force = true;
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "-l" || arg === "--list") opts.list = true;
    else if (arg === "-h" || arg === "--help") opts.help = true;
    else if (arg === "-a" || arg === "--agent") {
      opts.agent = (argv[++i] || "agents").toLowerCase();
    } else if (arg.startsWith("--agent=")) {
      opts.agent = arg.split("=")[1].toLowerCase();
    } else if (arg === "-s" || arg === "--skill") {
      const val = argv[++i] || "";
      opts.skills.push(...val.split(",").map((s) => s.trim()).filter(Boolean));
    } else if (arg.startsWith("--skill=")) {
      const val = arg.split("=")[1] || "";
      opts.skills.push(...val.split(",").map((s) => s.trim()).filter(Boolean));
    } else {
      console.error(`Unknown option: ${arg}`);
      process.exit(1);
    }
  }
  return opts;
}

function resolveBaseDirs(opts) {
  const base = opts.global ? os.homedir() : process.cwd();
  const keys = opts.agent === "all" ? ["agents", "claude", "cursor", "codex"] : [opts.agent];
  const dirs = [];

  for (const key of keys) {
    const spec = AGENT_DIRS[key];
    if (!spec) {
      console.error(`Unknown agent "${key}". Choose from: ${Object.keys(AGENT_DIRS).join(", ")}, all`);
      process.exit(1);
    }
    const segs = opts.global ? spec.global : spec.local;
    const targetDir = path.join(base, ...segs);
    if (!dirs.includes(targetDir)) dirs.push(targetDir);
  }
  return dirs;
}

function copySkill(skillName, destDir, opts) {
  const src = path.join(SKILLS_ROOT, skillName);
  const dest = path.join(destDir, skillName);
  if (opts.dryRun) {
    console.log(`[dry-run] Would install ${skillName} -> ${dest}`);
    return;
  }
  if (fs.existsSync(dest)) {
    if (!opts.force) {
      console.error(`Already exists: ${dest}\nRe-run with --force to overwrite.`);
      process.exit(1);
    }
    fs.rmSync(dest, { recursive: true, force: true });
  }
  fs.mkdirSync(destDir, { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
  console.log(`Installed ${skillName} -> ${dest}`);
}

function main() {
  const available = discoverSkills();
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help) {
    printHelp(available);
    return;
  }
  if (opts.list) {
    for (const name of available) console.log(name);
    return;
  }

  const selected = opts.skills.length > 0 ? opts.skills : available;
  for (const name of selected) {
    if (!available.includes(name)) {
      console.error(`Unknown skill "${name}". Available: ${available.join(", ")}`);
      process.exit(1);
    }
  }

  const baseDirs = resolveBaseDirs(opts);
  for (const dir of baseDirs) {
    for (const skillName of selected) {
      copySkill(skillName, dir, opts);
    }
  }
  console.log(`\nReady! Installed ${selected.length} skill(s). Start a fresh agent session to use them.`);
}

main();
