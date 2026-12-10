"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { api, ClientApiError } from "@/lib/fetcher";
import type { RecommendationResult } from "@/types/ai";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const INTERESTS = ["beaches", "history", "culture", "temples", "wildlife", "adventure", "food", "photography", "relaxation", "family", "nature"] as const;
const GROUPS = ["solo", "couple", "family", "friends", "group"] as const;

export function RecommendationsPanel({ defaultInterest, aiConfigured }: { defaultInterest?: string; aiConfigured: boolean }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [interests, setInterests] = useState<string[]>(defaultInterest ? [defaultInterest] : ["beaches", "culture"]);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("family");
  const [days, setDays] = useState(2);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RecommendationResult | null>(null);

  async function run() {
    setBusy(true);
    setResult(null);
    try {
      const res = await api<RecommendationResult>("/api/ai/recommendations", {
        method: "POST",
        json: { currentDestination: "Trincomalee", durationDays: days, interests, group, travelMonth: new Date().getMonth() + 1, language: locale },
      });
      setResult(res);
    } catch (err) {
      toast.error(err instanceof ClientApiError ? (err.status === 429 ? t("common.rateLimited") : err.message) : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  if (!aiConfigured) return null;
  if (!open) {
    return (
      <Button variant="teal" onClick={() => setOpen(true)} className="mt-4"><Wand2 /> {t("recommend.button")}</Button>
    );
  }
  return (
    <section className="mt-6 rounded-2xl bg-gradient-to-br from-ocean-50 to-teal-50 p-5 ring-1 ring-ocean-500/15 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-teal-brand" /> {t("recommend.title")}</h2>
      <p className="mt-1 text-sm text-navy/60">{t("recommend.subtitle")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {INTERESTS.map((i) => (
          <Chip key={i} selected={interests.includes(i)} onClick={() => setInterests((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}>{t(`plan.interestOptions.${i}`)}</Chip>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Select aria-label={t("plan.group")} value={group} onChange={(e) => setGroup(e.target.value as typeof group)} className="w-40">
          {GROUPS.map((g) => <option key={g} value={g}>{t(`plan.groups.${g}`)}</option>)}
        </Select>
        <Select aria-label={t("recommend.days")} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-32">
          {[1, 2, 3, 5, 7].map((d) => <option key={d} value={d}>{d} {t("recommend.days")}</option>)}
        </Select>
        <Button onClick={run} loading={busy} disabled={interests.length === 0}><Wand2 /> {t("recommend.button")}</Button>
      </div>
      {busy && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          <span className="sr-only">{t("recommend.loading")}</span>
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      )}
      {result && (
        <div className="mt-5" aria-live="polite">
          <p className="text-sm text-navy/75">{result.summary}</p>
          {result.suggestedRoute.length > 0 && <p className="mt-2 text-xs text-navy/60"><strong>{t("recommend.route")}:</strong> {result.suggestedRoute.join(" → ")}</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.recommendations.map((r, i) => (
              <div key={i} className="flex flex-col rounded-xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={r.kind === "hidden_gem" ? "teal" : "default"}>{t(`recommend.kinds.${r.kind}`)}</Badge>
                  {r.external && <Badge variant="warning">{t("itinerary.external")}</Badge>}
                </div>
                <p className="mt-2 font-semibold">{r.destinationSlug ? <Link href={`/destinations/${r.destinationSlug}`} className="hover:text-ocean-600">{r.name}</Link> : r.name}</p>
                <p className="mt-1 flex-1 text-sm text-navy/65">{r.reason}</p>
                {r.mapsUrl && <a href={r.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ocean-600"><MapPin className="size-3.5" /> {t("common.openInMaps")}</a>}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
