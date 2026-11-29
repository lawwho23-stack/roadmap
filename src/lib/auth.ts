import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import { account, rateLimit, session, user, verification } from "@/db/schema";
import { validateIncomingIdentity } from "./auth-policy";

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET must be configured.");
  return betterAuth({
    appName: "AC", baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    secret: secret || "ac-local-development-only-secret-change-before-deploying",
    database: drizzleAdapter(db, { provider: "pg", schema: { user, session, account, verification, rateLimit } }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128, requireEmailVerification: false, revokeSessionsOnPasswordReset: true },
    socialProviders: process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? {
      google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, disableSignUp: true },
    } : {},
    // Local email cannot be verified by email delivery: only admins provision accounts.
    // Google's incoming email must still be verified and pass our purchase-email policy.
    account: { accountLinking: { enabled: true, trustedProviders: [], requireLocalEmailVerified: false, allowDifferentEmails: false } },
    user: { validateUserInfo: ({ user, source }) => validateIncomingIdentity(user, source), additionalFields: {
      role: { type: "string", defaultValue: "user", input: false },
      mustChangePassword: { type: "boolean", defaultValue: true, input: false },
    } },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false }, additionalFields: {
      authMethod: { type: "string", defaultValue: "password", input: false },
    } },
    databaseHooks: {
      user: { create: { before: async () => { throw new APIError("FORBIDDEN", { message: "Accounts are created after payment confirmation. Contact AC to activate your membership." }); } } },
      session: { create: { before: async (data, context) => ({ data: { ...data, authMethod: context?.path?.startsWith("/callback/") || context?.path === "/sign-in/social" ? "google" : "password" } }) } },
    },
    hooks: { before: createAuthMiddleware(async context => {
      if (["/sign-up/email", "/request-password-reset", "/reset-password", "/change-email"].includes(context.path)) {
        throw new APIError("FORBIDDEN", { message: "Please contact AC for account assistance." });
      }
    }) },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60, customRules: { "/sign-in/email": { window: 60, max: 8 } } },
    plugins: [nextCookies()],
  });
}
type Auth = ReturnType<typeof createAuth>;
const globalAuth = globalThis as unknown as { acAuth?: Auth };
export function getAuth(): Auth { return globalAuth.acAuth ?? (globalAuth.acAuth = createAuth()); }
export const auth = new Proxy({} as Auth, { get(_target, prop) { return Reflect.get(getAuth(), prop); } });
