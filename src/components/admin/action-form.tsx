"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/types";
import { cn } from "@/lib/utils";

type AdminResult = ActionResult & { password?: string };
export function ActionForm({ action, children, submitLabel = "Save changes", className, compact = false, destructive = false }: {
  action: (state: AdminResult, data: FormData) => Promise<AdminResult>;
  children?: ReactNode;
  submitLabel?: string;
  className?: string;
  compact?: boolean;
  destructive?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [hiddenPassword, setHiddenPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  useEffect(() => { if (state.success) router.refresh(); }, [state, router]);
  const password = state.password && hiddenPassword !== state.password ? state.password : null;
  return <form action={formAction} className={cn(compact ? "space-y-2" : "space-y-5", className)}>
    {children}
    <Button type="submit" disabled={pending} variant={destructive ? "destructive" : compact ? "outline" : "default"} size={compact ? "sm" : "default"}>
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}{submitLabel}
    </Button>
    {state.error && <p role="alert" className="text-sm text-red-300">{state.error}</p>}
    {state.success && <p role="status" className="text-sm text-emerald-300">{state.success}</p>}
    {password && <div className="rounded-lg border border-amber-400/30 bg-amber-400/5 p-4" role="status">
      <div className="mb-2 flex items-center justify-between gap-3"><p className="text-sm font-medium text-amber-200">Temporary password · shown once</p><button type="button" aria-label="Dismiss temporary password" className="rounded p-1 text-slate-400 hover:text-white" onClick={() => setHiddenPassword(password)}><X className="size-4" /></button></div>
      <p className="mb-3 text-sm text-slate-300">Share it privately with the member. It cannot be retrieved after leaving this page.</p>
      <div className="flex flex-wrap items-center gap-3"><code className="break-all rounded bg-black/30 px-3 py-2 text-base text-white">{password}</code><Button type="button" variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(password); setCopied(true); } catch { setCopied(false); } }}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? "Copied" : "Copy"}</Button></div>
    </div>}
  </form>;
}

export const selectClass = "flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring [&>option]:bg-slate-950";

export function Field({ label, htmlFor, children, hint }: { label: string; htmlFor: string; children: ReactNode; hint?: string }) {
  return <div className="space-y-2"><label htmlFor={htmlFor} className="block text-sm font-medium text-slate-200">{label}</label>{children}{hint && <p className="text-sm text-slate-400">{hint}</p>}</div>;
}
