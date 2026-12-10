"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGrid, LocateFixed, Map as MapIcon, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import type { DestinationCard as Card } from "@/types/destination";
import { DestinationCard } from "./destination-card";
import { DestinationMap } from "@/components/maps/destination-map";
import { RecommendationsPanel } from "./recommendations-panel";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { haversineKm } from "@/lib/maps/links";
import { cn } from "@/lib/utils";

type Category = { slug: string; name: string; count: number };
type Initial = { q: string; category: string; interest: string; scope: "all" | "trincomalee" | "sri-lanka"; view: "list" | "map"; sort: "popular" | "name" | "category" };

const INTERESTS = ["beaches", "history", "culture", "temples", "wildlife", "adventure", "food", "photography", "relaxation", "family", "nature"] as const;

export function DestinationExplorer({
  destinations,
  categories,
  favoriteIds,
  signedIn,
  initial,
  aiConfigured,
}: {
  destinations: Card[];
  categories: Category[];
  favoriteIds: string[];
  signedIn: boolean;
  initial: Initial;
  aiConfigured: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(initial.q);
  const [category, setCategory] = useState(initial.category);
  const [interest, setInterest] = useState(initial.interest);
  const [scope, setScope] = useState(initial.scope);
  const [view, setView] = useState(initial.view);
  const [sort, setSort] = useState<Initial["sort"] | "distance">(initial.sort);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const favs = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  function syncUrl(next: Partial<Initial>) {
    const state = { q, category, interest, scope, view, sort: sort === "distance" ? "popular" : sort, ...next };
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.category) params.set("category", state.category);
    if (state.interest) params.set("interest", state.interest);
    if (state.scope !== "all") params.set("scope", state.scope);
    if (state.view !== "list") params.set("view", state.view);
    if (state.sort !== "popular") params.set("sort", state.sort);
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false });
  }

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = destinations.filter((d) => {
      if (category && d.category.slug !== category) return false;
      if (interest && !d.tags.includes(interest)) return false;
      if (scope === "trincomalee" && d.region !== "Trincomalee") return false;
      if (scope === "sri-lanka" && d.region === "Trincomalee") return false;
      if (needle) {
        const hay = `${d.name} ${d.description} ${d.category.name} ${d.region} ${d.tags.join(" ")}`.toLowerCase();
        if (!needle.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    if (sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "category") list = [...list].sort((a, b) => a.category.name.localeCompare(b.category.name) || a.name.localeCompare(b.name));
    else if (sort === "distance" && userLoc) list = [...list].sort((a, b) => haversineKm(userLoc, { lat: a.latitude, lng: a.longitude }) - haversineKm(userLoc, { lat: b.latitude, lng: b.longitude }));
    return list;
  }, [destinations, q, category, interest, scope, sort, userLoc]);

  function nearMe() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort("distance");
      },
      () => import("sonner").then(({ toast }) => toast.error(t("maps.locationDenied"))),
      { timeout: 10_000 },
    );
  }

  const labels = { featured: t("destinations.featured"), pending: t("common.pendingVerification") };
  const hasFilters = Boolean(q || category || interest || scope !== "all");

  return (
    <div>
      <div className="rounded-2xl bg-white p-4 shadow-lift ring-1 ring-navy/5 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-navy/40" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onBlur={() => syncUrl({ q })}
              placeholder={t("destinations.searchPlaceholder")}
              aria-label={t("common.search")}
              className="pl-10"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex">
            <Select aria-label={t("destinations.category")} value={category} onChange={(e) => { setCategory(e.target.value); syncUrl({ category: e.target.value }); }} className="lg:w-44">
              <option value="">{t("destinations.category")}: {t("common.all")}</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name} ({c.count})</option>)}
            </Select>
            <Select aria-label={t("destinations.region")} value={scope} onChange={(e) => { const v = e.target.value as Initial["scope"]; setScope(v); syncUrl({ scope: v }); }} className="lg:w-44">
              <option value="all">{t("destinations.region")}: {t("common.all")}</option>
              <option value="trincomalee">Trincomalee</option>
              <option value="sri-lanka">Sri Lanka</option>
            </Select>
            <Select aria-label={t("destinations.sort")} value={sort} onChange={(e) => { const v = e.target.value as Initial["sort"]; setSort(v); if (v !== ("distance" as string)) syncUrl({ sort: v }); }} className="lg:w-44">
              <option value="popular">{t("destinations.sortPopular")}</option>
              <option value="name">{t("destinations.sortName")}</option>
              <option value="category">{t("destinations.sortCategory")}</option>
              {userLoc && <option value="distance">{t("destinations.nearMe")}</option>}
            </Select>
            <div className="flex rounded-xl bg-sand-100 p-1">
              {(["list", "map"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => { setView(v); syncUrl({ view: v }); }}
                  aria-pressed={view === v}
                  className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition", view === v ? "bg-white text-navy shadow-sm" : "text-navy/60")}
                >
                  {v === "list" ? <LayoutGrid className="size-4" /> : <MapIcon className="size-4" />}
                  {v === "list" ? t("destinations.listView") : t("destinations.mapView")}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
          <Button size="sm" variant="outline" onClick={nearMe} className="shrink-0"><LocateFixed /> {t("destinations.nearMe")}</Button>
          {INTERESTS.map((i) => (
            <Chip key={i} selected={interest === i} onClick={() => { const v = interest === i ? "" : i; setInterest(v); syncUrl({ interest: v }); }} className="shrink-0">
              {t(`plan.interestOptions.${i}`)}
            </Chip>
          ))}
        </div>
        <RecommendationsPanel defaultInterest={interest || undefined} aiConfigured={aiConfigured} />
      </div>

      <div className="mb-5 mt-8 flex items-center justify-between">
        <p className="text-sm font-medium text-navy/60" aria-live="polite">{t("destinations.results", { count: filtered.length })}</p>
        {hasFilters && (
          <Button size="sm" variant="ghost" onClick={() => { setQ(""); setCategory(""); setInterest(""); setScope("all"); router.replace(pathname, { scroll: false }); }}>
            <X /> {t("destinations.clearFilters")}
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center shadow-soft">
          <p className="text-navy/60">{t("destinations.empty")}</p>
        </div>
      ) : view === "map" ? (
        <DestinationMap
          points={filtered.map((d) => ({ id: d.id, name: d.name, lat: d.latitude, lng: d.longitude, href: `/destinations/${d.slug}`, subtitle: d.category.name }))}
          height="h-[70vh]"
          onLocate={(loc) => { setUserLoc(loc); setSort("distance"); }}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((d) => (
            <div key={d.id} className="relative">
              <DestinationCard d={d} labels={labels} favorite={{ initial: favs.has(d.id), signedIn }} className="h-full" />
              {userLoc && (
                <p className="mt-1.5 text-xs text-navy/50">{t("destinations.kmAway", { km: haversineKm(userLoc, { lat: d.latitude, lng: d.longitude }).toFixed(1) })}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
