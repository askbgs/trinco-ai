import "server-only";
import { logger } from "@/lib/logger";

/**
 * PinPicX image hosting client (https://pinpicx.app/api-docs).
 *   POST /v1/upload        multipart: image, name?, album?  → data.url (direct link)
 *   GET  /v1/images/{id}   poll while the upload is still processing (HTTP 202)
 * The API key is sent in the X-API-Key header (never in the URL) and never leaves the server.
 */
const API = () => (process.env.PINPICX_API_URL || "https://pinpicx.app").replace(/\/+$/, "");

export function pinpicxEnabled() {
  return Boolean(process.env.PINPICX_API_KEY);
}

export class PinpicxError extends Error {
  constructor(public code: string, message: string, public status = 502) {
    super(message);
  }
}

const FRIENDLY: Record<string, [number, string]> = {
  no_key: [503, "Image upload isn't configured (PINPICX_API_KEY is not set). Paste an image URL instead."],
  invalid_key: [503, "PinPicX rejected the API key. Check PINPICX_API_KEY."],
  rate_limited: [429, "PinPicX hourly upload limit reached. Try again later or upgrade the PinPicX plan."],
  storage_full: [507, "PinPicX storage is full. Free up space or upgrade the plan."],
  file_too_large: [413, "The image is too large for PinPicX (max 32 MB)."],
  unsupported_type: [415, "PinPicX does not accept this file type. Use JPG, PNG, WebP or GIF."],
  invalid_image: [400, "PinPicX could not read this image. Try another file."],
  blocked_content: [422, "PinPicX blocked this image."],
  not_found: [400, "The configured PinPicX album was not found (check PINPICX_ALBUM_ID)."],
  timeout: [504, "PinPicX took too long to process the image. Try again."],
};

export type PinpicxImage = { id: string; url: string; thumbUrl: string | null; mediumUrl: string | null; width: number | null; height: number | null };

type PinData = {
  id?: string;
  url?: string;
  display_url?: string;
  width?: number | string;
  height?: number | string;
  thumb?: { url?: string };
  medium?: { url?: string };
};
type PinResponse = { success?: boolean; status?: number; data?: PinData; error?: { code?: string; message?: string } };

function fail(code: string, status?: number): never {
  const [s, msg] = FRIENDLY[code] ?? [status && status >= 400 ? status : 502, "Image upload failed. Please try again."];
  throw new PinpicxError(code, msg, s);
}

async function call(path: string, init: RequestInit = {}, timeoutMs = 70_000) {
  const key = process.env.PINPICX_API_KEY;
  if (!key) fail("no_key");
  let res: Response;
  try {
    res = await fetch(`${API()}${path}`, { ...init, headers: { ...(init.headers ?? {}), "X-API-Key": key! }, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    logger.warn("pinpicx.network", { error: err instanceof Error ? err.message : String(err) });
    fail(err instanceof Error && /timeout|abort/i.test(err.name + err.message) ? "timeout" : "network");
  }
  const body = (await res.json().catch(() => ({}))) as PinResponse;
  return { status: res.status, body };
}

function toImage(d: PinData): PinpicxImage {
  const url = d.url || d.display_url;
  if (!d.id || !url) fail("bad_response");
  const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : null);
  return { id: d.id!, url: url!, thumbUrl: d.thumb?.url ?? null, mediumUrl: d.medium?.url ?? null, width: num(d.width), height: num(d.height) };
}

export async function uploadToPinpicx(file: Blob, name: string): Promise<PinpicxImage> {
  const form = new FormData();
  form.append("image", file, name);
  form.append("name", name.replace(/\.[a-z0-9]+$/i, "").slice(0, 100));
  if (process.env.PINPICX_ALBUM_ID) form.append("album", process.env.PINPICX_ALBUM_ID);

  const { status, body } = await call("/v1/upload", { method: "POST", body: form });
  if (status === 200 && body.data) return toImage(body.data);

  // Long-running processing: poll GET /v1/images/{id} until it returns 200.
  if (status === 202 && body.data?.id) {
    const id = encodeURIComponent(body.data.id);
    const deadline = Date.now() + 90_000;
    for (let wait = 2_000; Date.now() < deadline; wait = Math.min(wait * 1.5, 10_000)) {
      await new Promise((r) => setTimeout(r, wait));
      const poll = await call(`/v1/images/${id}`, { method: "GET" }, 20_000);
      if (poll.status === 200 && poll.body.data) return toImage(poll.body.data);
      if (poll.status !== 202) fail(poll.body.error?.code ?? "upload_failed", poll.status);
    }
    fail("timeout");
  }

  logger.warn("pinpicx.upload_failed", { status, code: body.error?.code });
  fail(body.error?.code ?? "upload_failed", status);
}
