import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle as pgDrizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

type Database = ReturnType<typeof pgDrizzle<typeof schema>>;
const globalDb = globalThis as unknown as { acDb?: Database; acPool?: Pool };

function createDatabase(): Database {
  if (process.env.DATABASE_URL) {
    const pool = globalDb.acPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 20_000, connectionTimeoutMillis: 10_000 });
    globalDb.acPool = pool;
    if (process.env.VERCEL) attachDatabasePool(pool);
    return pgDrizzle(pool, { schema });
  }
  // An explicit local-only database makes end-to-end verification possible without cloud credentials.
  if (process.env.AC_LOCAL_DB === "true" && process.env.NODE_ENV !== "production") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { drizzle } = require("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");
    return drizzle(new PGlite(process.env.AC_LOCAL_DB_PATH || "./.local-db"), { schema }) as unknown as Database;
  }
  // Construction is lazy: public marketing pages can build without database credentials.
  throw new Error("DATABASE_URL is required. Configure your Neon connection before using AC.");
}

export const isDatabaseConfigured = () => Boolean(process.env.DATABASE_URL || (process.env.AC_LOCAL_DB === "true" && process.env.NODE_ENV !== "production"));
export function getDb(): Database { return globalDb.acDb ?? (globalDb.acDb = createDatabase()); }
export const db = new Proxy({} as Database, { get(_target, property) { const database = getDb(); const value = Reflect.get(database, property); return typeof value === "function" ? value.bind(database) : value; } });
