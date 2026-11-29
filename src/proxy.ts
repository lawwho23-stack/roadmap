import { NextResponse, type NextRequest } from "next/server";
import { getManagedAuth, isManagedAuth } from "@/lib/managed-auth";

const proxy = isManagedAuth()
  ? getManagedAuth().middleware({
    loginUrl: "/sign-in", publicRoutes: ["/", "/membership", "/sign-in", "/account-help"],
  })
  : (_request: NextRequest) => NextResponse.next();
export default proxy;

export const config = {
  // The completion handler must receive and validate the OAuth verifier exactly once.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|ac.svg|auth/complete(?:/|$)).*)"],
};
