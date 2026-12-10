import { NextResponse } from "next/server";
import { isOAuthProvider, oauthEnabled, OAUTH_COOKIE, startOAuth } from "@/lib/auth/oauth";
import { checkBurst, getClientKey } from "@/lib/ai/rate-limit";
import { ApiError } from "@/lib/api";

/** GET /api/auth/oauth/google?next=/plan-my-trip → redirects to the provider's consent screen. */
export async function GET(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const url = new URL(req.url);
  if (!isOAuthProvider(provider)) return NextResponse.redirect(new URL("/login?error=oauth_disabled", url));
  if (!oauthEnabled(provider)) return NextResponse.redirect(new URL("/login?error=oauth_disabled", url));
  try {
    checkBurst(`oauth:${getClientKey(req, null)}`, 20);
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.redirect(new URL("/login?error=rate_limited", url));
    throw e;
  }
  const { url: target, cookie } = await startOAuth(provider, url.searchParams.get("next") ?? "/");
  const res = NextResponse.redirect(target);
  res.cookies.set(OAUTH_COOKIE, cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // must survive the top-level redirect back from the provider
    path: "/api/auth/oauth",
    maxAge: 600,
  });
  return res;
}
