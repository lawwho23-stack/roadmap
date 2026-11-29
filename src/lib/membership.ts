import type { Plan } from "./types";

export function addMembershipPeriod(base: Date, plan: Plan): Date {
  const targetMonth = base.getUTCMonth() + (plan === "annual" ? 12 : 1);
  const first = new Date(base);
  first.setUTCDate(1);
  first.setUTCMonth(targetMonth);
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(base.getUTCDate(), lastDay));
  return first;
}
export function renewalBase(expiry: Date | null, paidAt: Date): Date { return expiry && expiry > paidAt ? new Date(expiry) : new Date(paidAt); }
export function isMembershipActive(member: { startsAt: Date; expiresAt: Date; revokedAt: Date | null } | null | undefined, now = new Date()): boolean {
  return Boolean(member && !member.revokedAt && member.startsAt <= now && member.expiresAt > now);
}
export function calculateProgress(requiredIds: string[], completedIds: string[]): { requiredCount: number; completedCount: number } {
  const unique = new Set(requiredIds), completed = new Set(completedIds);
  return { requiredCount: unique.size, completedCount: [...unique].filter(id => completed.has(id)).length };
}
