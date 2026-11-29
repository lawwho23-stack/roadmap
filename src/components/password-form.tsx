"use client";

import { useActionState } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import { changePassword } from "@/lib/member-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/types";

export function PasswordForm({ temporary = false }: { temporary?: boolean }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(changePassword, {});
  return <form action={action} className="space-y-5">
    <div className="space-y-2"><Label htmlFor="currentPassword">{temporary ? "Temporary password" : "Current password"}</Label><Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} /></div>
    <div className="space-y-2"><Label htmlFor="newPassword">New password</Label><Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required aria-describedby="password-hint" /><p id="password-hint" className="text-sm text-slate-400">Use at least 12 characters. Choose a password you do not use elsewhere.</p></div>
    <div className="space-y-2"><Label htmlFor="confirmPassword">Confirm new password</Label><Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></div>
    {state.error && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">{state.error}</p>}
    {state.success && <p role="status" className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-300">{state.success}</p>}
    <Button type="submit" disabled={pending} className="w-full">{pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <KeyRound className="size-4" aria-hidden="true" />}{pending ? "Updating password…" : "Save new password"}</Button>
  </form>;
}
