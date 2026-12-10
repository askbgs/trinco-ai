import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeAndFetchProfile, isOAuthProvider, oauthEnabled, OAUTH_COOKIE, OAuthError, readOAuthCookie, upsertOAuthUser, authBaseUrl } from "@/lib/auth/oauth";
import { setSessionCookie } from "@/lib/auth/session";
import { getLocale } from "@/lib/i18n/server";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { logger } from "@/lib/logger";

export async function GET(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const url = new URL(req.url);
  const base = authBaseUrl();
  const fail = (code: string) => {
    const res = NextResponse.redirect(`${base}/login?error=oauth_${code}`);
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/oauth" });
    return res;
  };
  if (!isOAuthProvider(provider) || !oauthEnabled(provider)) return fail("disabled");
  if (url.searchParams.get("error")) return fail("cancelled"); // user pressed Cancel / denied consent

  try {
    const store = await cookies();
    const { verifier, next } = await readOAuthCookie(store.get(OAUTH_COOKIE)?.value, provider, url.searchParams.get("state"));
    const code = url.searchParams.get("code");
    if (!code) throw new OAuthError("exchange");
    const profile = await exchangeAndFetchProfile(provider, code, verifier);
    const user = await upsertOAuthUser(provider, profile, await getLocale());
    await setSessionCookie(user.id, user.role);
    store.set(LOCALE_COOKIE, user.preferredLanguage, { path: "/", maxAge: 31536000, sameSite: "lax" });
    logger.info("auth.oauth_login", { provider, userId: user.id });
    const res = NextResponse.redirect(`${base}${next}`);
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/oauth" });
    return res;
  } catch (err) {
    if (err instanceof OAuthError) return fail(err.code);
    logger.error("auth.oauth_error", { provider, error: err instanceof Error ? err.message : String(err) });
    return fail("exchange");
  }
}
