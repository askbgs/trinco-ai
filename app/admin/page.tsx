import Link from "next/link";
import { Activity, Bot, Heart, MapPin, MessageCircle, Route, ShieldAlert, Star, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/auth/guards";
import { getAdminStats } from "@/lib/admin-stats";
import { getAiConfig, isConfigUsable } from "@/lib/ai/settings";
import { PROVIDER_META } from "@/lib/ai/providers";
import { StatCard } from "@/components/admin/stat-card";
import { Badge } from "@/components/ui/badge";

export default async function AdminOverview() {
  await requireAdminPage();
  const s = await getAdminStats();
  const ai = await getAiConfig();
  const aiOk = isConfigUsable(ai);
  const maxReq = Math.max(1, ...s.topItineraryRequests.map((r) => r.count));
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-navy/60">Content, AI usage and engagement at a glance.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/ai-settings"><Badge variant={aiOk ? "success" : "warning"}><Bot /> {PROVIDER_META[ai.provider].label}: {aiOk ? ai.model : "not configured"}</Badge></Link>
          <Badge variant={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? "success" : "warning"}><MapPin /> Maps: {process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? "on" : "links only"}</Badge>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={MapPin} label="Total destinations" value={s.totalDestinations} hint={`${s.pendingDestinations} pending verification`} />
        <StatCard icon={Star} label="Featured destinations" value={s.featuredDestinations} tone="sun" />
        <StatCard icon={Route} label="Itinerary generations" value={s.itineraryGenerations} hint={`${s.savedItineraries} saved`} tone="teal" />
        <StatCard icon={MessageCircle} label="AI assistant requests" value={s.chatRequests} />
        <StatCard icon={Users} label="Total users" value={s.totalUsers} tone="teal" />
        <StatCard icon={Heart} label="Feedback" value={s.feedback.count} hint={s.feedback.averageRating ? `Avg ${s.feedback.averageRating.toFixed(1)} / 5` : "No ratings yet"} tone="coral" />
        <StatCard icon={Activity} label="AI requests (30 days)" value={s.ai30d.requests} hint={`${s.ai30d.failures} failed · ${s.ai30d.avgLatencyMs} ms avg`} />
        <StatCard icon={Bot} label="Tokens (30 days)" value={(s.ai30d.inputTokens + s.ai30d.outputTokens).toLocaleString()} hint={`${s.ai30d.inputTokens.toLocaleString()} in · ${s.ai30d.outputTokens.toLocaleString()} out`} tone="sun" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
          <h2 className="font-semibold">Popular destinations (by favorites)</h2>
          {s.popularDestinations.length === 0 ? (
            <p className="mt-4 text-sm text-navy/50">No favorites yet.</p>
          ) : (
            <ol className="mt-4 space-y-2">
              {s.popularDestinations.map((d, i) => (
                <li key={d.id ?? i} className="flex items-center justify-between rounded-xl bg-sand-50 px-3 py-2 text-sm">
                  <Link href={`/destinations/${d.slug}`} className="font-medium hover:text-ocean-600">{i + 1}. {d.name}</Link>
                  <span className="inline-flex items-center gap-1 text-navy/60"><Heart className="size-3.5 text-coral" /> {d.favorites}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
          <h2 className="font-semibold">Most requested itineraries</h2>
          {s.topItineraryRequests.length === 0 ? (
            <p className="mt-4 text-sm text-navy/50">No itineraries generated yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {s.topItineraryRequests.map((r) => (
                <li key={r.label} className="text-sm">
                  <div className="flex justify-between"><span>{r.label}</span><span className="tabular-nums text-navy/60">{r.count}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-navy/5"><div className="h-full rounded-full bg-ocean-500" style={{ width: `${(r.count / maxReq) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {s.pendingDestinations > 0 && (
        <Link href="/admin/destinations?status=PENDING_VERIFICATION" className="flex items-center gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-500/20 hover:bg-amber-100">
          <ShieldAlert className="size-5" /> {s.pendingDestinations} destinations are pending verification. Review the content and mark them as verified.
        </Link>
      )}
      <p className="text-xs text-navy/45">AI Horizon event page views: {s.eventViews}</p>
    </div>
  );
}
