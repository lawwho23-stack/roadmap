import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";
import type { NeonAuthConfig } from "@neon/auth/server";

export function isManagedAuth(): boolean {
  return Boolean(process.env.NEON_AUTH_BASE_URL);
}

export function getManagedAuthConfig(): NeonAuthConfig {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl) throw new Error("NEON_AUTH_BASE_URL must be configured for managed authentication.");
  if (!secret || secret.length < 32) throw new Error("NEON_AUTH_COOKIE_SECRET must contain at least 32 characters.");
  return { baseUrl, cookies: { secret, sameSite: "lax", sessionDataTtl: 300 } };
}

const globalManagedAuth = globalThis as unknown as {
  acManagedAuth?: { baseUrl: string; secret: string; instance: NeonAuth };
};

// Lazy construction allows local test databases and public pages to run without managed credentials.
export function getManagedAuth(): NeonAuth {
  const config = getManagedAuthConfig();
  const existing = globalManagedAuth.acManagedAuth;
  if (existing?.baseUrl === config.baseUrl && existing.secret === config.cookies.secret) return existing.instance;
  const instance = createNeonAuth(config);
  globalManagedAuth.acManagedAuth = { baseUrl: config.baseUrl, secret: config.cookies.secret, instance };
  return instance;
}
