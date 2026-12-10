import "server-only";
import { GoogleGenAI } from "@google/genai";
import { ApiError } from "@/lib/api";
import { appUrl } from "@/lib/utils";
import { AiHttpError, timeoutSignal, type AiUsage } from "./common";
import { getAiConfig, isConfigUsable, type ResolvedAiConfig } from "./settings";

/**
 * Provider-agnostic AI engine. Every feature (chat, itinerary, recommendations, trip story)
 * goes through these three functions, so switching provider/model in the admin panel
 * changes the whole app without code changes.
 */
export type EngineConfig = Pick<ResolvedAiConfig, "provider" | "model" | "apiKey" | "baseUrl">;
export type ChatTurn = { role: "user" | "assistant"; content: string };
export type StreamChunk = { text?: string; usage?: AiUsage };

export async function requireAi(): Promise<EngineConfig> {
  const cfg = await getAiConfig();
  if (!isConfigUsable(cfg)) {
    throw new ApiError(503, "AI_NOT_CONFIGURED", "AI is not configured. An admin needs to choose a provider, model and API key.");
  }
  return cfg;
}

export function modelLabel(cfg: Pick<EngineConfig, "provider" | "model">) {
  return `${cfg.provider.toLowerCase()}:${cfg.model}`;
}

// ───────────────────────── Gemini ─────────────────────────
const geminiClients = new Map<string, GoogleGenAI>();
function gemini(apiKey: string) {
  const baseUrl = process.env.GEMINI_BASE_URL; // optional gateway / test mock
  const k = `${apiKey}|${baseUrl ?? ""}`;
  let c = geminiClients.get(k);
  if (!c) {
    c = new GoogleGenAI({ apiKey, ...(baseUrl ? { httpOptions: { baseUrl } } : {}) });
    geminiClients.set(k, c);
  }
  return c;
}
const toGeminiContents = (turns: ChatTurn[]) => turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] }));
const geminiUsage = (u?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number }): AiUsage | undefined =>
  u ? { inputTokens: u.promptTokenCount ?? 0, outputTokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0) } : undefined;

// ───────────────────── OpenAI-compatible ─────────────────────
function oaHeaders(cfg: EngineConfig): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (cfg.apiKey) h.Authorization = `Bearer ${cfg.apiKey}`;
  if (cfg.provider === "OPENROUTER") {
    h["HTTP-Referer"] = appUrl();
    h["X-Title"] = "Trinco AI Travel Guide";
  }
  return h;
}

function oaBody(cfg: EngineConfig, system: string, turns: ChatTurn[], maxTokens: number, extra: Record<string, unknown> = {}) {
  const body: Record<string, unknown> = {
    model: cfg.model,
    messages: [{ role: "system", content: system }, ...turns.map((t) => ({ role: t.role, content: t.content }))],
    ...extra,
  };
  // OpenAI's newer (reasoning) models use max_completion_tokens; most compatible APIs still use max_tokens.
  if (cfg.provider === "OPENAI") body.max_completion_tokens = maxTokens;
  else body.max_tokens = maxTokens;
  return body;
}

async function oaPost(cfg: EngineConfig, body: Record<string, unknown>, signal?: AbortSignal) {
  if (!cfg.baseUrl) throw new ApiError(503, "AI_NOT_CONFIGURED", "No base URL configured for this AI provider.");
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: oaHeaders(cfg),
    body: JSON.stringify(body),
    signal: signal ?? timeoutSignal(),
  });
  if (!res.ok) throw new AiHttpError(res.status, await res.text().catch(() => ""));
  return res;
}

type OaResponse = {
  choices?: { message?: { content?: string | null | { type: string; text?: string }[] }; delta?: { content?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: string; code?: number | string };
};
function oaText(data: OaResponse) {
  const c = data.choices?.[0]?.message?.content;
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.map((p) => p.text ?? "").join("");
  return "";
}
const oaUsage = (u?: OaResponse["usage"]): AiUsage | undefined => (u ? { inputTokens: u.prompt_tokens ?? 0, outputTokens: u.completion_tokens ?? 0 } : undefined);

async function* parseSse(res: Response): AsyncGenerator<StreamChunk> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line.startsWith("data:")) continue; // skips SSE comments such as OpenRouter keep-alives
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") return;
      let json: OaResponse;
      try {
        json = JSON.parse(payload);
      } catch {
        continue;
      }
      if (json.error) throw new AiHttpError(Number(json.error.code) || 502, json.error.message ?? "stream error");
      const text = json.choices?.[0]?.delta?.content ?? undefined;
      yield { text: text || undefined, usage: oaUsage(json.usage) };
    }
  }
}

// ───────────────────────── Public API ─────────────────────────
export async function aiText(opts: { system: string; turns: ChatTurn[]; maxTokens?: number; config?: EngineConfig; signal?: AbortSignal }) {
  const cfg = opts.config ?? (await requireAi());
  const maxTokens = opts.maxTokens ?? 1024;
  if (cfg.provider === "GEMINI") {
    const res = await gemini(cfg.apiKey!).models.generateContent({
      model: cfg.model,
      contents: toGeminiContents(opts.turns),
      config: { systemInstruction: opts.system, maxOutputTokens: maxTokens, abortSignal: opts.signal ?? timeoutSignal() },
    });
    return { text: res.text ?? "", usage: geminiUsage(res.usageMetadata), model: modelLabel(cfg) };
  }
  const res = await oaPost(cfg, oaBody(cfg, opts.system, opts.turns, maxTokens), opts.signal);
  const data = (await res.json()) as OaResponse;
  return { text: oaText(data), usage: oaUsage(data.usage), model: modelLabel(cfg) };
}

/** Opens the stream before returning, so connection/auth errors surface as normal API errors. */
export async function aiStream(opts: { system: string; turns: ChatTurn[]; maxTokens?: number; config?: EngineConfig }): Promise<{ stream: AsyncGenerator<StreamChunk>; model: string }> {
  const cfg = opts.config ?? (await requireAi());
  const maxTokens = opts.maxTokens ?? 2048;
  if (cfg.provider === "GEMINI") {
    const it = await gemini(cfg.apiKey!).models.generateContentStream({
      model: cfg.model,
      contents: toGeminiContents(opts.turns),
      config: { systemInstruction: opts.system, maxOutputTokens: maxTokens, abortSignal: timeoutSignal() },
    });
    async function* wrap(): AsyncGenerator<StreamChunk> {
      for await (const c of it) yield { text: c.text || undefined, usage: geminiUsage(c.usageMetadata) };
    }
    return { stream: wrap(), model: modelLabel(cfg) };
  }
  const extra: Record<string, unknown> = { stream: true };
  if (cfg.provider !== "OPENAI_COMPATIBLE") extra.stream_options = { include_usage: true };
  const res = await oaPost(cfg, oaBody(cfg, opts.system, opts.turns, maxTokens, extra));
  return { stream: parseSse(res), model: modelLabel(cfg) };
}

/**
 * Structured JSON output. Uses native JSON-schema mode where available and degrades
 * gracefully (json_object → plain prompt) for models that don't support it.
 * The caller must still validate the result (we do, with Zod).
 */
export async function aiJson(opts: { system: string; prompt: string; schema: unknown; schemaName: string; maxTokens?: number; config?: EngineConfig }) {
  const cfg = opts.config ?? (await requireAi());
  const maxTokens = opts.maxTokens ?? 4096;
  if (cfg.provider === "GEMINI") {
    const res = await gemini(cfg.apiKey!).models.generateContent({
      model: cfg.model,
      contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
      config: { systemInstruction: opts.system, responseMimeType: "application/json", responseJsonSchema: opts.schema, maxOutputTokens: maxTokens, abortSignal: timeoutSignal() },
    });
    return { text: res.text ?? "", usage: geminiUsage(res.usageMetadata), model: modelLabel(cfg) };
  }
  const prompt = `${opts.prompt}\n\nReturn ONLY a JSON object (no markdown) that matches this JSON Schema:\n${JSON.stringify(opts.schema)}`;
  const formats: (Record<string, unknown> | null)[] = [
    { type: "json_schema", json_schema: { name: opts.schemaName, schema: opts.schema, strict: false } },
    { type: "json_object" },
    null,
  ];
  let lastErr: unknown;
  for (const fmt of formats) {
    try {
      const res = await oaPost(cfg, oaBody(cfg, opts.system, [{ role: "user", content: prompt }], maxTokens, fmt ? { response_format: fmt } : {}));
      const data = (await res.json()) as OaResponse;
      return { text: oaText(data), usage: oaUsage(data.usage), model: modelLabel(cfg) };
    } catch (err) {
      lastErr = err;
      // Only fall back when the provider rejects the response_format itself.
      if (!(err instanceof AiHttpError && (err.status === 400 || err.status === 422))) throw err;
    }
  }
  throw lastErr;
}

/** Strips ```json fences some models add even in JSON mode. */
export function parseJsonLoose(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("Invalid JSON from AI");
  }
}
