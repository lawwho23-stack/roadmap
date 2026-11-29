import type { ReactNode } from "react";
export function PageHeader({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description?: string; children?: ReactNode }) {
  return <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div>{eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>}<h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">{title}</h1>{description && <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">{description}</p>}</div>{children && <div className="flex shrink-0 items-center gap-3">{children}</div>}</div>;
}
