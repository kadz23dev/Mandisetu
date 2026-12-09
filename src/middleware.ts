import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PATHS = [
  "/fpo",
  "/buyers",
  "/orders",
  "/advisor",
  "/account",
  "/pledges",
  "/admin",
  "/pending-approval",
];

export function middleware(request: NextRequest) {
  // Enforce cookie presence on protected routes in live Firebase production mode
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "false") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const isRoot = pathname === "/";
  const isProtected =
    isRoot || PROTECTED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasSessionCookie = request.cookies.has("__mandisetu_session");
  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/fpo/:path*",
    "/buyers/:path*",
    "/orders/:path*",
    "/advisor/:path*",
    "/account/:path*",
    "/pledges/:path*",
    "/admin/:path*",
    "/pending-approval/:path*",
  ],
};
