"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bookmark, completion, resource, user } from "@/db/schema";
import { requireMember, requireSession } from "./access";
import { auth } from "./auth";
import { getManagedAuth, isManagedAuth } from "./managed-auth";
import { allowPasswordChange } from "./action-rate-limit";
import type { ActionResult } from "./types";
export type { ActionResult } from "./types";

async function mutateResource(formData: FormData, table: typeof bookmark | typeof completion) {
  const context = await requireMember();
  const resourceId = z.uuid().parse(formData.get("resourceId"));
  const next = z.enum(["true", "false"]).parse(formData.get("next"));
  const [found] = await db.select({ id: resource.id }).from(resource).where(and(eq(resource.id, resourceId), eq(resource.status, "published"))).limit(1);
  if (!found) throw new Error("Resource is unavailable.");
  if (next === "true") await db.insert(table).values({ userId: context.user.id, resourceId }).onConflictDoNothing();
  else await db.delete(table).where(and(eq(table.userId, context.user.id), eq(table.resourceId, resourceId)));
  revalidatePath("/", "layout");
}
export async function toggleBookmark(formData: FormData): Promise<void> { await mutateResource(formData, bookmark); }
export async function toggleCompletion(formData: FormData): Promise<void> { await mutateResource(formData, completion); }
export async function changePassword(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const context = await requireSession({ allowPasswordChange: true });
  const parsed = z.object({ currentPassword: z.string().min(1, "Enter your current password."), newPassword: z.string().min(12, "Use at least 12 characters.").max(128), confirmPassword: z.string() })
    .refine(v => v.newPassword === v.confirmPassword, { message: "The passwords do not match.", path: ["confirmPassword"] })
    .refine(v => v.newPassword !== v.currentPassword, { message: "Choose a different password.", path: ["newPassword"] })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!await allowPasswordChange(context.user.id)) return { error: "Too many password attempts. Wait a minute and try again." };
  try {
    if (isManagedAuth()) {
      const result = await getManagedAuth().changePassword({ currentPassword: parsed.data.currentPassword, newPassword: parsed.data.newPassword, revokeOtherSessions: true });
      if (result.error || !result.data) return { error: "Your password could not be changed. Check your current password and try again." };
    } else {
      await auth.api.changePassword({ headers: await headers(), body: { currentPassword: parsed.data.currentPassword, newPassword: parsed.data.newPassword, revokeOtherSessions: true } });
    }
    await db.update(user).set({ mustChangePassword: false }).where(eq(user.id, context.user.id));
  } catch { return { error: "Your password could not be changed. Check your current password and try again." }; }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}
