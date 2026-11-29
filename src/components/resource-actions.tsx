"use client";

import { Bookmark, Check, LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { toggleBookmark, toggleCompletion } from "@/lib/member-actions";

function ActionButton({ kind, active, compact }: { kind: "bookmark" | "complete"; active: boolean; compact: boolean }) {
  const { pending } = useFormStatus();
  const Icon = pending ? LoaderCircle : kind === "bookmark" ? Bookmark : Check;
  const label = kind === "bookmark" ? active ? "Remove bookmark" : "Bookmark resource" : active ? "Mark as incomplete" : "Mark as complete";
  return <Button type="submit" variant={active ? "secondary" : "outline"} size="sm" disabled={pending} aria-label={label} aria-pressed={active} title={label} className={active ? "border-blue-400/20 text-blue-300" : ""}>
    <Icon aria-hidden="true" className={`size-4 ${pending ? "animate-spin" : ""} ${kind === "bookmark" && active ? "fill-current" : ""}`} />
    {!compact && <span>{kind === "bookmark" ? active ? "Bookmarked" : "Bookmark" : active ? "Completed" : "Mark complete"}</span>}
  </Button>;
}

export function ResourceActions({ resourceId, bookmarked, completed, compact = false }: { resourceId: string; bookmarked: boolean; completed: boolean; compact?: boolean }) {
  return <div className="flex flex-wrap items-center gap-2">
    <form action={toggleBookmark}>
      <input type="hidden" name="resourceId" value={resourceId} />
      <input type="hidden" name="next" value={String(!bookmarked)} />
      <ActionButton kind="bookmark" active={bookmarked} compact={compact} />
    </form>
    <form action={toggleCompletion}>
      <input type="hidden" name="resourceId" value={resourceId} />
      <input type="hidden" name="next" value={String(!completed)} />
      <ActionButton kind="complete" active={completed} compact={compact} />
    </form>
  </div>;
}
