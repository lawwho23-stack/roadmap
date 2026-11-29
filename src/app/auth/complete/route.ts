import { completeManagedOAuth } from "@/lib/managed-login";
import { isManagedAuth } from "@/lib/managed-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isManagedAuth()) return Response.redirect(new URL("/sign-in", request.url), 303);
  return completeManagedOAuth(request);
}
