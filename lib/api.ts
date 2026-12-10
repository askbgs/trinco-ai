import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { logger } from "@/lib/logger";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function json<T>(data: T, init?: number | ResponseInit) {
  return NextResponse.json(data, typeof init === "number" ? { status: init } : init);
}

export async function parseBody<T>(req: Request, schema: ZodType<T>, maxBytes = 64_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body too large");
  let raw: unknown;
  try {
    raw = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON");
  }
  return schema.parse(raw);
}

/** Wraps a route handler with consistent error handling + logging. */
export function handler<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) {
        return json({ error: { code: err.code, message: err.message, details: err.details } }, err.status);
      }
      if (err instanceof ZodError) {
        return json(
          { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } },
          400,
        );
      }
      const req = args[0] instanceof Request ? (args[0] as Request) : undefined;
      logger.error("Unhandled API error", {
        path: req ? new URL(req.url).pathname : undefined,
        error: err instanceof Error ? err.message : String(err),
      });
      return json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, 500);
    }
  };
}
