import "server-only";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { decryptSecret, encryptSecret } from "./crypto";
import { isProvider, PROVIDER_META, type AiProviderId } from "./providers";

export type ResolvedAiConfig = {
  provider: AiProviderId;
  model: string;
  apiKey: string | null;
  baseUrl: string | null;
  keySource: "saved" | "env" | "none";
  configSource: "admin" | "env";
};

type Credential = { apiKey: string | null; baseUrl: string | null; keySource: "saved" | "env" | "none"; last4: string | null };

let cache: { value: ResolvedAiConfig; expires: number } | null = null;
const TTL_MS = 30_000;

export function invalidateAiConfig() {
  cache = null;
}

/** Env-only fallback used before an admin has saved settings (or if the DB is unreachable). */
function envDefault(): { provider: AiProviderId; model: string } {
  const p = process.env.AI_PROVIDER?.toUpperCase();
  const provider: AiProviderId = isProvider(p) ? p : "GEMINI";
  return { provider, model: process.env.AI_MODEL || PROVIDER_META[provider].defaultModel };
}

export async function getProviderCredential(provider: AiProviderId): Promise<Credential> {
  const row = await db.aiProviderCredential.findUnique({ where: { provider } }).catch(() => null);
  const saved = row?.apiKeyEncrypted ? decryptSecret(row.apiKeyEncrypted) : null;
  if (row?.apiKeyEncrypted && !saved) logger.warn("Saved AI key could not be decrypted (AUTH_SECRET changed?)", { provider });
  const env = process.env[PROVIDER_META[provider].envKey] || null;
  const baseUrl = row?.baseUrl || PROVIDER_META[provider].defaultBaseUrl;
  if (saved) return { apiKey: saved, baseUrl, keySource: "saved", last4: row?.apiKeyLast4 ?? null };
  if (env) return { apiKey: env, baseUrl, keySource: "env", last4: env.slice(-4) };
  return { apiKey: null, baseUrl, keySource: "none", last4: null };
}

export async function getAiConfig(): Promise<ResolvedAiConfig> {
  if (cache && cache.expires > Date.now()) return cache.value;
  const row = await db.aiSettings.findUnique({ where: { id: "default" } }).catch(() => null);
  const base = row ? { provider: row.provider as AiProviderId, model: row.model } : envDefault();
  const cred = await getProviderCredential(base.provider);
  const value: ResolvedAiConfig = {
    provider: base.provider,
    model: base.model,
    apiKey: cred.apiKey,
    baseUrl: cred.baseUrl,
    keySource: cred.keySource,
    configSource: row ? "admin" : "env",
  };
  cache = { value, expires: Date.now() + TTL_MS };
  return value;
}

/** Ready to call: has a model, a key (except keyless compatible servers) and a base URL where needed. */
export function isConfigUsable(c: Pick<ResolvedAiConfig, "provider" | "model" | "apiKey" | "baseUrl">) {
  if (!c.model) return false;
  if (c.provider === "OPENAI_COMPATIBLE") return Boolean(c.baseUrl);
  return Boolean(c.apiKey);
}

export async function isAiConfigured() {
  return isConfigUsable(await getAiConfig());
}

export async function saveAiSettings(input: {
  provider: AiProviderId;
  model: string;
  apiKey?: string | null;
  clearApiKey?: boolean;
  baseUrl?: string | null;
  updatedById: string;
}) {
  await db.$transaction(async (tx) => {
    await tx.aiSettings.upsert({
      where: { id: "default" },
      update: { provider: input.provider, model: input.model, updatedById: input.updatedById },
      create: { id: "default", provider: input.provider, model: input.model, updatedById: input.updatedById },
    });
    const credUpdate: { apiKeyEncrypted?: string | null; apiKeyLast4?: string | null; baseUrl?: string | null } = {};
    if (input.apiKey) {
      credUpdate.apiKeyEncrypted = encryptSecret(input.apiKey);
      credUpdate.apiKeyLast4 = input.apiKey.slice(-4);
    } else if (input.clearApiKey) {
      credUpdate.apiKeyEncrypted = null;
      credUpdate.apiKeyLast4 = null;
    }
    if (input.baseUrl !== undefined) credUpdate.baseUrl = input.baseUrl || null;
    if (Object.keys(credUpdate).length) {
      await tx.aiProviderCredential.upsert({ where: { provider: input.provider }, update: credUpdate, create: { provider: input.provider, ...credUpdate } });
    }
  });
  invalidateAiConfig();
}

/** Admin view: never returns key material, only where a key comes from and its last 4 chars. */
export async function describeProviders() {
  const out = [];
  for (const id of Object.keys(PROVIDER_META) as AiProviderId[]) {
    const c = await getProviderCredential(id);
    out.push({ id, ...PROVIDER_META[id], keySource: c.keySource, keyLast4: c.last4, baseUrl: c.baseUrl });
  }
  return out;
}
