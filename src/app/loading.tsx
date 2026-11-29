import { LoaderCircle } from "lucide-react";
export default function Loading() { return <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-muted-foreground" role="status"><LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />Loading your workspace…</div>; }
