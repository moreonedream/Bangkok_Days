import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for API routes, static files, and admin auth
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Admin routes: check for admin cookie
  if (pathname.includes("/admin") && !pathname.includes("/admin/login")) {
    const adminToken = request.cookies.get("bangkok_days_admin_token");
    if (!adminToken) {
      const locale = pathname.split("/")[1];
      const isLocale = routing.locales.includes(locale as "en" | "ja" | "th");
      const loginPath = isLocale ? `/${locale}/admin/login` : "/admin/login";
      return NextResponse.redirect(new URL(loginPath, request.url));
    }
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
