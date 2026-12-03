import Link from "next/link";
import { ChevronDown, Filter, Library, Search, SlidersHorizontal, X } from "lucide-react";
import { getResources } from "@/lib/queries";
import { ResourceCard } from "@/components/resource-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { MotionStagger } from "@/components/motion/primitives";

type SearchParams = Record<string, string | string[] | undefined>;
const single = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

function FilterSelect({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={`filter-${name}`} className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <select
          id={`filter-${name}`}
          name={name}
          defaultValue={value || ""}
          className="h-10 w-full appearance-none rounded-lg border border-input bg-surface/60 px-3 pr-9 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
        >
          <option value="">All {label.toLowerCase()}</option>
          {options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-muted-foreground" aria-hidden="true" />
      </div>
    </div>
  );
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const filters = {
    q: single(params.q),
    roadmap: single(params.roadmap),
    source: single(params.source),
    format: single(params.format),
    level: single(params.level),
    tag: single(params.tag),
    access: single(params.access),
    page: Math.max(1, Number.parseInt(single(params.page) || "1", 10) || 1),
  };
  const result = await getResources(filters);
  const activeFilters = Object.entries(filters).filter(([key, value]) => key !== "page" && !!value);

  function pageUrl(page: number) {
    const values = new URLSearchParams();
    for (const [key, value] of activeFilters) values.set(key, String(value));
    values.set("page", String(page));
    return `/library?${values}`;
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="CURATED SOURCES"
        title="The resource library."
        description="Every article, doc, video, and course I learned from—filter by creator, roadmap part, format, or tag."
      />

      <form method="get" action="/library" className="glass-panel rounded-xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="resource-search" className="sr-only">
              Search resources
            </label>
            <Search aria-hidden="true" className="absolute top-3.5 left-3.5 size-4 text-muted-foreground" />
            <Input
              id="resource-search"
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="Search topics, sources, notes, and tools…"
              maxLength={200}
              className="pl-10"
            />
          </div>
          <Button type="submit">
            <Filter className="size-4" aria-hidden="true" />
            Apply filters
          </Button>
        </div>

        <details className="group mt-4" open={activeFilters.some(([key]) => key !== "q")}>
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            Refine your search
            <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <FilterSelect
              name="source"
              label="Sources"
              value={filters.source}
              options={result.sources.map(source => ({ value: source, label: source }))}
            />
            <FilterSelect
              name="roadmap"
              label="Roadmaps"
              value={filters.roadmap}
              options={result.roadmaps.map(roadmap => ({ value: roadmap.slug, label: roadmap.title }))}
            />
            <FilterSelect
              name="format"
              label="Formats"
              value={filters.format}
              options={[
                { value: "video", label: "Video" },
                { value: "article", label: "Article" },
                { value: "documentation", label: "Documentation" },
                { value: "course", label: "Course" },
                { value: "website", label: "Website" },
              ]}
            />
            <FilterSelect
              name="level"
              label="Levels"
              value={filters.level}
              options={[
                { value: "beginner", label: "Beginner" },
                { value: "intermediate", label: "Intermediate" },
                { value: "advanced", label: "Advanced" },
              ]}
            />
            <FilterSelect
              name="tag"
              label="Tags"
              value={filters.tag}
              options={result.tags.map(tag => ({ value: tag, label: tag }))}
            />
            <FilterSelect
              name="access"
              label="External access"
              value={filters.access}
              options={[
                { value: "free", label: "Free resource" },
                { value: "paid", label: "External payment required" },
              ]}
            />
          </div>
        </details>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{result.total}</span>{" "}
          {result.total === 1 ? "resource" : "resources"}
          {filters.q && (
            <>
              {" "}
              matching <span className="font-medium text-foreground">“{filters.q}”</span>
            </>
          )}
          {filters.source && (
            <>
              {" "}
              from <span className="font-medium text-foreground">{filters.source}</span>
            </>
          )}
        </p>
        {activeFilters.length > 0 && (
          <Link href="/library" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <X className="size-3.5" aria-hidden="true" />
            Clear filters
          </Link>
        )}
      </div>

      {result.resources.length ? (
        <MotionStagger immediate className="space-y-3">
          {result.resources.map(resource => (
            <ResourceCard key={resource.id} resource={resource} />
          ))}
        </MotionStagger>
      ) : activeFilters.length ? (
        <EmptyState
          icon={Search}
          title="No resources match yet"
          description="Try a different search or remove a filter to broaden the results."
        >
          <Button asChild variant="outline">
            <Link href="/library">Clear search and filters</Link>
          </Button>
        </EmptyState>
      ) : (
        <EmptyState
          icon={Library}
          title="Your library is being curated"
          description="Selected videos, articles, and documentation will appear here as your curator adds them."
        />
      )}

      {result.totalPages > 1 && (
        <nav aria-label="Resource pages" className="flex items-center justify-between gap-4 border-t border-border pt-5">
          {result.page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageUrl(result.page - 1)}>Previous</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          <p className="font-mono text-xs text-muted-foreground">
            Page {result.page} of {result.totalPages}
          </p>
          {result.page < result.totalPages ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageUrl(result.page + 1)}>Next</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
