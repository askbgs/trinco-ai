import { handler, json, parseBody, ApiError } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { describeProviders, getAiConfig, getProviderCredential, isConfigUsable, saveAiSettings } from "@/lib/ai/settings";
import { PROVIDER_META } from "@/lib/ai/providers";
import { saveInput } from "@/lib/ai/admin-input";
import { logger } from "@/lib/logger";
import { db } from "@/lib/db";

export const GET = handler(async () => {
  await requireAdmin();
  const cfg = await getAiConfig();
  const row = await db.aiSettings.findUnique({ where: { id: "default" }, select: { updatedAt: true } });
  return json({
    active: { provider: cfg.provider, model: cfg.model, keySource: cfg.keySource, configSource: cfg.configSource, usable: isConfigUsable(cfg), updatedAt: row?.updatedAt ?? null },
    providers: await describeProviders(),
  });
});

export const PUT = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, saveInput, 8_000);
  if (body.provider === "OPENAI_COMPATIBLE" && !body.baseUrl) {
    const existing = (await describeProviders()).find((p) => p.id === "OPENAI_COMPATIBLE");
    if (!existing?.baseUrl) throw new ApiError(400, "BASE_URL_REQUIRED", "A base URL is required for OpenAI-compatible providers.");
  }
  if (body.provider !== "OPENAI_COMPATIBLE" && !body.apiKey) {
    const cred = await getProviderCredential(body.provider);
    const envKey = process.env[PROVIDER_META[body.provider].envKey];
    const remaining = body.clearApiKey ? envKey : cred.apiKey;
    if (!remaining) throw new ApiError(400, "API_KEY_REQUIRED", `Add an API key for ${PROVIDER_META[body.provider].label} before activating it — otherwise AI would stop working for everyone.`);
  }
  await saveAiSettings({
    provider: body.provider,
    model: body.model,
    apiKey: body.apiKey || null,
    clearApiKey: body.clearApiKey,
    baseUrl: body.baseUrl === undefined ? undefined : body.baseUrl || null,
    updatedById: admin.id,
  });
  logger.info("admin.ai.settings", { adminId: admin.id, provider: body.provider, model: body.model, keyChanged: Boolean(body.apiKey) || body.clearApiKey });
  const cfg = await getAiConfig();
  return json({ active: { provider: cfg.provider, model: cfg.model, keySource: cfg.keySource, usable: isConfigUsable(cfg) } });
});
