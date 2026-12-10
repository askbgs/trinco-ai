"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bot, CheckCircle2, KeyRound, Loader2, RefreshCw, Save, Search, Sparkles, XCircle, Zap } from "lucide-react";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/fetcher";
import type { AiProviderId, ModelOption } from "@/lib/ai/providers";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type ProviderInfo = {
  id: AiProviderId;
  label: string;
  help: string;
  envKey: string;
  keySource: "saved" | "env" | "none";
  keyLast4: string | null;
  baseUrl: string | null;
  keyRequiredForModels: boolean;
};
type TestResult = { ok: boolean; reply: string; chatMs: number; chatError: string | null; jsonOk: boolean; jsonError: string | null };

const PROVIDER_ICON: Record<AiProviderId, string> = { GEMINI: "✦", OPENAI: "◎", OPENROUTER: "⇄", OPENAI_COMPATIBLE: "⚙" };

function fmtCtx(n?: number | null) {
  if (!n) return null;
  return n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0)}M ctx` : `${Math.round(n / 1000)}K ctx`;
}
function fmtPrice(p?: ModelOption["pricing"]) {
  if (!p || (p.input == null && p.output == null)) return null;
  if (p.input === 0 && p.output === 0) return "Free";
  return `$${p.input ?? "?"} / $${p.output ?? "?"} per 1M`;
}

type Active = { provider: AiProviderId; model: string; usable: boolean; configSource: "admin" | "env" };

export function AiSettingsForm({ active: initialActive, providers: initialProviders }: { active: Active; providers: ProviderInfo[] }) {
  const router = useRouter();
  const [active, setActive] = useState<Active>(initialActive);
  const [providers, setProviders] = useState<ProviderInfo[]>(initialProviders);
  const [provider, setProvider] = useState<AiProviderId>(active.provider);
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [models, setModels] = useState<ModelOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [jsonOnly, setJsonOnly] = useState(false);
  const [model, setModel] = useState(active.model);
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<TestResult | null>(null);
  const [saving, setSaving] = useState(false);
  const reqId = useRef(0);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const info = providers.find((p) => p.id === provider)!;
  const hasKey = Boolean(apiKey) || (info.keySource !== "none" && !clearKey);

  const load = useCallback(
    async (p: AiProviderId, key: string, url: string) => {
      const id = ++reqId.current;
      setLoading(true);
      setLoadError(null);
      setModels([]);
      try {
        const res = await api<{ models: ModelOption[] }>("/api/admin/ai/models", { method: "POST", json: { provider: p, apiKey: key || undefined, baseUrl: url || undefined } });
        if (id === reqId.current) setModels(res.models);
      } catch (err) {
        if (id === reqId.current) setLoadError(err instanceof ClientApiError ? err.message : "Could not load models");
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [],
  );

  // Auto-load the catalogue whenever the provider changes (if we have what we need).
  useEffect(() => {
    const p = providers.find((x) => x.id === provider)!;
    /* eslint-disable react-hooks/set-state-in-effect -- reset per-provider form state, then fetch */
    setBaseUrl(p.id === "OPENAI_COMPATIBLE" ? p.baseUrl ?? "" : "");
    setApiKey("");
    setClearKey(false);
    setTest(null);
    setQuery("");
    setModel(provider === activeRef.current.provider ? activeRef.current.model : "");
    if ((p.keySource !== "none" || !p.keyRequiredForModels) && (p.id !== "OPENAI_COMPATIBLE" || p.baseUrl)) {
      load(p.id, "", p.baseUrl ?? "");
    } else {
      setModels([]);
      setLoadError(null);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the selected provider changes
  }, [provider, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => (!jsonOnly || m.jsonSupport !== false) && (!q || `${m.id} ${m.name}`.toLowerCase().includes(q))).slice(0, 300);
  }, [models, query, jsonOnly]);
  const selected = models.find((m) => m.id === model);

  async function runTest() {
    if (!model) return toast.error("Choose a model first");
    setTesting(true);
    setTest(null);
    try {
      setTest(await api<TestResult>("/api/admin/ai/test", { method: "POST", json: { provider, model, apiKey: apiKey || undefined, baseUrl: baseUrl || undefined } }));
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Test failed");
    } finally {
      setTesting(false);
    }
  }

  async function save() {
    if (!model) return toast.error("Choose a model first");
    if (!hasKey && provider !== "OPENAI_COMPATIBLE") return toast.error("An API key is required for this provider");
    setSaving(true);
    try {
      await api("/api/admin/ai/settings", { method: "PUT", json: { provider, model, apiKey: apiKey || undefined, clearApiKey: clearKey, baseUrl: provider === "OPENAI_COMPATIBLE" ? baseUrl : undefined } });
      const fresh = await api<{ active: Active; providers: ProviderInfo[] }>("/api/admin/ai/settings");
      setApiKey("");
      setClearKey(false);
      setActive(fresh.active);
      setProviders(fresh.providers);
      toast.success(`AI switched to ${info.label} · ${model}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const keyBadge = (p: ProviderInfo) =>
    p.keySource === "saved" ? <Badge variant="success"><KeyRound /> Saved ••{p.keyLast4}</Badge>
    : p.keySource === "env" ? <Badge variant="default"><KeyRound /> {p.envKey} ••{p.keyLast4}</Badge>
    : <Badge variant="warning"><KeyRound /> No key</Badge>;

  return (
    <div className="space-y-6">
      {/* Active */}
      <div className={cn("flex flex-wrap items-center gap-3 rounded-2xl p-4 ring-1", active.usable ? "bg-emerald-50 ring-emerald-500/20" : "bg-amber-50 ring-amber-500/25")}>
        {active.usable ? <CheckCircle2 className="size-5 text-emerald-600" /> : <AlertTriangle className="size-5 text-amber-600" />}
        <p className="text-sm">
          <span className="font-semibold">Currently active:</span> {providers.find((p) => p.id === active.provider)?.label} · <code className="rounded bg-white/70 px-1.5 py-0.5">{active.model || "no model"}</code>
          {active.configSource === "env" && <span className="text-navy/60"> (from environment defaults — not yet saved here)</span>}
          {!active.usable && <span className="text-amber-800"> — not usable: missing key or model</span>}
        </p>
      </div>

      {/* 1. Provider */}
      <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <h2 className="font-semibold">1. Choose AI provider</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="radiogroup" aria-label="AI provider">
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={provider === p.id}
              onClick={() => setProvider(p.id)}
              className={cn("flex flex-col items-start gap-2 rounded-2xl p-4 text-left ring-1 transition", provider === p.id ? "bg-ocean-50 ring-2 ring-ocean-500" : "ring-navy/10 hover:ring-navy/25")}
            >
              <span className="flex w-full items-center justify-between">
                <span className="flex items-center gap-2 font-semibold"><span className="grid size-8 place-items-center rounded-lg bg-navy text-sm text-white">{PROVIDER_ICON[p.id]}</span>{p.label}</span>
                {active.provider === p.id && <Badge variant="teal">Active</Badge>}
              </span>
              <span className="text-xs text-navy/60">{p.help}</span>
              {keyBadge(p)}
            </button>
          ))}
        </div>
      </section>

      {/* 2. Credentials */}
      <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <h2 className="font-semibold">2. Connection</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="ai-key">API key {info.keySource !== "none" && <span className="font-normal text-navy/50">(leave blank to keep the current key)</span>}</Label>
            <Input id="ai-key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={info.keySource !== "none" ? `•••• ${info.keyLast4 ?? ""}` : provider === "OPENAI_COMPATIBLE" ? "Optional for local servers" : "Paste API key"} />
            <p className="mt-1 text-xs text-navy/50">Stored encrypted (AES-256-GCM) and never sent back to the browser. Env var: <code>{info.envKey}</code></p>
            {info.keySource === "saved" && (
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-navy/70"><input type="checkbox" checked={clearKey} onChange={(e) => setClearKey(e.target.checked)} /> Remove the saved key (fall back to the environment variable)</label>
            )}
          </div>
          {provider === "OPENAI_COMPATIBLE" ? (
            <div>
              <Label htmlFor="ai-base">Base URL</Label>
              <Input id="ai-base" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://api.groq.com/openai/v1" />
              <p className="mt-1 text-xs text-navy/50">Examples: https://api.groq.com/openai/v1 · https://api.deepseek.com/v1 · http://localhost:11434/v1 (Ollama)</p>
            </div>
          ) : (
            <div>
              <Label>Endpoint</Label>
              <p className="flex h-11 items-center rounded-xl bg-sand-50 px-3.5 text-sm text-navy/60 ring-1 ring-navy/10">{info.baseUrl ?? "Google Gemini API"}</p>
            </div>
          )}
        </div>
        <Button variant="secondary" className="mt-4" onClick={() => load(provider, apiKey, baseUrl)} loading={loading} disabled={(provider === "OPENAI_COMPATIBLE" && !baseUrl) || (info.keyRequiredForModels && !hasKey)}>
          <RefreshCw /> Load models
        </Button>
      </section>

      {/* 3. Model */}
      <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">3. Choose model {models.length > 0 && <span className="font-normal text-navy/50">({models.length} available)</span>}</h2>
          {models.some((m) => m.jsonSupport != null) && (
            <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={jsonOnly} onChange={(e) => setJsonOnly(e.target.checked)} /> Only models with structured JSON output</label>
          )}
        </div>

        {loading ? (
          <div className="mt-4 space-y-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : loadError ? (
          <p className="mt-4 flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-500/20"><XCircle className="mt-0.5 size-4 shrink-0" /> {loadError}</p>
        ) : models.length === 0 ? (
          <p className="mt-4 rounded-xl bg-sand-50 p-4 text-sm text-navy/60">
            {info.keyRequiredForModels && !hasKey ? "Enter an API key above, then click “Load models”." : provider === "OPENAI_COMPATIBLE" && !baseUrl ? "Enter the base URL above, then click “Load models”." : "No models loaded yet."} You can also type a model ID below.
          </p>
        ) : (
          <>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-navy/40" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search models, e.g. flash, gpt, claude, llama…" className="pl-10" aria-label="Search models" />
            </div>
            <ul className="mt-3 max-h-[420px] divide-y divide-navy/5 overflow-y-auto rounded-xl ring-1 ring-navy/10" role="listbox" aria-label="Models">
              {filtered.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={model === m.id}
                    onClick={() => { setModel(m.id); setTest(null); }}
                    className={cn("flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-sand-50", model === m.id && "bg-ocean-50")}
                  >
                    <span className={cn("mt-1 size-4 shrink-0 rounded-full ring-2", model === m.id ? "bg-ocean-500 ring-ocean-500" : "ring-navy/20")} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{m.name}</span>
                      <span className="block truncate text-xs text-navy/50">{m.id}</span>
                    </span>
                    <span className="flex shrink-0 flex-wrap justify-end gap-1">
                      {fmtCtx(m.contextLength) && <Badge variant="sand">{fmtCtx(m.contextLength)}</Badge>}
                      {fmtPrice(m.pricing) && <Badge variant="sand">{fmtPrice(m.pricing)}</Badge>}
                      {m.jsonSupport === true && <Badge variant="teal">JSON</Badge>}
                    </span>
                  </button>
                </li>
              ))}
              {filtered.length === 0 && <li className="p-4 text-sm text-navy/50">No models match.</li>}
            </ul>
          </>
        )}

        <div className="mt-4 max-w-xl">
          <Label htmlFor="ai-model">Selected model ID</Label>
          <Input id="ai-model" value={model} onChange={(e) => { setModel(e.target.value.trim()); setTest(null); }} placeholder="e.g. gemini-3.8-flash · gpt-… · anthropic/claude-…" />
          {selected?.description && <p className="mt-1 line-clamp-2 text-xs text-navy/55">{selected.description}</p>}
          {selected?.jsonSupport === false && <p className="mt-1 text-xs text-amber-700">This model does not advertise structured output — the trip planner will fall back to prompt-only JSON, which can be less reliable.</p>}
        </div>
      </section>

      {/* 4. Test & save */}
      <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <h2 className="font-semibold">4. Test and save</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={runTest} loading={testing} disabled={!model}><Zap /> Test connection</Button>
          <Button onClick={save} loading={saving} disabled={!model}><Save /> Save &amp; activate</Button>
        </div>
        {testing && <p className="mt-4 flex items-center gap-2 text-sm text-navy/60"><Loader2 className="size-4 animate-spin" /> Sending a test chat and a JSON request…</p>}
        {test && (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className={cn("rounded-xl p-4 text-sm ring-1", test.ok ? "bg-emerald-50 ring-emerald-500/20" : "bg-red-50 ring-red-500/20")}>
              <p className="flex items-center gap-2 font-semibold">{test.ok ? <CheckCircle2 className="size-4 text-emerald-600" /> : <XCircle className="size-4 text-red-600" />} Chat {test.ok ? `· ${test.chatMs} ms` : "failed"}</p>
              <p className="mt-2 flex gap-2 text-navy/75"><Bot className="mt-0.5 size-4 shrink-0" /> {test.ok ? test.reply : test.chatError}</p>
            </div>
            <div className={cn("rounded-xl p-4 text-sm ring-1", test.jsonOk ? "bg-emerald-50 ring-emerald-500/20" : "bg-amber-50 ring-amber-500/25")}>
              <p className="flex items-center gap-2 font-semibold">{test.jsonOk ? <CheckCircle2 className="size-4 text-emerald-600" /> : <AlertTriangle className="size-4 text-amber-600" />} Structured JSON (trip planner)</p>
              <p className="mt-2 text-navy/75">{test.jsonOk ? "Works — itineraries and recommendations will be generated reliably." : test.jsonError ?? "Skipped because chat failed."}</p>
            </div>
          </div>
        )}
        <p className="mt-4 flex items-start gap-2 text-xs text-navy/50"><Sparkles className="mt-0.5 size-3.5 shrink-0" /> Rate limits, guest quotas and usage logging stay the same whichever provider you choose. Costs are billed by the provider.</p>
      </section>
    </div>
  );
}
