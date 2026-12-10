import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "trinco_session";

async function readRole(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
    return String(payload.role ?? "USER");
  } catch {
    return null;
  }
}

/**
 * First line of defence only. Every protected page and API handler
 * re-checks the user and role against the database.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = await readRole(req);

  if (pathname.startsWith("/api/admin")) {
    if (!role) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    if (role !== "ADMIN") return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!role) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, req.url));
    if (role !== "ADMIN") return NextResponse.redirect(new URL("/?error=forbidden", req.url));
    return NextResponse.next();
  }

  if (["/itineraries", "/favorites", "/account"].some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!role) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/itineraries/:path*", "/favorites/:path*", "/account/:path*"],
};
