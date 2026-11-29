import type { ReactNode } from "react";
import { Inbox, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
export function EmptyState({ title, description, icon: Icon = Inbox, children, className }: { title: string; description?: string; icon?: LucideIcon; children?: ReactNode; className?: string }) {
  return <div className={cn("flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/40 px-6 py-14 text-center", className)}><div className="mb-5 grid size-12 place-items-center rounded-xl border border-border bg-secondary text-muted-foreground"><Icon className="size-5" aria-hidden="true" /></div><h2 className="text-lg font-semibold tracking-tight">{title}</h2>{description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>}{children && <div className="mt-6">{children}</div>}</div>;
}
