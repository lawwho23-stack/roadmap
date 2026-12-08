"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  PlayCircle,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type { DifficultyLevel, ResourceFormat, RoadmapStep } from "@/data/roadmap";
import type { Language, UiCopy } from "@/data/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatDuration } from "@/lib/utils";

type ResourceExplorerProps = {
  steps: readonly RoadmapStep[];
  completedSet: ReadonlySet<string>;
  bookmarkedSet: ReadonlySet<string>;
  lang: Language;
  t: UiCopy;
  onToggleComplete: (resourceId: string, levelIndex: number) => void;
  onToggleBookmark: (resourceId: string) => void;
};

type DifficultyFilter = "all" | DifficultyLevel;
type FormatFilter = "all" | "video" | "documentation" | "course";
type StatusFilter = "all" | "saved" | "incomplete" | "completed";

const FORMAT_ICONS: Record<ResourceFormat, typeof PlayCircle> = {
  video: PlayCircle,
  documentation: FileText,
  course: GraduationCap,
  article: BookOpen,
  website: Globe,
};

const LEVEL_PILL_STYLES: Record<number, string> = {
  1: "border-mint/30 bg-mint-soft text-mint",
  2: "border-indigo/30 bg-indigo-soft text-indigo",
  3: "border-violet/30 bg-violet-soft text-violet",
};

export function ResourceExplorer({
  steps,
  completedSet,
  bookmarkedSet,
  lang,
  t,
  onToggleComplete,
  onToggleBookmark,
}: ResourceExplorerProps) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [format, setFormat] = useState<FormatFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  const difficultyOptions: { value: DifficultyFilter; label: string }[] = [
    { value: "all", label: t.explorer.all },
    { value: "beginner", label: t.step.difficulties.beginner },
    { value: "intermediate", label: t.step.difficulties.intermediate },
    { value: "advanced", label: t.step.difficulties.advanced },
  ];

  const formatOptions: { value: FormatFilter; label: string }[] = [
    { value: "all", label: t.explorer.all },
    { value: "video", label: t.step.formats.video },
    { value: "documentation", label: t.step.formats.documentation },
    { value: "course", label: t.step.formats.course },
  ];

  const statusOptions: { value: StatusFilter; label: string }[] = [
    { value: "all", label: t.explorer.all },
    { value: "saved", label: t.explorer.saved },
    { value: "incomplete", label: t.explorer.incomplete },
    { value: "completed", label: t.explorer.completed },
  ];

  const hasActiveFilters =
    query.trim().length > 0 || difficulty !== "all" || format !== "all" || status !== "all";

  const filteredSteps = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return steps.filter(step => {
      const { resource } = step;

      if (difficulty !== "all" && resource.level !== difficulty) return false;
      if (format !== "all" && resource.format !== format) return false;

      if (status === "saved" && !bookmarkedSet.has(resource.id)) return false;
      if (status === "completed" && !completedSet.has(resource.id)) return false;
      if (status === "incomplete" && completedSet.has(resource.id)) return false;

      if (normalizedQuery.length > 0) {
        const haystack = [
          resource.title,
          resource.source,
          resource.description,
          step.learnedPart,
          step.levelTitle,
          step.stepCode,
          ...resource.tags,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });
  }, [steps, query, difficulty, format, status, bookmarkedSet, completedSet]);

  function clearFilters() {
    setQuery("");
    setDifficulty("all");
    setFormat("all");
    setStatus("all");
  }

  return (
    <section
      id="resource-explorer"
      aria-labelledby="resource-explorer-title"
      className="scroll-mt-36 space-y-6"
    >
      {/* Header + Search + Filters Panel */}
      <div className="dimension-glass-strong relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] accent-beam-indigo"
        />

        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">{t.explorer.eyebrow}</p>
            <h2
              id="resource-explorer-title"
              className={cn(
                "mt-2 text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl",
                lang === "my" && "leading-[1.55] tracking-normal",
              )}
            >
              {t.explorer.title}
            </h2>
            <p
              className={cn(
                "mt-1.5 max-w-2xl text-sm text-muted-foreground",
                lang === "my" && "leading-[1.75]",
              )}
            >
              {t.explorer.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span>{t.explorer.showingCount(filteredSteps.length, steps.length)}</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] text-foreground transition-colors hover:border-foreground/25"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                {t.explorer.clearFilters}
              </button>
            )}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative mt-6">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t.explorer.searchPlaceholder}
            aria-label={t.explorer.searchPlaceholder}
            className="h-11 w-full rounded-xl border border-input bg-background/70 pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground/75 transition-colors focus:border-primary/60 focus:outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t.explorer.clearFilters}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Filter Pill Groups */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-6 lg:gap-y-3">
          {/* Difficulty */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.explorer.difficultyLabel}>
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.explorer.difficultyLabel}
            </span>
            {difficultyOptions.map(option => {
              const active = difficulty === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDifficulty(option.value)}
                  className={cn(
                    "rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-all",
                    active
                      ? "border-primary/45 bg-mint-soft text-primary shadow-xs"
                      : "border-border bg-background/45 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Format */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.explorer.formatLabel}>
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.explorer.formatLabel}
            </span>
            {formatOptions.map(option => {
              const active = format === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFormat(option.value)}
                  className={cn(
                    "rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-all",
                    active
                      ? "border-indigo/45 bg-indigo-soft text-indigo shadow-xs"
                      : "border-border bg-background/45 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Status */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.explorer.statusLabel}>
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {t.explorer.statusLabel}
            </span>
            {statusOptions.map(option => {
              const active = status === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(option.value)}
                  className={cn(
                    "rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-all",
                    active
                      ? "border-violet/45 bg-violet-soft text-violet shadow-xs"
                      : "border-border bg-background/45 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Grid or Empty State */}
      {filteredSteps.length === 0 ? (
        <div className="dimension-glass rounded-3xl px-6 py-14 text-center">
          <p className={cn("text-base font-medium text-foreground", lang === "my" && "leading-[1.75]")}>
            {t.explorer.emptyTitle}
          </p>
          <p className={cn("mt-1.5 text-sm text-muted-foreground", lang === "my" && "leading-[1.75]")}>
            {t.explorer.emptyDescription}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={clearFilters} className="mt-5 rounded-full">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            {t.explorer.clearFilters}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredSteps.map(step => {
            const { resource } = step;
            const completed = completedSet.has(resource.id);
            const bookmarked = bookmarkedSet.has(resource.id);
            const FormatIcon = FORMAT_ICONS[resource.format];
            const formatLabel = t.step.formats[resource.format];
            const levelPill = LEVEL_PILL_STYLES[step.levelNumber] ?? LEVEL_PILL_STYLES[1];

            return (
              <article
                key={resource.id}
                className={cn(
                  "dimension-glass flex flex-col justify-between rounded-2xl p-5 transition-all duration-200",
                  completed ? "border-mint/30 ring-1 ring-mint/15" : "hover:border-foreground/18",
                )}
              >
                <div>
                  {/* Top Row: Level + Step + Format + Duration */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em]",
                        levelPill,
                      )}
                    >
                      {t.explorer.levelStepTag(`0${step.levelNumber}`, step.stepCode)}
                    </span>

                    <Badge variant="outline" className="gap-1 bg-background/50 text-[10px]">
                      <FormatIcon className="size-3" aria-hidden="true" />
                      {formatLabel}
                    </Badge>

                    <Badge variant="outline" className="gap-1 bg-background/50 text-[10px]">
                      <Clock className="size-3" aria-hidden="true" />
                      {formatDuration(resource.durationMinutes)}
                    </Badge>
                  </div>

                  {/* Title & Source */}
                  <h3 className="mt-3 text-base font-medium leading-snug tracking-[-0.02em] text-foreground">
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-baseline gap-1 transition-colors hover:text-primary"
                    >
                      <span>{resource.title}</span>
                      <ArrowUpRight className="inline size-3.5 shrink-0 translate-y-0.5 text-muted-foreground" aria-hidden="true" />
                    </a>
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">{resource.source}</p>

                  {/* Learned part */}
                  <p
                    className={cn(
                      "mt-3 text-[13px] leading-relaxed text-muted-foreground",
                      lang === "my" && "leading-[1.75]",
                    )}
                  >
                    {step.learnedPart}
                  </p>

                  {/* Tags */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {resource.tags.slice(0, 4).map(tag => (
                      <span
                        key={tag}
                        className="rounded-md border border-border/80 bg-background/45 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleComplete(resource.id, step.levelNumber - 1)}
                      aria-pressed={completed}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                        completed
                          ? "border-success-border bg-success-bg text-success-foreground"
                          : "border-border bg-background/45 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                      )}
                    >
                      <Check className="size-3" aria-hidden="true" />
                      {completed ? t.step.completed : t.step.markComplete}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(resource.id)}
                      aria-pressed={bookmarked}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                        bookmarked
                          ? "border-indigo/35 bg-indigo-soft text-indigo"
                          : "border-border bg-background/45 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                      )}
                    >
                      {bookmarked ? (
                        <>
                          <BookmarkCheck className="size-3" aria-hidden="true" />
                          {t.step.saved}
                        </>
                      ) : (
                        <>
                          <Bookmark className="size-3" aria-hidden="true" />
                          {t.step.save}
                        </>
                      )}
                    </button>
                  </div>

                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-primary transition-opacity hover:opacity-80"
                  >
                    {t.step.openResource}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
