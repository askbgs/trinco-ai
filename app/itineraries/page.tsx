import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Globe2, Plus, Route } from "lucide-react";
import { db } from "@/lib/db";
import { getTranslator } from "@/lib/i18n/server";
import { requireUserPage } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DeleteItineraryButton } from "@/components/itinerary/delete-itinerary-button";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("itinerary.myTrips") };
}

export default async function ItinerariesPage() {
  const user = await requireUserPage("/itineraries");
  const { t } = await getTranslator();
  const items = await db.itinerary.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="container-page pb-10 pt-28">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">{t("itinerary.myTrips")}</h1>
          <p className="mt-2 text-navy/60">{t("itinerary.myTripsSubtitle")}</p>
        </div>
        <Button asChild><Link href="/plan-my-trip"><Plus /> {t("nav.plan")}</Link></Button>
      </div>
      {items.length === 0 ? (
        <div className="rounded-3xl bg-white p-14 text-center shadow-soft ring-1 ring-navy/5">
          <Route className="mx-auto size-10 text-ocean-500" />
          <p className="mt-4 text-navy/60">{t("itinerary.noTrips")}</p>
          <Button asChild className="mt-6"><Link href="/plan-my-trip">{t("home.ctaButton")}</Link></Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => {
            const data = it.itineraryData as { overview?: string; days?: unknown[] };
            return (
              <div key={it.id} className="group relative flex flex-col rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5 transition hover:shadow-lift">
                <div className="flex items-center gap-2">
                  <Badge variant="teal"><CalendarDays /> {it.duration === "half" ? t("plan.durations.half") : t("itinerary.daysCount", { count: Array.isArray(data.days) ? data.days.length : it.duration })}</Badge>
                  {it.isPublic && <Badge><Globe2 /> {t("itinerary.share")}</Badge>}
                </div>
                <Link href={`/itineraries/${it.id}`} className="mt-4 text-xl font-semibold after:absolute after:inset-0 group-hover:text-ocean-600">{it.title}</Link>
                <p className="mt-2 line-clamp-3 text-sm text-navy/60">{data.overview}</p>
                <div className="relative z-10 mt-auto flex items-center justify-between pt-5 text-xs text-navy/50">
                  <span>{it.destination} · {it.createdAt.toISOString().slice(0, 10)}</span>
                  <DeleteItineraryButton id={it.id} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
