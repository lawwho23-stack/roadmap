import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getAdminRoadmaps } from "@/lib/admin-queries";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RoadmapForm, MoveControls } from "@/components/admin/content-forms";

export default async function AdminRoadmapsPage() {
  const items = await getAdminRoadmaps();
  return <div className="space-y-8"><PageHeader eyebrow="Content" title="Learning roadmaps" description="Create a learning path, then add ordered sections and the right resources for each step." />
    <Card><CardHeader><CardTitle>Create a roadmap</CardTitle><CardDescription>Start as a draft and publish when the path is ready.</CardDescription></CardHeader><CardContent><RoadmapForm /></CardContent></Card>
    {items.length ? <div className="space-y-4">{items.map(item => <Card key={item.id}><CardContent className="flex flex-wrap items-start justify-between gap-5 pt-6"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-3"><Link className="text-lg font-semibold hover:text-primary" href={`/admin/roadmaps/${item.id}`}>{item.title}</Link><Badge variant="outline">{item.status}</Badge></div><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{item.description || "No description yet."}</p><p className="mt-2 font-mono text-sm text-muted-foreground">/{item.slug}</p></div><div className="space-y-3"><Button asChild variant="outline"><Link href={`/admin/roadmaps/${item.id}`}>Edit roadmap</Link></Button><MoveControls kind="roadmap" id={item.id} /></div></CardContent></Card>)}</div> : <EmptyState icon={BookOpen} title="Your first roadmap starts here" description="Create a roadmap above, then organise your selected links into sections." />}
  </div>;
}
