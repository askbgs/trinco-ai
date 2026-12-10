"use client";

import { useEffect, useRef, useState } from "react";
import { ImageUp, Loader2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";
const MAX_SOURCE = 32 * 1024 * 1024;
const MAX_EDGE = 2000;

/** Downscale large photos in the browser (keeps GIF/small files untouched) to save upload time and storage. */
async function prepare(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size < 600 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 3 * 1024 * 1024) {
      bmp.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // e.g. AVIF not decodable in this browser — upload the original
  }
}

type Uploaded = { url: string; thumbUrl: string | null };

async function uploadOne(file: File): Promise<Uploaded> {
  const body = new FormData();
  body.append("file", await prepare(file));
  const res = await fetch("/api/admin/uploads", { method: "POST", body });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? "Upload failed");
  return { url: data.image.url, thumbUrl: data.image.thumbUrl };
}

/**
 * Drag-and-drop / click-to-browse uploader backed by PinPicX.
 * Calls onUploaded with each hosted URL (one for single mode, many for multiple mode).
 */
export function ImageUploader({
  multiple,
  onUploaded,
  label,
  compact,
}: {
  multiple?: boolean;
  onUploaded: (urls: string[]) => void;
  label?: string;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [drag, setDrag] = useState(false);
  const [queue, setQueue] = useState<{ name: string; preview: string }[]>([]);

  useEffect(() => {
    fetch("/api/admin/uploads")
      .then((r) => r.json())
      .then((d) => setEnabled(Boolean(d.enabled)))
      .catch(() => setEnabled(false));
  }, []);

  async function handle(files: FileList | File[] | null) {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return toast.error("Choose a JPG, PNG, WebP or GIF image");
    const chosen = multiple ? list.slice(0, 12) : list.slice(0, 1);
    const tooBig = chosen.find((f) => f.size > MAX_SOURCE);
    if (tooBig) return toast.error(`${tooBig.name} is larger than 32 MB`);
    if (chosen.some((f) => f.type === "image/svg+xml" || /heic|heif/i.test(f.type))) return toast.error("SVG and HEIC images are not supported");

    const items = chosen.map((f) => ({ name: f.name, preview: URL.createObjectURL(f) }));
    setQueue((q) => [...q, ...items]);
    const urls: string[] = [];
    // Upload sequentially: friendlier to PinPicX hourly limits and easier to report per-file errors.
    for (const [i, f] of chosen.entries()) {
      try {
        urls.push((await uploadOne(f)).url);
      } catch (err) {
        toast.error(`${f.name}: ${err instanceof Error ? err.message : "upload failed"}`);
      } finally {
        URL.revokeObjectURL(items[i].preview);
        setQueue((q) => q.filter((x) => x !== items[i]));
      }
    }
    if (urls.length) {
      onUploaded(urls);
      toast.success(urls.length === 1 ? "Image uploaded to PinPicX" : `${urls.length} images uploaded to PinPicX`);
    }
    if (input.current) input.current.value = "";
  }

  if (enabled === false) {
    return (
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-500/20">
        Image upload is off — set <code>PINPICX_API_KEY</code> on the server to enable it. You can still paste an image URL.
      </p>
    );
  }

  const busy = queue.length > 0;
  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label={label ?? (multiple ? "Upload images" : "Upload image")}
        aria-busy={busy}
        onClick={() => !busy && input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !busy && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!busy) handle(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-center transition",
          compact ? "px-4 py-5" : "px-6 py-8",
          drag ? "border-ocean-500 bg-ocean-50" : "border-navy/15 bg-sand-50 hover:border-ocean-500/50 hover:bg-ocean-50/50",
          (busy || enabled === null) && "pointer-events-none opacity-70",
        )}
      >
        {busy ? <Loader2 className="size-7 animate-spin text-ocean-500" /> : multiple ? <UploadCloud className="size-7 text-ocean-500" /> : <ImageUp className="size-7 text-ocean-500" />}
        <p className="text-sm font-semibold text-navy">{busy ? "Uploading…" : label ?? (multiple ? "Drop images here or click to browse" : "Drop an image here or click to browse")}</p>
        <p className="text-xs text-navy/50">JPG, PNG, WebP, GIF or AVIF · up to 32 MB · large photos are resized to {MAX_EDGE}px · hosted on PinPicX</p>
        <input ref={input} type="file" accept={ACCEPT} multiple={multiple} className="hidden" onChange={(e) => handle(e.target.files)} />
      </div>
      {queue.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" aria-live="polite">
          {queue.map((q) => (
            <div key={q.preview} className="relative size-16 overflow-hidden rounded-lg ring-1 ring-navy/10">
              <img src={q.preview} alt={q.name} className="h-full w-full object-cover opacity-60" />
              <Loader2 className="absolute inset-0 m-auto size-5 animate-spin text-white drop-shadow" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function RemovableThumb({ src, alt, onRemove }: { src: string; alt: string; onRemove: () => void }) {
  return (
    <div className="relative">
      <img src={src} alt={alt} className="aspect-[4/3] w-full rounded-xl object-cover ring-1 ring-navy/10" />
      <button type="button" onClick={onRemove} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1.5 text-red-600 shadow" aria-label={`Remove ${alt}`}>
        <X className="size-3.5" />
      </button>
    </div>
  );
}
