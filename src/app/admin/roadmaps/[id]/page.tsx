import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminRoadmap } from "@/lib/admin-queries";
import { attachResource, unlinkResource } from "@/lib/admin-actions";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RoadmapForm, SectionForm, MoveControls } from "@/components/admin/content-forms";
import { ActionForm, Field, selectClass } from "@/components/admin/action-form";

export default async function AdminRoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getAdminRoadmap(id);
  if (!item) notFound();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Roadmap editor"
        title={item.title}
        description="Define each part, write your experience notes, and map every part to the exact source that taught it."
      >
        <Button asChild variant="outline">
          <Link href="/admin/roadmaps">All roadmaps</Link>
        </Button>
      </PageHeader>

      <Card>
        <CardHeader>
          <CardTitle>Roadmap details</CardTitle>
        </CardHeader>
        <CardContent>
          <RoadmapForm item={item} />
        </CardContent>
      </Card>

      <div className="space-y-6">
        {item.sections.map((s, index) => (
          <Card key={s.id}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="mb-1.5 font-mono text-xs uppercase tracking-wider text-primary">
                    Part {String(index + 1).padStart(2, "0")}
                    {s.estimatedTime ? ` · ${s.estimatedTime}` : ""}
                  </p>
                  <CardTitle>{s.title}</CardTitle>
                </div>
                <MoveControls kind="section" id={s.id} parentId={id} />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <details className="rounded-lg border border-border bg-surface p-4">
                <summary className="cursor-pointer text-sm font-medium text-foreground">
                  Edit part guidance, my experience &amp; what I built
                </summary>
                <div className="mt-5">
                  <SectionForm roadmapId={id} item={s} />
                </div>
              </details>

              <div className="space-y-4">
                {s.resources.map((r, resourceIndex) => (
                  <div key={r.id} className="space-y-4 rounded-xl border border-border bg-surface/70 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{resourceIndex + 1}.</span>
                        <Link href={`/admin/resources/${r.id}`} className="font-semibold text-foreground hover:text-primary">
                          {r.title}
                        </Link>
                        {r.source && <Badge variant="secondary">{r.source}</Badge>}
                        <Badge variant="outline">{r.status}</Badge>
                        <Badge variant={r.required ? "default" : "outline"}>{r.required ? "Required" : "Optional"}</Badge>
                      </div>
                      <MoveControls kind="resource" id={r.id} parentId={s.id} />
                    </div>

                    <ActionForm action={attachResource} submitLabel="Save source mapping" compact>
                      <input type="hidden" name="sectionId" value={s.id} />
                      <input type="hidden" name="resourceId" value={r.id} />
                      <div className="grid gap-3 pt-1">
                        <Field
                          htmlFor={`${s.id}-${r.id}-learnedPart`}
                          label="Exact part learned from this source"
                        >
                          <Input
                            id={`${s.id}-${r.id}-learnedPart`}
                            name="learnedPart"
                            defaultValue={r.learnedPart}
                            placeholder="e.g. Sections 2–3: Workflows vs. Agent loops, or Minutes 12:00–28:30"
                            maxLength={400}
                          />
                        </Field>
                        <Field
                          htmlFor={`${s.id}-${r.id}-whyThisSource`}
                          label="Why this source for this part"
                        >
                          <Textarea
                            id={`${s.id}-${r.id}-whyThisSource`}
                            name="whyThisSource"
                            defaultValue={r.whyThisSource}
                            placeholder="Explain what made this source click for this exact part and what to pay attention to."
                            maxLength={4000}
                            rows={2}
                          />
                        </Field>
                        <label className="flex items-center gap-2 text-sm text-foreground">
                          <input type="checkbox" name="required" defaultChecked={r.required} className="size-4" />
                          Required for progress
                        </label>
                      </div>
                    </ActionForm>

                    <div className="border-t border-border pt-3">
                      <ActionForm action={unlinkResource} submitLabel="Remove from section" compact destructive>
                        <input type="hidden" name="sectionId" value={s.id} />
                        <input type="hidden" name="resourceId" value={r.id} />
                      </ActionForm>
                    </div>
                  </div>
                ))}
              </div>

              {item.resources.length ? (
                <div className="rounded-xl border border-dashed border-border bg-surface/40 p-4 sm:p-5">
                  <ActionForm action={attachResource} submitLabel="Attach resource">
                    <input type="hidden" name="sectionId" value={s.id} />
                    <Field label="Add an existing source to this part" htmlFor={`${s.id}-resource`}>
                      <select id={`${s.id}-resource`} className={selectClass} name="resourceId" required defaultValue="">
                        <option value="" disabled>
                          Select a resource
                        </option>
                        {item.resources
                          .filter(r => !s.resources.some(existing => existing.id === r.id))
                          .map(r => (
                            <option key={r.id} value={r.id}>
                              {r.title} ({r.source}) · {r.status}
                            </option>
                          ))}
                      </select>
                    </Field>
                    <Field
                      htmlFor={`${s.id}-new-learnedPart`}
                      label="Exact part learned from this source"
                      hint="Specify the exact chapter, doc section, or video segment that taught this part."
                    >
                      <Input
                        id={`${s.id}-new-learnedPart`}
                        name="learnedPart"
                        placeholder="e.g. Chapter 2: Context budgets & compaction"
                        maxLength={400}
                      />
                    </Field>
                    <Field
                      htmlFor={`${s.id}-new-whyThisSource`}
                      label="Why this source for this part"
                    >
                      <Textarea
                        id={`${s.id}-new-whyThisSource`}
                        name="whyThisSource"
                        placeholder="Why did this source work best for learning this part?"
                        maxLength={4000}
                        rows={2}
                      />
                    </Field>
                    <label className="flex items-center gap-2 text-sm text-foreground">
                      <input type="checkbox" name="required" defaultChecked className="size-4" />
                      Required for roadmap progress
                    </label>
                  </ActionForm>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Create resources in the{" "}
                  <Link className="text-primary hover:underline" href="/admin/resources/new">
                    resource editor
                  </Link>{" "}
                  before attaching them here.
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add a section</CardTitle>
          <CardDescription>
            Each section represents one ordered part of your roadmap—with your experience notes and mapped learning sources.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SectionForm roadmapId={id} />
        </CardContent>
      </Card>
    </div>
  );
}
