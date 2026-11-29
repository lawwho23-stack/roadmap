import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";
import { getManagedAuth, isManagedAuth } from "@/lib/managed-auth";
import { clearManagedAuthCookies, recordManagedPasswordLogin } from "@/lib/managed-login";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };

const prohibited = new Set([
  "sign-up/email", "request-password-reset", "reset-password", "change-email",
  "send-verification-email", "verify-email", "sign-in/email-otp", "sign-in/magic-link",
]);

function denied(message = "Please contact AC for account assistance.") {
  return Response.json({ code: "FORBIDDEN", message }, { status: 403, headers: { "Cache-Control": "no-store" } });
}

async function handle(request: Request, context: Context) {
  if (!isManagedAuth()) {
    const local = toNextJsHandler(getAuth());
    if (request.method === "GET") return local.GET(request);
    if (request.method === "POST") return local.POST(request);
    return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
  }
  const path = (await context.params).path.join("/");
  // Provisioning and password changes go through AC server actions, which also update local access state.
  if (prohibited.has(path) || /^(admin|email-otp|magic-link)(\/|$)/.test(path) || path === "change-password") return denied();
  if (path === "sign-in/social" && request.method === "POST") {
    const body: unknown = await request.clone().json().catch(() => null);
    if (!body || typeof body !== "object" || !("provider" in body) || body.provider !== "google") return denied("AC supports Google sign-in using your purchased email.");
    request = new Request(request, { body: JSON.stringify({ ...body, callbackURL: new URL("/auth/complete", request.url).toString() }) });
  }
  const handlers = getManagedAuth().handler();
  const method = request.method as keyof typeof handlers;
  if (!(method in handlers)) return new Response(null, { status: 405 });
  const response = await handlers[method](request, context);
  if (path === "sign-in/email" && request.method === "POST" && response.ok) {
    try {
      if (await recordManagedPasswordLogin(response)) return response;
    } catch { /* Fail closed if the application profile/session marker cannot be validated. */ }
    return clearManagedAuthCookies(denied("This account is not activated for AC. Contact the administrator."), response.headers.getSetCookie());
  }
  return response;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
