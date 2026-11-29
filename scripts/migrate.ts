import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
async function main() {
  if (process.env.AC_LOCAL_DB === "true" && process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const client = new PGlite(process.env.AC_LOCAL_DB_PATH || "./.local-db");
    await migrate(drizzle(client), { migrationsFolder: "./drizzle", migrationsSchema: "ac" });
    await client.close();
  } else {
    const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
    if (!connectionString) throw new Error("Configure DATABASE_URL_UNPOOLED with the target Neon branch before migrating.");
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({ connectionString, max: 1 });
    try { await migrate(drizzle(pool), { migrationsFolder: "./drizzle", migrationsSchema: "ac" }); }
    finally { await pool.end(); }
  }
  console.log("AC migrations applied successfully.");
}
main().catch(() => { console.error("AC migration failed. Check the database connection and migration SQL; no credentials are printed."); process.exitCode = 1; });
