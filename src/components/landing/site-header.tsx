"use client";

import { useRef, useState, type RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, RotateCcw, Send, Snowflake, Star, TreePine, X } from "lucide-react";
import { ROADMAP_LEVELS } from "@/data/roadmap";
import type { Language, UiCopy } from "@/data/i18n";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useMagnetic } from "@/components/motion/interactions";
import { cn } from "@/lib/utils";

export type ActiveSection = "hero" | "journey" | "level-0" | "level-1" | "level-2" | "resources";

const LEVEL_COLORS = ["var(--mint)", "var(--indigo)", "var(--violet)"] as const;

export function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

type Overall = { completed: number; total: number; percent: number };

type SiteHeaderProps = {
  lang: Language;
  setLang: (lang: Language) => void;
  t: UiCopy;
  overall: Overall;
  levelStats: Record<string, Overall>;
  activeSection: ActiveSection;
  onNavigate: (id: string) => void;
  onReset: () => void;
  chipRef: RefObject<HTMLButtonElement | null>;
  festive: boolean;
  onToggleFestive: () => void;
};

const LIGHT_COUNT = 44;

/** Twinkling string lights hanging from the header's bottom edge (festive only, decorative). */
function StringLights() {
  return (
    <div aria-hidden="true" className="festive-lights festive-only flex">
      {Array.from({ length: LIGHT_COUNT }, (_, i) => (
        <span key={i}>
          <i style={{ ["--delay" as string]: `${((i * 0.73) % 2.6).toFixed(2)}s` }} />
        </span>
      ))}
    </div>
  );
}

function FestiveToggle({
  festive,
  onToggle,
  t,
  className,
  withLabel = false,
}: {
  festive: boolean;
  onToggle: () => void;
  t: UiCopy;
  className?: string;
  withLabel?: boolean;
}) {
  const Icon = festive ? TreePine : Snowflake;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={festive}
      aria-label={withLabel ? undefined : t.festive.toggleLabel}
      title={festive ? t.festive.toggleOn : t.festive.toggleOff}
      className={cn(
        "festive-dust inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card/75 text-muted-foreground shadow-xs backdrop-blur-md transition-colors hover:text-foreground",
        festive && "border-[color-mix(in_srgb,var(--holly)_40%,transparent)] text-[var(--pine)]",
        className,
      )}
    >
      <Icon className={cn("size-4", festive && "drop-shadow-[0_0_6px_var(--gold-bright)]")} aria-hidden="true" />
      {withLabel && <span>{t.festive.toggleLabel}</span>}
    </button>
  );
}

const NAV_LINK =
  "relative whitespace-nowrap py-1 transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-center after:scale-x-0 after:bg-[image:var(--aurora-gradient)] after:transition-transform after:duration-300 hover:text-foreground hover:after:scale-x-100";

export function SiteHeader({
  lang,
  setLang,
  t,
  overall,
  levelStats,
  activeSection,
  onNavigate,
  onReset,
  chipRef,
  festive,
  onToggleFestive,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pendingNavRef = useRef<string | null>(null);
  useMagnetic(chipRef, { strength: 0.2, maxShift: 6 });

  const allDone = overall.total > 0 && overall.completed === overall.total;

  const navItems: { id: string; key: ActiveSection; label: string; title?: string }[] = [
    { id: "journey", key: "journey", label: t.nav.journey },
    ...ROADMAP_LEVELS.map((level, index) => ({
      id: level.id,
      key: `level-${index}` as ActiveSection,
      label: t.nav.levelShort[index] ?? `L${index + 1}`,
      title: t.levels[level.id]?.title ?? level.title,
    })),
    { id: "resource-explorer", key: "resources", label: t.nav.resources },
  ];

  const navigateFromMenu = (id: string) => {
    pendingNavRef.current = id;
    setMenuOpen(false);
  };

  return (
    <header
      data-hero-intro
      data-intro-header
      className="sticky top-0 z-30 border-b border-border/80 bg-background/72 backdrop-blur-xl"
    >
      <div className="page-container flex h-14 items-center justify-between gap-2 sm:h-16 sm:gap-4">
        <Logo href="#portal-hero" className="min-w-0" />

        {/* Desktop nav (≥1024px) */}
        <nav
          aria-label="Roadmap navigation"
          className="hidden items-center gap-5 text-[13px] font-medium text-muted-foreground lg:flex xl:gap-6"
        >
          {navItems.map(item => (
            <a
              key={item.id}
              href={`#${item.id}`}
              title={item.title}
              onClick={e => {
                e.preventDefault();
                onNavigate(item.id);
              }}
              aria-current={activeSection === item.key ? "location" : undefined}
              className={cn(NAV_LINK, activeSection === item.key && "text-foreground after:scale-x-100")}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Compact progress chip */}
          <button
            ref={chipRef}
            type="button"
            onClick={() => onNavigate("journey")}
            aria-label={`Learning progress: ${overall.completed} of ${overall.total} steps completed`}
            className={cn(
              "festive-dust inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card/75 pr-2.5 pl-1 font-mono text-[11px] font-medium text-foreground shadow-xs backdrop-blur-md transition-[border-color,box-shadow] duration-200 hover:border-[color-mix(in_srgb,var(--mint)_45%,transparent)]",
              allDone && "border-[color-mix(in_srgb,var(--dawn)_40%,transparent)]",
            )}
          >
            <span data-magnetic-inner className="inline-flex">
              <ProgressRing
                percent={overall.percent}
                size={22}
                stroke={2.5}
                color={allDone ? "var(--dawn)" : "var(--mint)"}
              >
                <span
                  className={cn(
                    "breathe-dot size-1 rounded-full bg-mint",
                    allDone && "bg-dawn",
                  )}
                />
              </ProgressRing>
            </span>
            <span className="tabular-nums">
              {overall.completed} / {overall.total}
              <span className="sr-only xl:not-sr-only"> {t.nav.stepsLabel}</span>
            </span>
          </button>

          {/* Language */}
          <div
            role="group"
            aria-label="Switch language"
            className="inline-flex h-8 items-center rounded-full border border-border bg-card/75 p-0.5 shadow-xs backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap transition-colors sm:px-2.5",
                lang === "en"
                  ? "bg-mint-soft text-foreground shadow-[0_0_14px_-6px_var(--mint)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("my")}
              aria-pressed={lang === "my"}
              lang="my"
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors sm:px-2.5",
                lang === "my"
                  ? "bg-mint-soft text-foreground shadow-[0_0_14px_-6px_var(--mint)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              မြန်မာ
            </button>
          </div>

          <FestiveToggle festive={festive} onToggle={onToggleFestive} t={t} className="hidden size-8 sm:inline-flex" />
          <ThemeToggle className="size-8" />

          {/* Menu sheet (<1024px) */}
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label={t.menu.open}
                className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card/75 text-muted-foreground shadow-xs backdrop-blur-md transition-colors hover:text-foreground lg:hidden"
              >
                <Menu className="size-4" aria-hidden="true" />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="menu-overlay fixed inset-0 z-50 bg-background/55 backdrop-blur-sm" />
              <Dialog.Content
                data-lenis-prevent
                onCloseAutoFocus={e => {
                  const id = pendingNavRef.current;
                  if (id) {
                    e.preventDefault();
                    pendingNavRef.current = null;
                    requestAnimationFrame(() => onNavigate(id));
                  }
                }}
                className="menu-sheet dimension-glass-strong bg-background! fixed top-0 right-0 bottom-0 z-50 flex w-[min(22rem,88vw)] flex-col gap-6 overflow-y-auto rounded-l-3xl p-5 outline-none"
              >
                <div className="flex items-center justify-between">
                  <Dialog.Title className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-mint">
                    {t.menu.title}
                  </Dialog.Title>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label={t.menu.close}
                      className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card/70 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>
                <Dialog.Description className="sr-only">{t.menu.description}</Dialog.Description>

                <nav aria-label="Menu navigation">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {t.menu.navHeading}
                  </p>
                  <ul className="space-y-1">
                    {navItems.map((item, i) => {
                      const levelIndex = i - 1;
                      const level = ROADMAP_LEVELS[levelIndex];
                      const stats = level ? levelStats[level.id] : undefined;
                      return (
                        <li key={item.id}>
                          <a
                            href={`#${item.id}`}
                            onClick={e => {
                              e.preventDefault();
                              navigateFromMenu(item.id);
                            }}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-sm text-foreground/90 transition-colors hover:border-border hover:bg-card/60",
                              activeSection === item.key && "pill-active",
                              lang === "my" && "leading-[1.7]",
                            )}
                          >
                            {stats ? (
                              <ProgressRing percent={stats.percent} size={22} stroke={2.5} color={LEVEL_COLORS[levelIndex]} />
                            ) : (
                              <span className="size-[22px] shrink-0 rounded-full border border-border/80" aria-hidden="true" />
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium">{item.title ?? item.label}</span>
                              {stats && (
                                <span className="block font-mono text-[10px] text-muted-foreground">
                                  {item.label} · {stats.completed}/{stats.total}
                                </span>
                              )}
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {t.menu.progressHeading}
                  </p>
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-card/50 px-3 py-3">
                    <ProgressRing percent={overall.percent} size={36} stroke={3.5} color="var(--mint)" />
                    <div className="min-w-0 flex-1 font-mono text-[11px] text-muted-foreground">
                      <p className="text-sm font-semibold text-foreground tabular-nums">{overall.percent}%</p>
                      <p>
                        {overall.completed} / {overall.total} {t.hud.stepsWord}
                      </p>
                    </div>
                    {overall.completed > 0 && (
                      <button
                        type="button"
                        onClick={onReset}
                        aria-label="Reset local learning progress"
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-card/60 px-2.5 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                      >
                        <RotateCcw className="size-3" aria-hidden="true" />
                        {t.hud.reset}
                      </button>
                    )}
                  </div>
                </div>

                <FestiveToggle
                  festive={festive}
                  onToggle={onToggleFestive}
                  t={t}
                  withLabel
                  className={cn("h-10 w-full justify-start px-4 text-sm font-medium", lang === "my" && "leading-[1.7]")}
                />

                <div className="mt-auto">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {t.menu.linksHeading}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={t.footer.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1.5 font-mono text-xs text-foreground transition-colors hover:border-[color-mix(in_srgb,var(--aurora-2)_45%,transparent)]"
                    >
                      <GitHubIcon className="size-3.5" />
                      <Star className="size-3 text-dawn transition-transform group-hover:rotate-12" aria-hidden="true" />
                      {t.footer.starOnGithub}
                    </a>
                    <a
                      href={t.footer.contactUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint-soft/70 px-3 py-1.5 font-mono text-xs text-foreground transition-colors hover:border-mint/60"
                    >
                      <Send className="size-3 text-mint" aria-hidden="true" />
                      {t.footer.contactHandle}
                    </a>
                  </div>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
      <div className="hairline-beam" aria-hidden="true" />
      <StringLights />
    </header>
  );
}
