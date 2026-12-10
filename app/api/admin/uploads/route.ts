import { ApiError, handler, json } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { checkBurst } from "@/lib/ai/rate-limit";
import { pinpicxEnabled, PinpicxError, uploadToPinpicx } from "@/lib/pinpicx";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_BYTES = 15 * 1024 * 1024; // images are resized in the browser first; this is a safety cap
const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

/** Verifies the file's magic bytes so a renamed script can't be uploaded as an "image". */
function sniff(buf: Uint8Array): string | null {
  const s = (o: number, sig: number[]) => sig.every((b, i) => buf[o + i] === b);
  if (s(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (s(0, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (s(0, [0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (s(0, [0x52, 0x49, 0x46, 0x46]) && s(8, [0x57, 0x45, 0x42, 0x50])) return "image/webp";
  if (s(4, [0x66, 0x74, 0x79, 0x70]) && /avi[fs]/.test(String.fromCharCode(...buf.slice(8, 12)))) return "image/avif";
  return null;
}

export const GET = handler(async () => {
  await requireAdmin();
  return json({ enabled: pinpicxEnabled() });
});

export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  if (!pinpicxEnabled()) throw new ApiError(503, "UPLOADS_DISABLED", "Image upload isn't configured (PINPICX_API_KEY is not set). Paste an image URL instead.");
  checkBurst(`upload:${admin.id}`, 20);

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES + 100_000) throw new ApiError(413, "FILE_TOO_LARGE", "Image is too large (max 15 MB).");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "INVALID_FORM", "Send the image as multipart/form-data in a field named 'file'.");
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new ApiError(400, "NO_FILE", "No image file received.");
  if (file.size > MAX_BYTES) throw new ApiError(413, "FILE_TOO_LARGE", "Image is too large (max 15 MB).");

  const buf = new Uint8Array(await file.arrayBuffer());
  const type = sniff(buf.slice(0, 16));
  if (!type || !ALLOWED[type]) throw new ApiError(415, "UNSUPPORTED_TYPE", "Only JPG, PNG, WebP, GIF or AVIF images are allowed.");

  const base = (file.name || "image").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "image";
  const name = `trinco-${base}-${Date.now().toString(36)}.${ALLOWED[type]}`;
  try {
    const image = await uploadToPinpicx(new Blob([buf], { type }), name);
    logger.info("admin.upload", { adminId: admin.id, pinpicxId: image.id, bytes: file.size });
    return json({ image }, 201);
  } catch (err) {
    if (err instanceof PinpicxError) throw new ApiError(err.status, err.code.toUpperCase(), err.message);
    throw err;
  }
});
