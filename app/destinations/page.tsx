import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { listCategories, listDestinations } from "@/lib/destinations";
import { getFavoriteIds } from "@/lib/favorites";
import { isAiConfigured } from "@/lib/ai/settings";
import { DestinationExplorer } from "@/components/destinations/destination-explorer";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("destinations.title"), description: t("destinations.subtitle") };
}

export default async function DestinationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { t, locale } = await getTranslator();
  const [destinations, categories, user] = await Promise.all([listDestinations({ locale }), listCategories(locale), getCurrentUser().catch(() => null)]);
  const favs = await getFavoriteIds(user?.id);
  return (
    <div className="pt-16">
      <section className="bg-gradient-to-b from-ocean-700 to-ocean-600 pb-24 pt-14 text-white">
        <div className="container-page">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t("destinations.title")}</h1>
          <p className="mt-3 max-w-xl text-white/80">{t("destinations.subtitle")}</p>
        </div>
      </section>
      <div className="container-page -mt-16">
        <DestinationExplorer
          destinations={destinations}
          categories={categories.filter((c) => c.count > 0)}
          favoriteIds={[...favs]}
          signedIn={Boolean(user)}
          aiConfigured={await isAiConfigured().catch(() => false)}
          initial={{
            q: sp.q ?? "",
            category: sp.category ?? "",
            interest: sp.interest ?? "",
            scope: sp.scope === "sri-lanka" ? "sri-lanka" : sp.scope === "trincomalee" ? "trincomalee" : "all",
            view: sp.view === "map" ? "map" : "list",
            sort: sp.sort === "name" || sp.sort === "category" ? sp.sort : "popular",
          }}
        />
      </div>
    </div>
  );
}
