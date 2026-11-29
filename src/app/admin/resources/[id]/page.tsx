import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminResource } from "@/lib/admin-queries";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ResourceForm } from "@/components/admin/content-forms";

export default async function AdminResourcePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = id === "new" ? undefined : await getAdminResource(id);
  if (item === null) notFound();
  return <div className="space-y-7"><PageHeader eyebrow="Resource editor" title={item ? "Edit resource" : "Add a resource"} description="Keep the original link and add your own guidance to help members use it well."><Button asChild variant="outline"><Link href="/admin/resources">All resources</Link></Button></PageHeader><Card><CardContent className="pt-6"><ResourceForm item={item} /></CardContent></Card></div>;
}
