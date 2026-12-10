import "server-only";
import { GoogleGenAI, type GenerateContentResponseUsageMetadata } from "@google/genai";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { ApiError } from "@/lib/api";
import type { AiFeature } from "@/lib/generated/prisma/enums";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
export const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 45_000;
export const MAX_PROMPT_CHARS = Number(process.env.AI_MAX_PROMPT_CHARS) || 2_000;

let client: GoogleGenAI | null = null;

export function isAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function getGemini() {
  if (!process.env.GEMINI_API_KEY) {
    throw new ApiError(503, "AI_NOT_CONFIGURED", "AI is not configured. Set GEMINI_API_KEY on the server.");
  }
  if (!client) {
    // GEMINI_BASE_URL is optional (API gateways / local mock servers for testing).
    const baseUrl = process.env.GEMINI_BASE_URL;
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, ...(baseUrl ? { httpOptions: { baseUrl } } : {}) });
  }
  return client;
}

export function timeoutSignal(ms = AI_TIMEOUT_MS) {
  return AbortSignal.timeout(ms);
}

export async function logAiUsage(params: {
  userId?: string | null;
  clientKey: string;
  feature: AiFeature;
  usage?: GenerateContentResponseUsageMetadata;
  success: boolean;
  errorCode?: string;
  startedAt: number;
  meta?: Record<string, unknown>;
}) {
  try {
    await db.aiUsageLog.create({
      data: {
        userId: params.userId ?? null,
        clientKey: params.clientKey,
        feature: params.feature,
        model: GEMINI_MODEL,
        inputTokens: params.usage?.promptTokenCount ?? 0,
        outputTokens: (params.usage?.candidatesTokenCount ?? 0) + (params.usage?.thoughtsTokenCount ?? 0),
        success: params.success,
        errorCode: params.errorCode,
        latencyMs: Date.now() - params.startedAt,
        meta: params.meta ? JSON.parse(JSON.stringify(params.meta)) : undefined,
      },
    });
  } catch (err) {
    logger.warn("Failed to log AI usage", { error: err instanceof Error ? err.message : String(err) });
  }
}

/** Maps SDK / network failures to user-safe API errors. Never leaks keys or prompts. */
export function toAiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  const message = err instanceof Error ? err.message : String(err);
  const name = err instanceof Error ? err.name : "";
  if (name === "TimeoutError" || name === "AbortError" || /aborted|timeout/i.test(message)) {
    return new ApiError(504, "AI_TIMEOUT", "The AI took too long to respond. Please try again.");
  }
  if (/429|quota|exhausted/i.test(message)) {
    return new ApiError(429, "AI_QUOTA", "The AI service is busy. Please try again shortly.");
  }
  if (/API key|permission|401|403/i.test(message)) {
    logger.error("Gemini auth error", { message: message.slice(0, 200) });
    return new ApiError(503, "AI_AUTH", "The AI service is not available right now.");
  }
  logger.error("Gemini error", { message: message.slice(0, 300) });
  return new ApiError(502, "AI_ERROR", "The AI service returned an error. Please try again.");
}
