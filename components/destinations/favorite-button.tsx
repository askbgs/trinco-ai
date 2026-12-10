"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  destinationId,
  initial,
  signedIn,
  variant = "icon",
}: {
  destinationId: string;
  initial: boolean;
  signedIn: boolean;
  variant?: "icon" | "pill";
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!signedIn) {
      toast.info(t("common.signInRequired"));
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setBusy(true);
    const next = !fav;
    setFav(next);
    try {
      await api("/api/favorites", { method: next ? "POST" : "DELETE", json: { destinationId } });
      toast.success(next ? t("favorites.added") : t("favorites.removed"));
      router.refresh();
    } catch {
      setFav(!next);
      toast.error(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const label = fav ? t("destinations.removeFavorite") : t("destinations.addFavorite");
  if (variant === "pill") {
    return (
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={fav} className={cn("inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 transition", fav ? "bg-coral/10 text-coral ring-coral/30" : "bg-white text-navy ring-navy/10 hover:ring-navy/25")}>
        <Heart className={cn("size-4", fav && "fill-coral")} /> {label}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={fav}
      aria-label={label}
      title={label}
      className="grid size-9 place-items-center rounded-full bg-white/90 text-navy shadow-sm backdrop-blur transition hover:scale-105"
    >
      <Heart className={cn("size-4", fav ? "fill-coral text-coral" : "text-navy/70")} />
    </button>
  );
}
