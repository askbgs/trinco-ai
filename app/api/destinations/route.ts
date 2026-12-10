import { handler, json } from "@/lib/api";
import { listDestinations } from "@/lib/destinations";
import { getLocale } from "@/lib/i18n/server";
import { isLocale } from "@/lib/i18n/config";

export const GET = handler(async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const lang = sp.get("lang");
  const sort = sp.get("sort");
  const destinations = await listDestinations({
    q: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    region: sp.get("region") ?? undefined,
    interest: sp.get("interest") ?? undefined,
    featured: sp.get("featured") === "true",
    sort: sort === "name" || sort === "category" ? sort : "popular",
    limit: Math.min(Number(sp.get("limit")) || 100, 200),
    locale: isLocale(lang) ? lang : await getLocale(),
  });
  return json({ destinations, count: destinations.length });
});
