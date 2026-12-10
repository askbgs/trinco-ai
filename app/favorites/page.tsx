import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { db } from "@/lib/db";
import { getTranslator } from "@/lib/i18n/server";
import { requireUserPage } from "@/lib/auth/guards";
import { listDestinations } from "@/lib/destinations";
import { DestinationCard } from "@/components/destinations/destination-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("favorites.title") };
}

export default async function FavoritesPage() {
  const user = await requireUserPage("/favorites");
  const { t, locale } = await getTranslator();
  const favs = await db.favorite.findMany({ where: { userId: user.id }, select: { destinationId: true } });
  const ids = new Set(favs.map((f) => f.destinationId));
  const list = (await listDestinations({ locale })).filter((d) => ids.has(d.id));
  const labels = { featured: t("destinations.featured"), pending: t("common.pendingVerification") };
  return (
    <div className="container-page pb-10 pt-28">
      <h1 className="mb-8 font-display text-4xl font-semibold">{t("favorites.title")}</h1>
      {list.length === 0 ? (
        <div className="rounded-3xl bg-white p-14 text-center shadow-soft ring-1 ring-navy/5">
          <Heart className="mx-auto size-10 text-coral" />
          <p className="mt-4 text-navy/60">{t("favorites.empty")}</p>
          <Button asChild className="mt-6"><Link href="/destinations">{t("home.exploreButton")}</Link></Button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((d) => <DestinationCard key={d.id} d={d} labels={labels} favorite={{ initial: true, signedIn: true }} />)}
        </div>
      )}
    </div>
  );
}
