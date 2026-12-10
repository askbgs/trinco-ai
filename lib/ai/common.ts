import "server-only";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { ApiError } from "@/lib/api";
import type { AiFeature } from "@/lib/generated/prisma/enums";

export const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 45_000;
export const MAX_PROMPT_CHARS = Number(process.env.AI_MAX_PROMPT_CHARS) || 2_000;

export type AiUsage = { inputTokens: number; outputTokens: number };

export function timeoutSignal(ms = AI_TIMEOUT_MS) {
  return AbortSignal.timeout(ms);
}

/** HTTP error from an AI provider. The body is logged server-side only, never returned to clients. */
export class AiHttpError extends Error {
  constructor(public status: number, public body: string) {
    super(`AI provider HTTP ${status}`);
  }
}

export async function logAiUsage(params: {
  userId?: string | null;
  clientKey: string;
  feature: AiFeature;
  model: string;
  usage?: AiUsage;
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
        model: params.model.slice(0, 120),
        inputTokens: params.usage?.inputTokens ?? 0,
        outputTokens: params.usage?.outputTokens ?? 0,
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

/** Maps SDK / network / provider failures to user-safe API errors. Never leaks keys or prompts. */
export function toAiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  const status = err instanceof AiHttpError ? err.status : undefined;
  const message = err instanceof Error ? err.message : String(err);
  const detail = err instanceof AiHttpError ? err.body.slice(0, 300) : message.slice(0, 300);
  const name = err instanceof Error ? err.name : "";
  if (name === "TimeoutError" || name === "AbortError" || /aborted|timeout/i.test(message)) {
    return new ApiError(504, "AI_TIMEOUT", "The AI took too long to respond. Please try again.");
  }
  if (status === 429 || /\b429\b|quota|exhausted|rate limit/i.test(message)) {
    logger.warn("AI provider rate limited", { detail });
    return new ApiError(429, "AI_QUOTA", "The AI service is busy. Please try again shortly.");
  }
  if (status === 401 || status === 403 || /API key|permission|\b401\b|\b403\b/i.test(message)) {
    logger.error("AI provider auth error", { detail });
    return new ApiError(503, "AI_AUTH", "The AI service is not available right now.");
  }
  if (status === 404 || /not found|does not exist|no endpoints/i.test(detail)) {
    logger.error("AI model not found", { detail });
    return new ApiError(503, "AI_MODEL_UNAVAILABLE", "The selected AI model is unavailable. An admin should pick another model.");
  }
  logger.error("AI provider error", { status, detail });
  return new ApiError(502, "AI_ERROR", "The AI service returned an error. Please try again.");
}
