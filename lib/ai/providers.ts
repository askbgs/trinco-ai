export const AI_PROVIDERS = ["GEMINI", "OPENAI", "OPENROUTER", "OPENAI_COMPATIBLE"] as const;
export type AiProviderId = (typeof AI_PROVIDERS)[number];

export const PROVIDER_META: Record<
  AiProviderId,
  { label: string; envKey: string; defaultBaseUrl: string | null; defaultModel: string; keyRequiredForModels: boolean; help: string }
> = {
  GEMINI: {
    label: "Google Gemini",
    envKey: "GEMINI_API_KEY",
    defaultBaseUrl: null,
    defaultModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    keyRequiredForModels: true,
    help: "Key from Google AI Studio (aistudio.google.com).",
  },
  OPENAI: {
    label: "OpenAI",
    envKey: "OPENAI_API_KEY",
    defaultBaseUrl: "https://api.openai.com/v1",
    defaultModel: "",
    keyRequiredForModels: true,
    help: "Key from platform.openai.com → API keys.",
  },
  OPENROUTER: {
    label: "OpenRouter",
    envKey: "OPENROUTER_API_KEY",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "",
    keyRequiredForModels: false,
    help: "One key for hundreds of models (openrouter.ai/keys). The model list loads without a key.",
  },
  OPENAI_COMPATIBLE: {
    label: "OpenAI-compatible",
    envKey: "OPENAI_COMPATIBLE_API_KEY",
    defaultBaseUrl: process.env.OPENAI_COMPATIBLE_BASE_URL || null,
    defaultModel: "",
    keyRequiredForModels: false,
    help: "Any /v1/chat/completions API — e.g. Groq, DeepSeek, Together, Mistral, or a self-hosted Ollama / vLLM server.",
  },
};

export function isProvider(v: unknown): v is AiProviderId {
  return typeof v === "string" && (AI_PROVIDERS as readonly string[]).includes(v);
}

export type ModelOption = {
  id: string;
  name: string;
  description?: string;
  contextLength?: number | null;
  /** USD per 1M tokens, when the provider publishes it. */
  pricing?: { input: number | null; output: number | null } | null;
  /** Whether the provider reports structured-output / JSON support (null = unknown). */
  jsonSupport?: boolean | null;
};
