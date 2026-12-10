import "server-only";
import { GoogleGenAI } from "@google/genai";
import { ApiError } from "@/lib/api";
import { AiHttpError } from "./common";
import type { AiProviderId, ModelOption } from "./providers";

const NON_CHAT = /(embed|tts|whisper|dall-e|image|audio|realtime|transcribe|moderation|search|computer-use|davinci|babbage|sora|veo|imagen|aqa|live|native-audio|robotics)/i;

async function getJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new AiHttpError(res.status, await res.text().catch(() => ""));
  return res.json();
}

const perMillion = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 1_000_000 * 1000) / 1000 : null;
};

/** Loads the live model catalogue of a provider. Keys stay on the server. */
export async function listModels(provider: AiProviderId, apiKey: string | null, baseUrl: string | null): Promise<ModelOption[]> {
  if (provider === "GEMINI") {
    if (!apiKey) throw new ApiError(400, "API_KEY_REQUIRED", "Enter a Gemini API key (or set GEMINI_API_KEY) to load models.");
    const ai = new GoogleGenAI({ apiKey, ...(process.env.GEMINI_BASE_URL ? { httpOptions: { baseUrl: process.env.GEMINI_BASE_URL } } : {}) });
    const out: ModelOption[] = [];
    const pager = await ai.models.list({ config: { pageSize: 100 } });
    for await (const m of pager) {
      const id = (m.name ?? "").replace(/^models\//, "");
      if (!id.startsWith("gemini") || NON_CHAT.test(id)) continue;
      if (m.supportedActions && !m.supportedActions.includes("generateContent")) continue;
      out.push({ id, name: m.displayName || id, description: m.description, contextLength: m.inputTokenLimit ?? null, jsonSupport: true });
      if (out.length > 300) break;
    }
    return out.sort((a, b) => b.id.localeCompare(a.id));
  }

  if (provider === "OPENROUTER") {
    const data = (await getJson(`${baseUrl ?? "https://openrouter.ai/api/v1"}/models`, apiKey ? { Authorization: `Bearer ${apiKey}` } : {})) as {
      data: { id: string; name?: string; description?: string; context_length?: number; pricing?: { prompt?: string; completion?: string }; supported_parameters?: string[]; architecture?: { output_modalities?: string[] } }[];
    };
    return data.data
      .filter((m) => !m.architecture?.output_modalities || m.architecture.output_modalities.includes("text"))
      .map((m) => ({
        id: m.id,
        name: m.name || m.id,
        description: m.description?.slice(0, 240),
        contextLength: m.context_length ?? null,
        pricing: { input: perMillion(m.pricing?.prompt), output: perMillion(m.pricing?.completion) },
        jsonSupport: m.supported_parameters ? m.supported_parameters.some((p) => p === "structured_outputs" || p === "response_format") : null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // OpenAI and any OpenAI-compatible server expose GET /models.
  if (!baseUrl) throw new ApiError(400, "BASE_URL_REQUIRED", "Enter the API base URL (e.g. https://api.groq.com/openai/v1).");
  if (provider === "OPENAI" && !apiKey) throw new ApiError(400, "API_KEY_REQUIRED", "Enter an OpenAI API key (or set OPENAI_API_KEY) to load models.");
  const data = (await getJson(`${baseUrl.replace(/\/$/, "")}/models`, apiKey ? { Authorization: `Bearer ${apiKey}` } : {})) as {
    data?: { id: string; created?: number; owned_by?: string }[];
    models?: { name: string }[]; // Ollama-style fallback
  };
  const rows = data.data ?? (data.models ?? []).map((m) => ({ id: m.name, created: 0 }));
  return rows
    .filter((m) => provider !== "OPENAI" || (/^(gpt|o\d|chatgpt)/i.test(m.id) && !NON_CHAT.test(m.id)))
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0) || a.id.localeCompare(b.id))
    .map((m) => ({ id: m.id, name: m.id, jsonSupport: provider === "OPENAI" ? true : null }));
}
