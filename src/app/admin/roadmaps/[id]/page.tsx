import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminRoadmap } from "@/lib/admin-queries";
import { attachResource, unlinkResource } from "@/lib/admin-actions";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RoadmapForm, SectionForm, MoveControls } from "@/components/admin/content-forms";
import { ActionForm, Field, selectClass } from "@/components/admin/action-form";

export default async function AdminRoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getAdminRoadmap(id);
  if (!item) notFound();
  return <div className="space-y-8"><PageHeader eyebrow="Roadmap editor" title={item.title} description="Define the path and place your resources in a useful learning order."><Button asChild variant="outline"><Link href="/admin/roadmaps">All roadmaps</Link></Button></PageHeader>
    <Card><CardHeader><CardTitle>Roadmap details</CardTitle></CardHeader><CardContent><RoadmapForm item={item} /></CardContent></Card>
    <div className="space-y-6">{item.sections.map((s, index) => <Card key={s.id}><CardHeader><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="mb-2 text-sm text-muted-foreground">Section {index + 1}</p><CardTitle>{s.title}</CardTitle></div><MoveControls kind="section" id={s.id} parentId={id} /></div></CardHeader><CardContent className="space-y-6">
      <details className="rounded-lg border border-border p-4"><summary className="cursor-pointer text-sm font-medium">Edit section guidance</summary><div className="mt-5"><SectionForm roadmapId={id} item={s} /></div></details>
      <div className="space-y-3">{s.resources.map((r, resourceIndex) => <div key={r.id} className="space-y-4 rounded-lg border border-border bg-background/50 p-4"><div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">{resourceIndex + 1}.</span><Link href={`/admin/resources/${r.id}`} className="font-medium hover:text-primary">{r.title}</Link><Badge variant="outline">{r.status}</Badge><Badge variant="outline">{r.required ? "Required" : "Optional"}</Badge></div><div className="flex flex-wrap items-start gap-4"><MoveControls kind="resource" id={r.id} parentId={s.id} /><ActionForm action={attachResource} submitLabel="Update requirement" compact><input type="hidden" name="sectionId" value={s.id} /><input type="hidden" name="resourceId" value={r.id} /><label className="mb-2 flex items-center gap-2 text-sm"><input type="checkbox" name="required" defaultChecked={r.required} className="size-4 accent-blue-500" />Required for progress</label></ActionForm><ActionForm action={unlinkResource} submitLabel="Remove from section" compact destructive><input type="hidden" name="sectionId" value={s.id} /><input type="hidden" name="resourceId" value={r.id} /></ActionForm></div></div>)}</div>
      {item.resources.length ? <div className="rounded-lg border border-dashed border-border p-4"><ActionForm action={attachResource} submitLabel="Attach resource"><input type="hidden" name="sectionId" value={s.id} /><Field label="Add an existing resource" htmlFor={`${s.id}-resource`}><select id={`${s.id}-resource`} className={selectClass} name="resourceId" required defaultValue=""><option value="" disabled>Select a resource</option>{item.resources.filter(r => !s.resources.some(existing => existing.id === r.id)).map(r => <option key={r.id} value={r.id}>{r.title} · {r.status}</option>)}</select></Field><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="required" defaultChecked className="size-4 accent-blue-500" />Required for roadmap progress</label></ActionForm></div> : <p className="text-sm text-muted-foreground">Create resources in the <Link className="text-primary hover:underline" href="/admin/resources/new">resource editor</Link> before attaching them here.</p>}
    </CardContent></Card>)}</div>
    <Card><CardHeader><CardTitle>Add a section</CardTitle><CardDescription>Each section groups the resources for one stage of this roadmap.</CardDescription></CardHeader><CardContent><SectionForm roadmapId={id} /></CardContent></Card>
  </div>;
}
