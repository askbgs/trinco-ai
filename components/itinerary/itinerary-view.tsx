"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, BedDouble, BookOpen, Car, Clock, Copy, Download, ExternalLink, Footprints, Lightbulb, MapPin, MessageCircle, Pencil, Plus,
  Printer, RefreshCw, Save, Settings2, Share2, Sunrise, Sun, Sunset, Trash2, Utensils, Wallet, X,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { api, ClientApiError } from "@/lib/fetcher";
import { saveDraft } from "@/lib/itinerary-draft";
import { mapsRouteUrl } from "@/lib/maps/links";
import type { ItineraryData, ItineraryItem, TripPreferences } from "@/types/itinerary";
import { DestinationMap } from "@/components/maps/destination-map";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn, formatLKR } from "@/lib/utils";

export type DestOption = { slug: string; name: string; region: string; latitude: number; longitude: number; visitMinutes: number | null };

const periodIcon = { morning: Sunrise, afternoon: Sun, evening: Sunset } as const;
const typeIcon = { visit: MapPin, meal: Utensils, travel: Car, activity: Footprints } as const;

export function ItineraryView({
  initialData,
  prefs,
  initialTitle,
  savedId: initialSavedId,
  initialIsPublic = false,
  initialShareToken = null,
  readOnly = false,
  signedIn,
  destinations,
  onRegenerate,
  onEditPreferences,
  regenerating,
}: {
  initialData: ItineraryData;
  prefs: TripPreferences | null;
  initialTitle: string;
  savedId?: string | null;
  initialIsPublic?: boolean;
  initialShareToken?: string | null;
  readOnly?: boolean;
  signedIn: boolean;
  destinations: DestOption[];
  onRegenerate?: () => void;
  onEditPreferences?: () => void;
  regenerating?: boolean;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [data, setData] = useState<ItineraryData>(initialData);
  const [title, setTitle] = useState(initialTitle);
  const [editingTitle, setEditingTitle] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(initialSavedId ?? null);
  const [dirty, setDirty] = useState(!initialSavedId);
  const [saving, setSaving] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(initialIsPublic ? initialShareToken : null);
  const [activeDay, setActiveDay] = useState(1);
  const [addFor, setAddFor] = useState<number | null>(null);
  const [story, setStory] = useState<string | null>(null);
  const [storyBusy, setStoryBusy] = useState(false);

  const bySlug = useMemo(() => new Map(destinations.map((d) => [d.slug, d])), [destinations]);

  function update(next: ItineraryData) {
    setData(next);
    setDirty(true);
    if (prefs) saveDraft({ prefs, data: next, title, savedId });
  }

  function removeItem(day: number, id: string) {
    update({ ...data, days: data.days.map((d) => (d.day === day ? { ...d, items: d.items.filter((i) => i.id !== id) } : d)) });
  }

  function addItem(day: number, slug: string, period: ItineraryItem["period"]) {
    const dest = bySlug.get(slug);
    if (!dest) return;
    const item: ItineraryItem = {
      id: `u${Date.now().toString(36)}`,
      period,
      type: "visit",
      name: dest.name,
      description: "",
      destinationSlug: dest.slug,
      durationMinutes: dest.visitMinutes,
      travelMinutes: null,
      external: false,
      latitude: dest.latitude,
      longitude: dest.longitude,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${dest.latitude},${dest.longitude}`,
    };
    const order = { morning: 0, afternoon: 1, evening: 2 };
    update({
      ...data,
      days: data.days.map((d) => {
        if (d.day !== day) return d;
        const items = [...d.items];
        const lastIdx = items.map((i) => order[i.period] <= order[period]).lastIndexOf(true);
        items.splice(lastIdx + 1, 0, item);
        return { ...d, items };
      }),
    });
    setAddFor(null);
    toast.success(t("itinerary.addedToPlan"), { description: dest.name });
  }

  async function save() {
    if (!signedIn) {
      if (prefs) saveDraft({ prefs, data, title, savedId });
      toast.info(t("itinerary.signInToSave"));
      router.push("/login?next=/plan-my-trip");
      return;
    }
    setSaving(true);
    try {
      if (savedId) {
        await api(`/api/itineraries/${savedId}`, { method: "PUT", json: { title, itineraryData: data } });
      } else {
        if (!prefs) return;
        const res = await api<{ id: string }>("/api/itineraries", { method: "POST", json: { title, preferences: prefs, itineraryData: data, language: locale } });
        setSavedId(res.id);
        if (prefs) saveDraft({ prefs, data, title, savedId: res.id });
      }
      setDirty(false);
      toast.success(t("itinerary.saved"));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    if (!savedId) {
      toast.info(t("itinerary.signInToSave"));
      return;
    }
    try {
      let token = shareToken;
      if (!token) {
        const res = await api<{ itinerary: { shareToken: string } }>(`/api/itineraries/${savedId}`, { method: "PUT", json: { isPublic: true } });
        token = res.itinerary.shareToken;
        setShareToken(token);
      }
      const url = `${window.location.origin}/share/${token}`;
      if (navigator.share) {
        await navigator.share({ title, text: data.overview.slice(0, 140), url }).catch(() => undefined);
      } else {
        await navigator.clipboard.writeText(url);
        toast.success(t("common.copied"));
      }
    } catch {
      toast.error(t("common.error"));
    }
  }

  async function makeStory() {
    setStoryBusy(true);
    try {
      const res = await api<{ story: string }>("/api/ai/trip-story", { method: "POST", json: { itineraryData: data, language: locale } });
      setStory(res.story);
    } catch (err) {
      toast.error(err instanceof ClientApiError && err.status === 429 ? t("common.rateLimited") : err instanceof ClientApiError ? err.message : t("common.error"));
    } finally {
      setStoryBusy(false);
    }
  }

  function askCompanion() {
    if (prefs) saveDraft({ prefs, data, title, savedId });
    else saveDraft({ prefs: { destination: "Trincomalee" } as TripPreferences, data, title, savedId });
    router.push("/assistant?context=itinerary");
  }

  const day = data.days.find((d) => d.day === activeDay) ?? data.days[0];
  const dayPoints = day.items
    .filter((i) => i.latitude != null && i.longitude != null)
    .map((i) => ({ id: i.id, name: i.name, lat: i.latitude!, lng: i.longitude!, href: i.destinationSlug ? `/destinations/${i.destinationSlug}` : undefined }));
  const allPoints = data.days.flatMap((d) => d.items.filter((i) => i.latitude != null).map((i) => ({ lat: i.latitude!, lng: i.longitude! })));
  const budgetRows = [
    { key: "transport", value: data.budget.transport },
    { key: "accommodation", value: data.budget.accommodation },
    { key: "food", value: data.budget.food },
    { key: "activities", value: data.budget.activities },
    { key: "other", value: data.budget.other },
  ];
  const budgetTotal = budgetRows.reduce((s, r) => s + (r.value || 0), 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-navy via-ocean-800 to-ocean-600 p-6 text-white shadow-lift sm:p-8 print:bg-none print:p-0 print:text-navy print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <Badge variant="glass" className="no-print">AI · {t("common.estimate")}</Badge>
            {editingTitle && !readOnly ? (
              <form onSubmit={(e) => { e.preventDefault(); setEditingTitle(false); setDirty(true); }} className="mt-3 flex gap-2">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} aria-label={t("itinerary.titleLabel")} className="text-navy" autoFocus />
                <Button type="submit" variant="teal">{t("common.save")}</Button>
              </form>
            ) : (
              <h1 className="mt-3 flex items-center gap-3 font-display text-3xl font-semibold sm:text-4xl">
                {title}
                {!readOnly && (
                  <button type="button" onClick={() => setEditingTitle(true)} className="no-print rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label={t("common.edit")}>
                    <Pencil className="size-4" />
                  </button>
                )}
              </h1>
            )}
            <p className="mt-3 max-w-3xl text-white/80 print:text-navy/80">{data.overview}</p>
          </div>
        </div>
        <div className="no-print mt-6 flex flex-wrap gap-2">
          {!readOnly && (
            <Button variant="teal" onClick={save} loading={saving} disabled={!dirty && Boolean(savedId)}>
              <Save /> {t("itinerary.save")}
            </Button>
          )}
          {!readOnly && onRegenerate && <Button variant="glass" onClick={onRegenerate} loading={regenerating}><RefreshCw /> {t("itinerary.regenerate")}</Button>}
          {!readOnly && onEditPreferences && <Button variant="glass" onClick={onEditPreferences}><Settings2 /> {t("itinerary.editPreferences")}</Button>}
          {!readOnly && <Button variant="glass" onClick={share}><Share2 /> {t("itinerary.share")}</Button>}
          <Button variant="glass" onClick={() => window.print()}><Printer /> {t("itinerary.print")}</Button>
          <Button variant="glass" onClick={() => { toast.info(t("itinerary.pdfHint")); setTimeout(() => window.print(), 400); }}><Download /> {t("itinerary.exportPdf")}</Button>
          <Button variant="glass" onClick={askCompanion}><MessageCircle /> {t("itinerary.companion")}</Button>
        </div>
        {shareToken && !readOnly && (
          <div className="no-print mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm">
            <ExternalLink className="size-4" />
            <Link href={`/share/${shareToken}`} className="truncate underline underline-offset-2">/share/{shareToken}</Link>
            <button type="button" className="ml-auto rounded-full p-1 hover:bg-white/10" aria-label={t("common.copied")} onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}/share/${shareToken}`); toast.success(t("common.copied")); }}>
              <Copy className="size-4" />
            </button>
          </div>
        )}
        {dirty && savedId && !readOnly && <p className="no-print mt-3 text-xs text-sun">{t("itinerary.unsaved")}</p>}
      </div>

      <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-500/20">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {t("itinerary.aiDisclaimer")}
      </p>

      <section className="print-break rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <h2 className="text-lg font-semibold">{t("itinerary.summary")}</h2>
        <p className="mt-2 leading-relaxed text-navy/75">{data.destinationSummary}</p>
      </section>

      {/* Day tabs */}
      {data.days.length > 1 && (
        <div className="no-print no-scrollbar flex gap-2 overflow-x-auto" role="tablist">
          {data.days.map((d) => (
            <button key={d.day} role="tab" aria-selected={d.day === activeDay} type="button" onClick={() => setActiveDay(d.day)} className={cn("shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition", d.day === activeDay ? "bg-navy text-white shadow-soft" : "bg-white text-navy/70 ring-1 ring-navy/10 hover:ring-navy/25")}>
              {t("itinerary.day", { n: d.day })}
              {d.date && <span className="ml-1.5 font-normal opacity-70">{d.date.slice(5)}</span>}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* Timeline (screen: active day; print: all days) */}
        <div className="space-y-8">
          {data.days.map((d) => (
            <section key={d.day} className={cn("print-break", d.day !== day.day && "hidden print:block")} aria-label={t("itinerary.day", { n: d.day })}>
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ocean-500">{t("itinerary.day", { n: d.day })}{d.date ? ` · ${d.date}` : ""}</p>
                  <h2 className="font-display text-2xl font-semibold">{d.title}</h2>
                </div>
                {!readOnly && (
                  <Button size="sm" variant="secondary" className="no-print" onClick={() => setAddFor(d.day)}><Plus /> {t("itinerary.addStop")}</Button>
                )}
              </div>
              {(["morning", "afternoon", "evening"] as const).map((period) => {
                const items = d.items.filter((i) => i.period === period);
                if (items.length === 0) return null;
                const PIcon = periodIcon[period];
                return (
                  <div key={period} className="mb-6">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy/70"><PIcon className="size-4 text-sun" /> {t(`itinerary.${period}`)}</h3>
                    <ol className="relative space-y-3 border-l-2 border-ocean-100 pl-6">
                      {items.map((item) => {
                        const TIcon = typeIcon[item.type];
                        return (
                          <li key={item.id} className="relative">
                            <span className={cn("absolute -left-[35px] top-3 grid size-6 place-items-center rounded-full ring-4 ring-sand-50", item.type === "travel" ? "bg-sand-300 text-navy" : item.type === "meal" ? "bg-coral text-white" : "bg-ocean-500 text-white")}>
                              <TIcon className="size-3" />
                            </span>
                            <div className={cn("group rounded-2xl p-4 ring-1", item.type === "travel" ? "bg-transparent ring-dashed ring-navy/10" : "bg-white shadow-soft ring-navy/5")}>
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="font-semibold">
                                    {item.destinationSlug ? <Link href={`/destinations/${item.destinationSlug}`} className="hover:text-ocean-600">{item.name}</Link> : item.name}
                                  </p>
                                  <div className="mt-1 flex flex-wrap gap-1.5">
                                    {item.type !== "travel" && (item.external ? <Badge variant="warning">{t("itinerary.external")}</Badge> : item.destinationSlug ? <Badge variant="teal">{t("itinerary.fromDatabase")}</Badge> : null)}
                                    {item.durationMinutes ? <Badge variant="sand"><Clock /> ~{item.durationMinutes} {t("common.minutes")}</Badge> : null}
                                    {item.travelMinutes ? <Badge variant="sand"><Car /> ~{item.travelMinutes} {t("common.minutes")}</Badge> : null}
                                  </div>
                                </div>
                                <div className="no-print flex shrink-0 items-center gap-1">
                                  {item.mapsUrl && (
                                    <a href={item.mapsUrl} target="_blank" rel="noopener noreferrer" className="rounded-full p-2 text-navy/50 hover:bg-ocean-50 hover:text-ocean-600" aria-label={t("common.openInMaps")} title={t("common.openInMaps")}>
                                      <MapPin className="size-4" />
                                    </a>
                                  )}
                                  {!readOnly && (
                                    <button type="button" onClick={() => removeItem(d.day, item.id)} className="rounded-full p-2 text-navy/40 hover:bg-red-50 hover:text-red-600" aria-label={t("itinerary.remove")} title={t("itinerary.remove")}>
                                      <Trash2 className="size-4" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              {item.description && <p className="mt-2 text-sm leading-relaxed text-navy/70">{item.description}</p>}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                );
              })}
              {d.items.length === 0 && <p className="rounded-2xl bg-white p-6 text-center text-sm text-navy/50">—</p>}
            </section>
          ))}
        </div>

        {/* Side panels */}
        <aside className="space-y-6">
          <div className="no-print">
            <h2 className="mb-3 text-lg font-semibold">{t("itinerary.route")} · {t("itinerary.day", { n: day.day })}</h2>
            {dayPoints.length > 0 ? (
              <DestinationMap points={dayPoints} showRoute height="h-80" allowLocate={false} />
            ) : (
              <p className="rounded-2xl bg-white p-5 text-sm text-navy/50 shadow-soft">—</p>
            )}
            {allPoints.length > 1 && (
              <a href={mapsRouteUrl(allPoints) ?? "#"} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-ocean-600 hover:underline">
                <ExternalLink className="size-4" /> {t("maps.showRoute")} · {t("common.all")}
              </a>
            )}
          </div>

          {data.route.length > 0 && (
            <section className="print-break rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
              <h2 className="font-semibold">{t("itinerary.route")}</h2>
              <p className="mt-2 text-sm text-navy/70">{data.route.join(" → ")}</p>
            </section>
          )}

          <section className="print-break rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
            <h2 className="flex items-center gap-2 font-semibold"><Wallet className="size-5 text-ocean-500" /> {t("itinerary.budget")}</h2>
            <dl className="mt-4 space-y-2 text-sm">
              {budgetRows.map((r) => (
                <div key={r.key} className="flex justify-between gap-4">
                  <dt className="text-navy/65">{t(`itinerary.${r.key}`)}</dt>
                  <dd className="font-medium tabular-nums">{formatLKR(r.value || 0)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t border-navy/10 pt-2 text-base">
                <dt className="font-semibold">{t("itinerary.total")}</dt>
                <dd className="font-semibold tabular-nums">{formatLKR(budgetTotal)}</dd>
              </div>
            </dl>
            {prefs && prefs.adults + prefs.children > 1 && <p className="mt-2 text-xs text-navy/50">{prefs.adults + prefs.children} travellers</p>}
            {data.budget.notes && <p className="mt-3 text-xs text-navy/60">{data.budget.notes}</p>}
            <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">{t("itinerary.budgetNote")}</p>
          </section>

          {data.accommodation.length > 0 && (
            <section className="print-break rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
              <h2 className="flex items-center gap-2 font-semibold"><BedDouble className="size-5 text-ocean-500" /> {t("itinerary.stay")}</h2>
              <ul className="mt-3 space-y-3 text-sm">
                {data.accommodation.map((a, i) => (
                  <li key={i}>
                    <p className="font-medium">{a.area} · <span className="text-navy/65">{a.type}</span></p>
                    {a.priceRange && <p className="text-xs text-navy/55">{a.priceRange} ({t("common.estimate")})</p>}
                    {a.note && <p className="text-navy/65">{a.note}</p>}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-navy/50">{t("itinerary.stayNote")}</p>
            </section>
          )}

          {data.tips.length > 0 && (
            <section className="print-break rounded-2xl bg-teal-50 p-5 ring-1 ring-teal-500/20">
              <h2 className="flex items-center gap-2 font-semibold text-teal-900"><Lightbulb className="size-5" /> {t("itinerary.tips")}</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-teal-950/80">
                {data.tips.map((tip, i) => <li key={i}>{tip}</li>)}
              </ul>
            </section>
          )}

          {data.alternatives.length > 0 && (
            <section className="print-break rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
              <h2 className="font-semibold">{t("itinerary.alternatives")}</h2>
              <ul className="mt-3 space-y-3 text-sm">
                {data.alternatives.map((a, i) => (
                  <li key={i}>
                    <p className="font-medium">
                      {a.destinationSlug ? <Link className="hover:text-ocean-600" href={`/destinations/${a.destinationSlug}`}>{a.name}</Link> : a.name}
                      {a.external && <Badge variant="warning" className="ml-2">{t("itinerary.external")}</Badge>}
                    </p>
                    <p className="text-navy/65">{a.reason}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="no-print rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
            <h2 className="flex items-center gap-2 font-semibold"><BookOpen className="size-5 text-ocean-500" /> {t("itinerary.story")}</h2>
            {story ? (
              <>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy/80">{story}</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={async () => { await navigator.clipboard.writeText(story); toast.success(t("common.copied")); }}><Copy /> {t("itinerary.storyCopy")}</Button>
              </>
            ) : (
              <Button size="sm" variant="secondary" className="mt-3" loading={storyBusy} onClick={makeStory}><BookOpen /> {t("itinerary.storyButton")}</Button>
            )}
          </section>
        </aside>
      </div>

      <AddStopDialog
        day={addFor}
        destinations={destinations}
        onClose={() => setAddFor(null)}
        onAdd={(slug, period) => addFor && addItem(addFor, slug, period)}
      />
    </div>
  );
}

function AddStopDialog({ day, destinations, onClose, onAdd }: { day: number | null; destinations: DestOption[]; onClose: () => void; onAdd: (slug: string, period: ItineraryItem["period"]) => void }) {
  const { t } = useI18n();
  const [slug, setSlug] = useState("");
  const [period, setPeriod] = useState<ItineraryItem["period"]>("afternoon");
  return (
    <Dialog open={day !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={t("itinerary.addStopTitle", { n: day ?? 1 })}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (slug) onAdd(slug, period);
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="add-dest">{t("plan.destination")}</Label>
            <Select id="add-dest" value={slug} onChange={(e) => setSlug(e.target.value)} required>
              <option value="">—</option>
              {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name} · {d.region}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="add-period">{t("plan.timeOfDay")}</Label>
            <Select id="add-period" value={period} onChange={(e) => setPeriod(e.target.value as ItineraryItem["period"])}>
              <option value="morning">{t("itinerary.morning")}</option>
              <option value="afternoon">{t("itinerary.afternoon")}</option>
              <option value="evening">{t("itinerary.evening")}</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}><X /> {t("common.cancel")}</Button>
            <Button type="submit" disabled={!slug}><Plus /> {t("itinerary.addStop")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
