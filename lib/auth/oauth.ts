import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import type { Locale } from "@/lib/i18n/config";

/**
 * Google & Facebook sign-in (OAuth 2.0 authorization-code flow, server side).
 * - CSRF protection: random `state` stored in a signed, httpOnly, 10-minute cookie.
 * - Google also uses PKCE (S256).
 * - Client secrets never leave the server.
 */
export type OAuthProviderId = "google" | "facebook";
export const OAUTH_COOKIE = "trinco_oauth";

/** Test hook: point every provider endpoint at a local mock server. Never set in production. */
const TEST_BASE = process.env.OAUTH_TEST_BASE_URL?.replace(/\/$/, "");

const PROVIDERS = {
  google: {
    clientId: () => process.env.GOOGLE_CLIENT_ID,
    clientSecret: () => process.env.GOOGLE_CLIENT_SECRET,
    authorizeUrl: TEST_BASE ? `${TEST_BASE}/google/auth` : "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: TEST_BASE ? `${TEST_BASE}/google/token` : "https://oauth2.googleapis.com/token",
    userInfoUrl: TEST_BASE ? `${TEST_BASE}/google/userinfo` : "https://openidconnect.googleapis.com/v1/userinfo",
    scope: "openid email profile",
    pkce: true,
  },
  facebook: {
    clientId: () => process.env.FACEBOOK_CLIENT_ID,
    clientSecret: () => process.env.FACEBOOK_CLIENT_SECRET,
    // Unversioned endpoints use the app's default Graph API version (avoids hard-coding a version that expires).
    authorizeUrl: TEST_BASE ? `${TEST_BASE}/facebook/dialog/oauth` : "https://www.facebook.com/dialog/oauth",
    tokenUrl: TEST_BASE ? `${TEST_BASE}/facebook/oauth/access_token` : "https://graph.facebook.com/oauth/access_token",
    userInfoUrl: TEST_BASE ? `${TEST_BASE}/facebook/me` : "https://graph.facebook.com/me?fields=id,name,email,picture.width(200).height(200)",
    scope: "email,public_profile",
    pkce: false,
  },
} as const;

export function isOAuthProvider(v: string): v is OAuthProviderId {
  return v === "google" || v === "facebook";
}

export function oauthEnabled(p: OAuthProviderId) {
  return Boolean(PROVIDERS[p].clientId() && PROVIDERS[p].clientSecret());
}

export function enabledOAuthProviders(): Record<OAuthProviderId, boolean> {
  return { google: oauthEnabled("google"), facebook: oauthEnabled("facebook") };
}

export function authBaseUrl() {
  return (process.env.AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function redirectUri(p: OAuthProviderId) {
  return `${authBaseUrl()}/api/auth/oauth/${p}/callback`;
}

export function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next.slice(0, 300) : "/";
}

const key = () => new TextEncoder().encode(process.env.AUTH_SECRET ?? "");
const b64url = (b: Buffer) => b.toString("base64url");

export async function startOAuth(p: OAuthProviderId, next: string) {
  const cfg = PROVIDERS[p];
  const state = b64url(randomBytes(24));
  const verifier = cfg.pkce ? b64url(randomBytes(48)) : undefined;
  const cookie = await new SignJWT({ p, state, verifier, next: safeNext(next) })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("10m")
    .sign(key());

  const url = new URL(cfg.authorizeUrl);
  url.searchParams.set("client_id", cfg.clientId()!);
  url.searchParams.set("redirect_uri", redirectUri(p));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", cfg.scope);
  url.searchParams.set("state", state);
  if (verifier) {
    url.searchParams.set("code_challenge", b64url(createHash("sha256").update(verifier).digest()));
    url.searchParams.set("code_challenge_method", "S256");
  }
  if (p === "google") url.searchParams.set("prompt", "select_account");
  return { url: url.toString(), cookie };
}

export class OAuthError extends Error {
  constructor(public code: "cancelled" | "state" | "exchange" | "profile" | "no_email" | "unverified" | "disabled") {
    super(code);
  }
}

export async function readOAuthCookie(raw: string | undefined, p: OAuthProviderId, state: string | null) {
  if (!raw || !state) throw new OAuthError("state");
  try {
    const { payload } = await jwtVerify(raw, key(), { algorithms: ["HS256"] });
    if (payload.p !== p || payload.state !== state) throw new OAuthError("state");
    return { verifier: payload.verifier as string | undefined, next: safeNext(payload.next as string) };
  } catch {
    throw new OAuthError("state");
  }
}

type Profile = { id: string; email: string | null; emailVerified: boolean; name: string; image: string | null };

export async function exchangeAndFetchProfile(p: OAuthProviderId, code: string, verifier?: string): Promise<Profile> {
  const cfg = PROVIDERS[p];
  const body = new URLSearchParams({
    client_id: cfg.clientId()!,
    client_secret: cfg.clientSecret()!,
    code,
    redirect_uri: redirectUri(p),
    grant_type: "authorization_code",
    ...(verifier ? { code_verifier: verifier } : {}),
  });
  const tokenRes = await fetch(cfg.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const token = (await tokenRes?.json().catch(() => null)) as { access_token?: string; error?: unknown } | null;
  if (!tokenRes?.ok || !token?.access_token) {
    logger.warn("oauth.exchange_failed", { provider: p, status: tokenRes?.status, error: JSON.stringify(token?.error ?? null).slice(0, 200) });
    throw new OAuthError("exchange");
  }

  const profRes = await fetch(cfg.userInfoUrl, { headers: { Authorization: `Bearer ${token.access_token}` }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  const prof = (await profRes?.json().catch(() => null)) as Record<string, unknown> | null;
  if (!profRes?.ok || !prof) throw new OAuthError("profile");

  if (p === "google") {
    if (!prof.sub) throw new OAuthError("profile");
    return {
      id: String(prof.sub),
      email: typeof prof.email === "string" ? prof.email.toLowerCase() : null,
      emailVerified: prof.email_verified === true || prof.email_verified === "true",
      name: String(prof.name || prof.given_name || "Traveller").slice(0, 80),
      image: typeof prof.picture === "string" ? prof.picture : null,
    };
  }
  if (!prof.id) throw new OAuthError("profile");
  const pic = (prof.picture as { data?: { url?: string; is_silhouette?: boolean } } | undefined)?.data;
  return {
    id: String(prof.id),
    // Facebook only returns an email the person has confirmed with Facebook.
    email: typeof prof.email === "string" ? prof.email.toLowerCase() : null,
    emailVerified: typeof prof.email === "string",
    name: String(prof.name || "Traveller").slice(0, 80),
    image: pic?.url && !pic.is_silhouette ? pic.url : null,
  };
}

/**
 * Finds or creates the local user for a provider identity.
 * 1. Known identity → that user.
 * 2. Verified email matching an existing account → link the identity to it.
 * 3. Otherwise → create a new user (no password).
 */
export async function upsertOAuthUser(p: OAuthProviderId, prof: Profile, locale: Locale) {
  const provider = p === "google" ? "GOOGLE" : "FACEBOOK";
  const existing = await db.oAuthAccount.findUnique({ where: { provider_providerAccountId: { provider, providerAccountId: prof.id } }, include: { user: true } });
  if (existing) {
    await db.oAuthAccount.update({ where: { id: existing.id }, data: { lastLoginAt: new Date(), email: prof.email } });
    if (!existing.user.image && prof.image) await db.user.update({ where: { id: existing.userId }, data: { image: prof.image } });
    return existing.user;
  }
  if (!prof.email) throw new OAuthError("no_email");
  if (!prof.emailVerified) throw new OAuthError("unverified");

  return db.$transaction(async (tx) => {
    let user = await tx.user.findUnique({ where: { email: prof.email! } });
    if (!user) {
      user = await tx.user.create({ data: { email: prof.email!, name: prof.name, image: prof.image, preferredLanguage: locale } });
    } else if (!user.image && prof.image) {
      user = await tx.user.update({ where: { id: user.id }, data: { image: prof.image } });
    }
    await tx.oAuthAccount.create({ data: { provider, providerAccountId: prof.id, userId: user.id, email: prof.email } });
    return user;
  });
}
