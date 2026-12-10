import { handler, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { providerInput } from "@/lib/ai/admin-input";
import { resolveForAdmin } from "@/lib/ai/admin-resolve";
import { listModels } from "@/lib/ai/models";
import { toAiError } from "@/lib/ai/common";
import { ApiError } from "@/lib/api";

export const runtime = "nodejs";

/** POST (not GET) so a typed-but-unsaved API key never appears in URLs or logs. */
export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, providerInput, 4_000);
  const { apiKey, baseUrl } = await resolveForAdmin(body.provider, body.apiKey, body.baseUrl);
  try {
    const models = await listModels(body.provider, apiKey, baseUrl);
    return json({ models, count: models.length });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const e = toAiError(err);
    throw new ApiError(e.status === 503 ? 400 : e.status, e.code, e.code === "AI_AUTH" ? "The provider rejected the API key." : "Could not load models from this provider. Check the key and base URL.");
  }
});
