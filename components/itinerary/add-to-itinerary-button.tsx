"use client";

import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { addPendingStop } from "@/lib/itinerary-draft";

export function AddToItineraryButton({ slug, name }: { slug: string; name: string }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <Button
      className="w-full"
      onClick={() => {
        addPendingStop({ slug, name });
        toast.success(t("itinerary.addedToPlan"), { description: name });
        router.push("/plan-my-trip");
      }}
    >
      <CalendarPlus /> {t("destinations.addToItinerary")}
    </Button>
  );
}
