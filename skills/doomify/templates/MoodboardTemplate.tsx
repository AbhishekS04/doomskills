/**
 * Reusable /moodboard Starter Template for /doomify Web Projects.
 * Copy into `src/components/MoodboardPage.tsx` (and load via `React.lazy()` in App.tsx)
 * so every new website/redesign gets a zero-raw-hex, interactive design-system sign-off
 * page on `http://localhost:<port>/moodboard` before building full production pages.
 *
 * Customize `MOODBOARD_CONFIG` with the project's actual semantic tokens, typography stack,
 * pulled component quick-links, and Priority 1-5 icon specimens.
 */

import React from "react";

export interface SwatchSpec {
  role: string;
  token: string;
  oklch: string;
  contrast: string;
  bgClass: string;
  textClass?: string;
}

export interface LibraryQuickLink {
  role: "Transitions" | "Core UI" | "Progressive Blur" | "Charts" | "Loaders" | "Icons";
  library: string;
  component: string;
  docsUrl: string;
}

export interface MoodboardProps {
  projectName: string;
  aestheticBand: string;
  onToggleTheme?: () => void;
  theme?: "light" | "dark";
  onBackHome?: () => void;
  swatches: SwatchSpec[];
  quickLinks: LibraryQuickLink[];
  liveSpecimens?: React.ReactNode;
  iconSpecimens?: React.ReactNode;
}

export function MoodboardTemplate({
  projectName,
  aestheticBand,
  onToggleTheme,
  theme = "light",
  onBackHome,
  swatches,
  quickLinks,
  liveSpecimens,
  iconSpecimens,
}: MoodboardProps) {
  return (
    <div className="min-h-screen bg-[var(--semantic-bg-canvas)] text-[var(--semantic-text-primary)] antialiased">
      <header className="sticky top-0 z-[200] border-b border-[var(--semantic-border-subtle)] bg-[var(--semantic-bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--semantic-text-secondary)]">
              Live Moodboard · Sign-Off Gate
            </p>
            <h1 className="truncate text-lg font-semibold tracking-tight">
              {projectName} — {aestheticBand}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[var(--semantic-border-strong)] bg-[var(--semantic-bg-surface)] px-4 text-sm font-medium text-[var(--semantic-text-primary)] transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--semantic-focus-ring)]"
              >
                Theme: {theme === "dark" ? "Dark" : "Light"}
              </button>
            )}
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[36px] items-center rounded-full bg-[var(--semantic-action-primary)] px-4 text-sm font-medium text-[var(--semantic-action-primary-text)] transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--semantic-focus-ring)]"
              >
                Preview Site
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-6 py-12">
        {/* 1. Semantic Color Palette */}
        <section aria-labelledby="mb-colors" className="space-y-4">
          <div>
            <h2 id="mb-colors" className="text-xl font-semibold tracking-tight">
              1. Semantic Color Palette &amp; WCAG Contrast
            </h2>
            <p className="text-sm text-[var(--semantic-text-secondary)]">
              Toggle Light/Dark in the header to verify parity across every semantic role.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {swatches.map((s) => (
              <div
                key={s.token}
                className="overflow-hidden rounded-2xl border border-[var(--semantic-border-subtle)] bg-[var(--semantic-bg-surface)]"
              >
                <div className={`flex h-20 items-end p-3 ${s.bgClass}`}>
                  <span className={`font-mono text-xs ${s.textClass || "text-[var(--semantic-text-primary)]"}`}>
                    {s.contrast}
                  </span>
                </div>
                <div className="space-y-1 p-3">
                  <p className="text-sm font-semibold">{s.role}</p>
                  <p className="truncate font-mono text-xs text-[var(--semantic-text-secondary)]">{s.token}</p>
                  <p className="font-mono text-xs text-[var(--semantic-text-secondary)]">{s.oklch}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Typography Combinations */}
        <section aria-labelledby="mb-type" className="space-y-4">
          <h2 id="mb-type" className="text-xl font-semibold tracking-tight">
            2. Typography &amp; Hierarchy Specimens
          </h2>
          <div className="space-y-5 rounded-2xl border border-[var(--semantic-border-subtle)] bg-[var(--semantic-bg-surface)] p-6">
            <div>
              <span className="font-mono text-xs text-[var(--semantic-text-secondary)]">Display / Hero H1</span>
              <p className="mt-1 text-4xl font-bold tracking-tight">
                Distinctive craft, engineered to ship cleanly.
              </p>
            </div>
            <div className="grid gap-4 border-t border-[var(--semantic-border-subtle)] pt-4 md:grid-cols-2">
              <div>
                <span className="font-mono text-xs text-[var(--semantic-text-secondary)]">Body Copy (65ch measure)</span>
                <p className="mt-1 max-w-[65ch] text-base leading-relaxed text-[var(--semantic-text-secondary)]">
                  Every surface, type scale step, and spacing interval follows the 4px rhythm and verified WCAG 2.2 AA contrast ratios across both themes.
                </p>
              </div>
              <div>
                <span className="font-mono text-xs text-[var(--semantic-text-secondary)]">Tabular Mono Metadata</span>
                <p className="mt-1 font-mono text-sm tabular-nums text-[var(--semantic-text-primary)]">
                  01 · 1440×900 · 18.85:1 AA+ · 220ms spring
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Pulled Component Library Quick-Links + Live Specimens */}
        <section aria-labelledby="mb-components" className="space-y-4">
          <h2 id="mb-components" className="text-xl font-semibold tracking-tight">
            3. Selected Component &amp; Icon Libraries (Clickable Quick-Links)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickLinks.map((q) => (
              <a
                key={`${q.library}-${q.component}`}
                href={q.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-[var(--semantic-border-subtle)] bg-[var(--semantic-bg-surface)] p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--semantic-focus-ring)]"
              >
                <div className="space-y-1">
                  <span className="font-mono text-xs uppercase tracking-wider text-[var(--semantic-text-secondary)]">
                    {q.role} · {q.library}
                  </span>
                  <p className="text-base font-semibold group-hover:underline">{q.component}</p>
                </div>
                <span className="mt-3 truncate font-mono text-xs text-[var(--semantic-text-secondary)]">
                  {q.docsUrl}
                </span>
              </a>
            ))}
          </div>
          {liveSpecimens && (
            <div className="rounded-2xl border border-[var(--semantic-border-subtle)] bg-[var(--semantic-bg-surface)] p-6">
              {liveSpecimens}
            </div>
          )}
        </section>

        {/* 4. Icon Specimens */}
        {iconSpecimens && (
          <section aria-labelledby="mb-icons" className="space-y-4">
            <h2 id="mb-icons" className="text-xl font-semibold tracking-tight">
              4. Priority 1–5 Icon Specimens
            </h2>
            <div className="rounded-2xl border border-[var(--semantic-border-subtle)] bg-[var(--semantic-bg-surface)] p-6">
              {iconSpecimens}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
export default MoodboardTemplate;
