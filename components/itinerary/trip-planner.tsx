"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, Baby, Loader2, MapPin, Minus, Plus, Sparkles, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import { api, ClientApiError } from "@/lib/fetcher";
import { clearPendingStops, getPendingStops, loadDraft, saveDraft } from "@/lib/itinerary-draft";
import { SAMPLE_TRIPS } from "@/lib/samples";
import { tripPreferencesSchema, type ItineraryData, type TripPreferences } from "@/types/itinerary";
import { ItineraryView, type DestOption } from "./itinerary-view";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { localeNames, locales, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const DESTS = ["Trincomalee", "Nilaveli", "Uppuveli", "Kanniya"] as const;
const DURATIONS = ["half", "1", "2", "3", "5", "7", "custom"] as const;
const GROUPS = ["solo", "couple", "family", "friends", "group"] as const;
const BUDGETS = ["budget", "moderate", "premium", "luxury", "custom"] as const;
const INTERESTS = ["beaches", "history", "culture", "temples", "wildlife", "adventure", "food", "photography", "relaxation", "family", "nature"] as const;
const STYLES = ["relaxed", "balanced", "adventure", "max"] as const;
const TRANSPORTS = ["car", "tuktuk", "motorbike", "public", "walking", "rental"] as const;
const EXTRAS = ["vegetarian", "familyFriendly", "accessibility", "shortDistances", "avoidCrowds"] as const;

function defaults(locale: Locale): TripPreferences {
  return {
    destination: "Trincomalee",
    durationKey: "2",
    customDays: 4,
    startDate: "",
    endDate: "",
    group: "family",
    adults: 2,
    children: 0,
    budgetLevel: "moderate",
    customBudgetLKR: undefined,
    interests: ["beaches", "culture"],
    style: "balanced",
    transport: "tuktuk",
    extras: [],
    notes: "",
    mustInclude: [],
    language: locale,
  };
}

export function TripPlanner({ destinations, signedIn, aiConfigured }: { destinations: DestOption[]; signedIn: boolean; aiConfigured: boolean }) {
  const { t, locale } = useI18n();
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<TripPreferences>(() => defaults(locale));
  const [other, setOther] = useState("");
  const [mustInclude, setMustInclude] = useState<{ slug: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ data: ItineraryData; prefs: TripPreferences; title: string; savedId: string | null; key: number } | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const init = useRef(false);

  useEffect(() => {
    if (init.current) return;
    init.current = true;
    const preset = SAMPLE_TRIPS.find((s) => s.id === params.get("preset"));
    const pending = getPendingStops();
    const draft = loadDraft();
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from URL / browser storage */
    if (preset) {
      setPrefs((p) => ({ ...p, ...preset.prefs, language: locale }));
      setMustInclude(preset.stops.map((s) => ({ slug: s, name: destinations.find((d) => d.slug === s)?.name ?? s })));
    } else if (draft && !pending.length) {
      setPrefs({ ...defaults(locale), ...draft.prefs });
      setResult({ data: draft.data, prefs: draft.prefs, title: draft.title, savedId: draft.savedId ?? null, key: Date.now() });
    }
    if (pending.length) setMustInclude((m) => [...m, ...pending.filter((p) => !m.some((x) => x.slug === p.slug))]);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [params, locale, destinations]);

  const set = <K extends keyof TripPreferences>(k: K, v: TripPreferences[K]) => setPrefs((p) => ({ ...p, [k]: v }));
  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function stepValid(s: number): string | null {
    if (s === 0) {
      if (prefs.destination === "__other" && other.trim().length < 2) return t("common.required");
      if (prefs.startDate && prefs.endDate && prefs.endDate < prefs.startDate) return t("plan.invalidDates");
    }
    if (s === 2 && prefs.interests.length === 0) return t("plan.selectInterest");
    return null;
  }

  function next() {
    const err = stepValid(step);
    setError(err);
    if (!err) setStep((s) => Math.min(s + 1, 3));
  }

  async function generate(fromPrefs?: TripPreferences) {
    for (let s = 0; s < 3; s++) {
      const err = stepValid(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }
    const payload: TripPreferences = {
      ...(fromPrefs ?? prefs),
      destination: (fromPrefs ?? prefs).destination === "__other" ? other.trim() : (fromPrefs ?? prefs).destination,
      mustInclude: mustInclude.map((m) => m.slug),
      customDays: prefs.durationKey === "custom" ? prefs.customDays : undefined,
      customBudgetLKR: prefs.budgetLevel === "custom" ? prefs.customBudgetLKR : undefined,
    };
    const parsed = tripPreferencesSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t("common.error"));
      return;
    }
    if (!aiConfigured) {
      toast.error(t("assistant.notConfigured"));
      return;
    }
    setBusy(true);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await api<{ itinerary: ItineraryData; preferences: TripPreferences; quota: { remaining: number } }>("/api/ai/generate-itinerary", { method: "POST", json: parsed.data });
      const r = { data: res.itinerary, prefs: res.preferences, title: res.itinerary.title, savedId: null, key: Date.now() };
      setResult(r);
      setRemaining(res.quota.remaining);
      saveDraft({ prefs: r.prefs, data: r.data, title: r.title, savedId: null });
      clearPendingStops();
    } catch (err) {
      const msg = err instanceof ClientApiError ? (err.status === 429 ? `${t("common.rateLimited")} ${err.message}` : err.status === 0 ? t("common.networkError") : err.message) : t("common.error");
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  if (busy) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-lift ring-1 ring-navy/5" role="status" aria-live="polite">
        <div className="flex items-center gap-3">
          <Loader2 className="size-6 animate-spin text-ocean-500" />
          <div>
            <p className="font-semibold">{t("plan.generating")}</p>
            <p className="text-sm text-navy/55">{t("plan.generatingHint")}</p>
          </div>
        </div>
        <div className="mt-8 space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-24" />
          <div className="grid gap-4 md:grid-cols-3"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div>
        {remaining !== null && <p className="no-print mb-3 text-right text-xs text-white/80">{t("plan.remaining", { count: Math.max(remaining, 0) })}</p>}
        <ItineraryView
          key={result.key}
          initialData={result.data}
          prefs={result.prefs}
          initialTitle={result.title}
          savedId={result.savedId}
          signedIn={signedIn}
          destinations={destinations}
          onRegenerate={() => generate(result.prefs)}
          onEditPreferences={() => { setResult(null); setStep(0); }}
          regenerating={busy}
        />
      </div>
    );
  }

  const steps = [t("plan.steps.0"), t("plan.steps.1"), t("plan.steps.2"), t("plan.steps.3")];
  return (
    <div className="mx-auto max-w-3xl rounded-3xl bg-white p-6 shadow-lift ring-1 ring-navy/5 sm:p-10">
      {/* Progress */}
      <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Progress">
        {steps.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => i < step && setStep(i)} className="w-full text-left" aria-current={i === step ? "step" : undefined}>
              <span className={cn("block h-1.5 rounded-full transition", i <= step ? "bg-ocean-500" : "bg-navy/10")} />
              <span className={cn("mt-2 hidden text-xs font-medium sm:block", i === step ? "text-navy" : "text-navy/45")}>{i + 1}. {s}</span>
            </button>
          </li>
        ))}
      </ol>

      {!aiConfigured && (
        <p className="mb-6 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-500/20"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {t("assistant.notConfigured")}</p>
      )}

      {mustInclude.length > 0 && (
        <div className="mb-6 rounded-2xl bg-ocean-50 p-4 ring-1 ring-ocean-500/15">
          <p className="text-xs font-semibold uppercase tracking-wider text-ocean-700">{t("plan.mustInclude")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {mustInclude.map((m) => (
              <span key={m.slug} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-sm ring-1 ring-ocean-500/20">
                <MapPin className="size-3.5 text-ocean-500" /> {m.name}
                <button type="button" aria-label={t("common.delete")} onClick={() => { const nextList = mustInclude.filter((x) => x.slug !== m.slug); setMustInclude(nextList); if (!nextList.length) clearPendingStops(); }} className="rounded-full p-0.5 hover:bg-navy/5"><X className="size-3.5" /></button>
              </span>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); if (step < 3) next(); else generate(); }} className="space-y-8">
        {step === 0 && (
          <>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.destination")}</legend>
              <div className="flex flex-wrap gap-2">
                {DESTS.map((d) => <Chip key={d} selected={prefs.destination === d} onClick={() => set("destination", d)}>{d}</Chip>)}
                <Chip selected={prefs.destination === "__other"} onClick={() => set("destination", "__other")}>{t("plan.otherDestination")}</Chip>
              </div>
              {prefs.destination === "__other" && (
                <Input className="mt-3" value={other} onChange={(e) => setOther(e.target.value)} placeholder={t("plan.otherPlaceholder")} maxLength={80} aria-label={t("plan.otherDestination")} />
              )}
            </fieldset>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.duration")}</legend>
              <div className="flex flex-wrap gap-2">
                {DURATIONS.map((d) => <Chip key={d} selected={prefs.durationKey === d} onClick={() => set("durationKey", d)}>{t(`plan.durations.${d}`)}</Chip>)}
              </div>
              {prefs.durationKey === "custom" && (
                <div className="mt-3 max-w-40">
                  <Label htmlFor="days">{t("plan.customDays")}</Label>
                  <Input id="days" type="number" min={1} max={14} value={prefs.customDays ?? 4} onChange={(e) => set("customDays", Math.min(14, Math.max(1, Number(e.target.value) || 1)))} />
                </div>
              )}
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="start">{t("plan.startDate")}</Label>
                <Input id="start" type="date" value={prefs.startDate ?? ""} min={new Date().toISOString().slice(0, 10)} onChange={(e) => set("startDate", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="end">{t("plan.endDate")}</Label>
                <Input id="end" type="date" value={prefs.endDate ?? ""} min={prefs.startDate || undefined} onChange={(e) => set("endDate", e.target.value)} />
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.group")}</legend>
              <div className="flex flex-wrap gap-2">
                {GROUPS.map((g) => <Chip key={g} selected={prefs.group === g} onClick={() => set("group", g)}>{t(`plan.groups.${g}`)}</Chip>)}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Counter icon={Users} label={t("plan.adults")} value={prefs.adults} min={1} max={50} onChange={(v) => set("adults", v)} />
              <Counter icon={Baby} label={t("plan.children")} value={prefs.children} min={0} max={30} onChange={(v) => set("children", v)} />
            </div>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.budget")}</legend>
              <div className="flex flex-wrap gap-2">
                {BUDGETS.map((b) => <Chip key={b} selected={prefs.budgetLevel === b} onClick={() => set("budgetLevel", b)}>{t(`plan.budgets.${b}`)}</Chip>)}
              </div>
              {prefs.budgetLevel === "custom" && (
                <div className="mt-3 max-w-60">
                  <Label htmlFor="lkr">{t("plan.customBudget")}</Label>
                  <Input id="lkr" type="number" min={1000} step={1000} value={prefs.customBudgetLKR ?? ""} onChange={(e) => set("customBudgetLKR", e.target.value ? Math.round(Number(e.target.value)) : undefined)} />
                </div>
              )}
            </fieldset>
          </>
        )}

        {step === 2 && (
          <>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.interests")}</legend>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((i) => <Chip key={i} selected={prefs.interests.includes(i)} onClick={() => set("interests", toggle(prefs.interests, i))}>{t(`plan.interestOptions.${i}`)}</Chip>)}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.style")}</legend>
              <div className="flex flex-wrap gap-2">
                {STYLES.map((s) => <Chip key={s} selected={prefs.style === s} onClick={() => set("style", s)}>{t(`plan.styles.${s}`)}</Chip>)}
              </div>
            </fieldset>
          </>
        )}

        {step === 3 && (
          <>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.transport")}</legend>
              <div className="flex flex-wrap gap-2">
                {TRANSPORTS.map((tr) => <Chip key={tr} selected={prefs.transport === tr} onClick={() => set("transport", tr)}>{t(`plan.transports.${tr}`)}</Chip>)}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("plan.extras")}</legend>
              <div className="flex flex-wrap gap-2">
                {EXTRAS.map((x) => <Chip key={x} selected={prefs.extras.includes(x)} onClick={() => set("extras", toggle(prefs.extras, x))}>{t(`plan.extraOptions.${x}`)}</Chip>)}
              </div>
            </fieldset>
            <div>
              <Label htmlFor="notes">{t("plan.notes")}</Label>
              <Textarea id="notes" value={prefs.notes} maxLength={500} onChange={(e) => set("notes", e.target.value)} placeholder={t("plan.notesPlaceholder")} />
            </div>
            <div className="max-w-60">
              <Label htmlFor="lang">{t("plan.language")}</Label>
              <Select id="lang" value={prefs.language} onChange={(e) => set("language", e.target.value as Locale)}>
                {locales.map((l) => <option key={l} value={l}>{localeNames[l].native}</option>)}
              </Select>
            </div>
          </>
        )}

        <FieldError>{error}</FieldError>

        <div className="flex items-center justify-between border-t border-navy/5 pt-6">
          <Button variant="ghost" onClick={() => { setError(null); setStep((s) => Math.max(0, s - 1)); }} disabled={step === 0}><ArrowLeft /> {t("common.back")}</Button>
          {step < 3 ? (
            <Button type="submit">{t("common.next")} <ArrowRight /></Button>
          ) : (
            <Button type="submit" variant="teal" size="lg"><Sparkles /> {t("plan.generate")}</Button>
          )}
        </div>
      </form>
    </div>
  );
}

function Counter({ icon: Icon, label, value, min, max, onChange }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-sand-50 p-4 ring-1 ring-navy/5">
      <span className="flex items-center gap-2 font-medium"><Icon className="size-5 text-ocean-500" /> {label}</span>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`- ${label}`} className="grid size-9 place-items-center rounded-full bg-white ring-1 ring-navy/10 disabled:opacity-40"><Minus className="size-4" /></button>
        <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`+ ${label}`} className="grid size-9 place-items-center rounded-full bg-white ring-1 ring-navy/10 disabled:opacity-40"><Plus className="size-4" /></button>
      </div>
    </div>
  );
}
