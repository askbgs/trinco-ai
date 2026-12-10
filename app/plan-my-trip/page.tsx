import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isAiConfigured } from "@/lib/ai/settings";
import { destinationOptions } from "@/lib/itinerary-page";
import { TripPlanner } from "@/components/itinerary/trip-planner";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("plan.title"), description: t("plan.subtitle") };
}

export default async function PlanPage() {
  const { t, locale } = await getTranslator();
  const user = await getCurrentUser().catch(() => null);
  const destinations = await destinationOptions(locale);
  return (
    <div className="pt-16">
      <section className="bg-gradient-to-br from-navy via-ocean-800 to-ocean-600 pb-28 pt-14 text-white">
        <div className="container-page">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t("plan.title")}</h1>
          <p className="mt-3 max-w-xl text-white/80">{t("plan.subtitle")}</p>
        </div>
      </section>
      <div className="container-page -mt-20">
        <Suspense>
          <TripPlanner destinations={destinations} signedIn={Boolean(user)} aiConfigured={await isAiConfigured().catch(() => false)} />
        </Suspense>
      </div>
    </div>
  );
}
