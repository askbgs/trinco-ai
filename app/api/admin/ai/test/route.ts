import { handler, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { testInput } from "@/lib/ai/admin-input";
import { resolveForAdmin } from "@/lib/ai/admin-resolve";
import { aiJson, aiText, parseJsonLoose } from "@/lib/ai/engine";
import { AiHttpError } from "@/lib/ai/common";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Sends two tiny requests: plain chat and structured JSON (needed by the itinerary planner). */
export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, testInput, 4_000);
  const { apiKey, baseUrl } = await resolveForAdmin(body.provider, body.apiKey, body.baseUrl);
  const config = { provider: body.provider, model: body.model, apiKey, baseUrl };

  const started = Date.now();
  let reply = "";
  let chatError: string | null = null;
  try {
    const res = await aiText({ config, system: "You are a connectivity test. Reply briefly.", turns: [{ role: "user", content: "Say hello to Trincomalee in one short sentence." }], maxTokens: 300 });
    reply = res.text.trim().slice(0, 300);
    if (!reply) chatError = "The model returned an empty reply.";
  } catch (err) {
    chatError = describe(err);
  }
  const chatMs = Date.now() - started;

  let jsonOk = false;
  let jsonError: string | null = null;
  if (!chatError) {
    try {
      const res = await aiJson({
        config,
        system: "Return JSON only.",
        prompt: 'Return {"city":"Trincomalee","ok":true}',
        schema: { type: "object", properties: { city: { type: "string" }, ok: { type: "boolean" } }, required: ["city", "ok"] },
        schemaName: "ping",
        maxTokens: 300,
      });
      const parsed = parseJsonLoose(res.text) as { city?: string };
      jsonOk = typeof parsed?.city === "string";
      if (!jsonOk) jsonError = "Response was not the expected JSON.";
    } catch (err) {
      jsonError = describe(err);
    }
  }
  return json({ ok: !chatError, reply, chatMs, chatError, jsonOk, jsonError });
});

function describe(err: unknown) {
  if (err instanceof AiHttpError) {
    let msg = err.body;
    try {
      const j = JSON.parse(err.body);
      msg = j?.error?.message ?? j?.message ?? err.body;
    } catch {
      /* not JSON */
    }
    return `HTTP ${err.status}: ${String(msg).slice(0, 240)}`;
  }
  const m = err instanceof Error ? err.message : String(err);
  return /timeout|aborted/i.test(m) ? "Timed out" : m.slice(0, 240);
}
