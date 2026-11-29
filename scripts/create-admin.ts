import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Set ADMIN_EMAIL before running admin:create.");
  const { db } = await import("../src/db");
  const { user, account } = await import("../src/db/schema");
  const { eq } = await import("drizzle-orm");
  const { hashPassword } = await import("better-auth/crypto");
  const { randomBytes, randomUUID } = await import("node:crypto");
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (existing) throw new Error("This email already has an account. No account or privileges were changed.");
  if (process.env.NEON_AUTH_BASE_URL) {
    // This explicitly invoked owner command is the only control-plane bootstrap.
    // Application requests never receive a Neon management API credential.
    const { spawnSync } = await import("node:child_process");
    const { sql } = await import("drizzle-orm");
    function cli(args: string[]) {
      const result = spawnSync("npx", ["--yes", "neon@latest", ...args], { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" }, timeout: 90_000 });
      if (result.status !== 0) throw new Error("Neon owner operation failed. Run npx neon@latest login, confirm the linked project, and retry. No application privileges were granted.");
      return result.stdout;
    }
    const remote = await db.execute<{ id: string }>(sql`SELECT id::text AS id FROM neon_auth."user" WHERE lower(email) = ${email} LIMIT 1`);
    let remoteId: string | undefined = remote.rows[0]?.id;
    if (!remoteId) {
      const output = cli(["neon-auth", "user", "create", "--email", email, "--name", "AC Admin"]);
      remoteId = output.match(/\bID:\s+([a-f0-9-]{36})/i)?.[1];
      if (!remoteId) throw new Error("The managed identity may have been created, but its ID could not be read. Retry to look it up safely.");
    }
    cli(["neon-auth", "user", "set-role", remoteId, "--roles", "admin"]);
    await db.insert(user).values({ id: remoteId, email, name: "AC Admin", role: "admin", mustChangePassword: false, emailVerified: false });
    console.log(`Managed administrator configured for ${email}. Sign in with Google using this exact email. No password or verification email was generated.`);
    process.exit(0);
  }
  const password = randomBytes(24).toString("base64url"), userId = randomUUID();
  const passwordHash = await hashPassword(password);
  await db.transaction(async tx => {
    await tx.insert(user).values({ id: userId, email, name: "AC Admin", role: "admin", mustChangePassword: true, emailVerified: false });
    await tx.insert(account).values({ userId, accountId: userId, providerId: "credential", password: passwordHash });
  });
  console.log(`Admin created for ${email}. Temporary password (shown once): ${password}\nChange it on first sign-in. Store it privately.`);
  process.exit(0);
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Admin creation failed."); process.exit(1); });
