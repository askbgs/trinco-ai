"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { api } from "@/lib/fetcher";
import { ConfirmButton } from "@/components/ui/confirm";

export function DeleteItineraryButton({ id, redirectTo }: { id: string; redirectTo?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <ConfirmButton
      title={t("common.delete")}
      onConfirm={async () => {
        try {
          await api(`/api/itineraries/${id}`, { method: "DELETE" });
          toast.success(t("itinerary.deleted"));
          if (redirectTo) router.push(redirectTo);
          router.refresh();
        } catch {
          toast.error(t("common.error"));
        }
      }}
    >
      <button type="button" className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-navy/50 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-3.5" /> {t("common.delete")}</button>
    </ConfirmButton>
  );
}
