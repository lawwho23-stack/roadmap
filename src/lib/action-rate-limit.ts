import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimit } from "@/db/schema";

// Server Actions bypass Better Auth's HTTP limiter, so password checks need a separate atomic counter.
export async function allowPasswordChange(userId: string): Promise<boolean> {
  const now = Date.now(), cutoff = now - 60_000;
  const [counter] = await db.insert(rateLimit).values({ key: `password-change:${userId}`, count: 1, lastRequest: now })
    .onConflictDoUpdate({ target: rateLimit.key, set: {
      count: sql`case when ${rateLimit.lastRequest} < ${cutoff} then 1 else ${rateLimit.count} + 1 end`,
      lastRequest: sql`case when ${rateLimit.lastRequest} < ${cutoff} then ${now} else ${rateLimit.lastRequest} end`,
    } }).returning({ count: rateLimit.count });
  return counter.count <= 8;
}
