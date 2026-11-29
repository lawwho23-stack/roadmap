import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ActionForm, Field, selectClass } from "@/components/admin/action-form";
import { saveRoadmap, saveResource, saveSection, moveItem } from "@/lib/admin-actions";
import type { roadmap, resource } from "@/db/schema";

export function RoadmapForm({ item }: { item?: typeof roadmap.$inferSelect }) {
  return <ActionForm action={saveRoadmap} submitLabel={item ? "Save roadmap" : "Create roadmap"}>
    {item && <input type="hidden" name="id" value={item.id} />}
    <div className="grid gap-5 sm:grid-cols-2"><Field htmlFor="roadmap-title" label="Title"><Input id="roadmap-title" name="title" defaultValue={item?.title} placeholder="Web Development" required minLength={2} maxLength={160} /></Field><Field htmlFor="roadmap-slug" label="URL slug" hint="Lowercase words separated by hyphens."><Input id="roadmap-slug" name="slug" defaultValue={item?.slug} placeholder="web-development" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={160} /></Field></div>
    <Field htmlFor="roadmap-description" label="Description"><Textarea id="roadmap-description" name="description" defaultValue={item?.description} placeholder="What will this roadmap help members learn?" maxLength={5000} rows={3} /></Field>
    <Field htmlFor="roadmap-status" label="Visibility"><select className={selectClass} id="roadmap-status" name="status" defaultValue={item?.status ?? "draft"}><option value="draft">Draft · admins only</option><option value="published">Published · active members</option><option value="archived">Archived · hidden</option></select></Field>
  </ActionForm>;
}

export function SectionForm({ roadmapId, item }: { roadmapId: string; item?: { id: string; title: string; description: string } }) {
  const prefix = item?.id ?? "new-section";
  return <ActionForm action={saveSection} submitLabel={item ? "Save section" : "Add section"}>
    <input type="hidden" name="roadmapId" value={roadmapId} />{item && <input type="hidden" name="id" value={item.id} />}
    <Field htmlFor={`${prefix}-title`} label="Section title"><Input id={`${prefix}-title`} name="title" defaultValue={item?.title} placeholder="Databases" minLength={2} maxLength={160} required /></Field>
    <Field htmlFor={`${prefix}-description`} label="Guidance"><Textarea id={`${prefix}-description`} name="description" defaultValue={item?.description} placeholder="Explain what to learn here and how these resources fit together." maxLength={5000} rows={3} /></Field>
  </ActionForm>;
}

export function MoveControls({ kind, id, parentId }: { kind: "roadmap" | "section" | "resource"; id: string; parentId?: string }) {
  return <div className="flex flex-wrap gap-2">{(["up", "down"] as const).map(direction => <ActionForm key={direction} action={moveItem} submitLabel={direction === "up" ? "Move up" : "Move down"} compact>
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} /><input type="hidden" name="parentId" value={parentId ?? ""} /><input type="hidden" name="direction" value={direction} />
  </ActionForm>)}</div>;
}

export function ResourceForm({ item }: { item?: typeof resource.$inferSelect }) {
  return <ActionForm action={saveResource} submitLabel={item ? "Save resource" : "Create resource"}>
    {item && <input type="hidden" name="id" value={item.id} />}
    <Field htmlFor="resource-title" label="Title"><Input id="resource-title" name="title" defaultValue={item?.title} required minLength={2} maxLength={240} placeholder="Use the resource’s original title" /></Field>
    <Field htmlFor="resource-url" label="Original link"><Input id="resource-url" name="url" type="url" defaultValue={item?.url} required maxLength={2000} placeholder="https://…" /></Field>
    <Field htmlFor="resource-source" label="Creator or source"><Input id="resource-source" name="source" defaultValue={item?.source} required maxLength={160} placeholder="Creator, publication, or documentation site" /></Field>
    <Field htmlFor="resource-description" label="Your explanation"><Textarea id="resource-description" name="description" defaultValue={item?.description} maxLength={10000} rows={5} placeholder="What does it teach, why did you choose it, and when should someone use it?" /></Field>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <Field htmlFor="resource-format" label="Format"><select id="resource-format" name="format" className={selectClass} defaultValue={item?.format ?? "article"}><option value="video">Video</option><option value="article">Article</option><option value="documentation">Documentation</option><option value="course">Course</option><option value="website">Website</option></select></Field>
      <Field htmlFor="resource-level" label="Difficulty"><select id="resource-level" name="level" className={selectClass} defaultValue={item?.level ?? "beginner"}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field>
      <Field htmlFor="resource-access" label="External access" hint="Whether the original website charges for this resource."><select id="resource-access" name="externalAccess" className={selectClass} defaultValue={item?.externalAccess ?? "free"}><option value="free">Free</option><option value="paid">Paid</option></select></Field>
      <Field htmlFor="resource-duration" label="Duration in minutes (optional)"><Input id="resource-duration" name="durationMinutes" type="number" min={1} max={100000} step={1} defaultValue={item?.durationMinutes ?? ""} /></Field>
      <Field htmlFor="resource-checked" label="Last checked (optional)"><Input id="resource-checked" name="lastCheckedAt" type="date" defaultValue={item?.lastCheckedAt?.toISOString().slice(0, 10) ?? ""} /></Field>
      <Field htmlFor="resource-status" label="Visibility"><select id="resource-status" name="status" className={selectClass} defaultValue={item?.status ?? "draft"}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></Field>
    </div>
    <Field htmlFor="resource-tags" label="Topic and tool tags" hint="Separate tags with commas. Up to 20 tags."><Input id="resource-tags" name="tags" defaultValue={item?.tags.join(", ")} placeholder="frontend, react, databases" /></Field>
  </ActionForm>;
}
