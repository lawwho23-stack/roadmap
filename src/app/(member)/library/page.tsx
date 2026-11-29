import Link from "next/link";
import { ChevronDown, Filter, Library, Search, SlidersHorizontal, X } from "lucide-react";
import { getResources } from "@/lib/queries";
import { ResourceCard } from "@/components/resource-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

type SearchParams = Record<string, string | string[] | undefined>;
const single = (value: string | string[] | undefined) => typeof value === "string" ? value : undefined;

function FilterSelect({ name, label, value, options }: { name: string; label: string; value?: string; options: { value: string; label: string }[] }) {
  return <div className="space-y-2"><label htmlFor={`filter-${name}`} className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</label><div className="relative"><select id={`filter-${name}`} name={name} defaultValue={value || ""} className="h-10 w-full appearance-none rounded-lg border border-white/10 bg-[#10141e] px-3 pr-9 text-sm text-slate-300 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"><option value="">All {label.toLowerCase()}</option>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-3 size-4 text-slate-500" aria-hidden="true" /></div></div>;
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const filters = { q: single(params.q), roadmap: single(params.roadmap), format: single(params.format), level: single(params.level), tag: single(params.tag), access: single(params.access), page: Math.max(1, Number.parseInt(single(params.page) || "1", 10) || 1) };
  const result = await getResources(filters);
  const activeFilters = Object.entries(filters).filter(([key, value]) => key !== "page" && !!value);
  function pageUrl(page: number) { const values = new URLSearchParams(); for (const [key, value] of activeFilters) values.set(key, String(value)); values.set("page", String(page)); return `/library?${values}`; }
  return <div className="space-y-7"><PageHeader eyebrow="YOUR CURATED COLLECTION" title="The resource library." description="Find the right explanation, tutorial, or reference for your next step." />
    <form method="get" action="/library" className="rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><label htmlFor="resource-search" className="sr-only">Search resources</label><Search aria-hidden="true" className="absolute left-3.5 top-3 size-4 text-slate-500" /><Input id="resource-search" type="search" name="q" defaultValue={filters.q} placeholder="Search topics, tools, and resources…" maxLength={200} className="pl-10" /></div><Button type="submit"><Filter className="size-4" aria-hidden="true" />Apply filters</Button></div>
      <details className="group mt-4" open={activeFilters.some(([key]) => key !== "q")}><summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-sm text-sm font-medium text-slate-400 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400 [&::-webkit-details-marker]:hidden"><SlidersHorizontal className="size-3.5" aria-hidden="true" />Refine your search<ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden="true" /></summary><div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <FilterSelect name="roadmap" label="Roadmaps" value={filters.roadmap} options={result.roadmaps.map(roadmap => ({ value: roadmap.slug, label: roadmap.title }))} />
        <FilterSelect name="format" label="Formats" value={filters.format} options={[{ value: "video", label: "Video" }, { value: "article", label: "Article" }, { value: "documentation", label: "Documentation" }, { value: "course", label: "Course" }, { value: "website", label: "Website" }]} />
        <FilterSelect name="level" label="Levels" value={filters.level} options={[{ value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }, { value: "advanced", label: "Advanced" }]} />
        <FilterSelect name="tag" label="Tags" value={filters.tag} options={result.tags.map(tag => ({ value: tag, label: tag }))} />
        <FilterSelect name="access" label="External access" value={filters.access} options={[{ value: "free", label: "Free resource" }, { value: "paid", label: "External payment required" }]} />
      </div></details>
    </form>
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-400"><span className="font-medium text-slate-200">{result.total}</span> {result.total === 1 ? "resource" : "resources"}{filters.q && <> matching <span className="text-slate-200">“{filters.q}”</span></>}</p>{activeFilters.length > 0 && <Link href="/library" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"><X className="size-3.5" aria-hidden="true" />Clear filters</Link>}</div>
    {result.resources.length ? <div className="space-y-3">{result.resources.map(resource => <ResourceCard key={resource.id} resource={resource} />)}</div> : activeFilters.length ? <EmptyState icon={Search} title="No resources match yet" description="Try a different search or remove a filter to broaden the results."><Button asChild variant="outline"><Link href="/library">Clear search and filters</Link></Button></EmptyState> : <EmptyState icon={Library} title="Your library is being curated" description="Selected videos, articles, and documentation will appear here as your curator adds them." />}
    {result.totalPages > 1 && <nav aria-label="Resource pages" className="flex items-center justify-between gap-4 border-t border-white/10 pt-5">{result.page > 1 ? <Button asChild variant="outline" size="sm"><Link href={pageUrl(result.page - 1)}>Previous</Link></Button> : <Button variant="outline" size="sm" disabled>Previous</Button>}<p className="text-sm text-slate-400">Page {result.page} of {result.totalPages}</p>{result.page < result.totalPages ? <Button asChild variant="outline" size="sm"><Link href={pageUrl(result.page + 1)}>Next</Link></Button> : <Button variant="outline" size="sm" disabled>Next</Button>}</nav>}
  </div>;
}
