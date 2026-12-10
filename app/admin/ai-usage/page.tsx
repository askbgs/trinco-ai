import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth/guards";
import { limits } from "@/lib/ai/rate-limit";
import { getAiConfig } from "@/lib/ai/settings";
import { PROVIDER_META } from "@/lib/ai/providers";
import { Badge } from "@/components/ui/badge";

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000);
}

export default async function AdminAiUsage() {
  await requireAdminPage();
  const since7 = daysAgo(7);
  const ai = await getAiConfig();
  const [byFeature, recent, events, daily] = await Promise.all([
    db.aiUsageLog.groupBy({ by: ["feature", "success"], _count: { _all: true }, _sum: { inputTokens: true, outputTokens: true }, _avg: { latencyMs: true } }),
    db.aiUsageLog.findMany({ orderBy: { createdAt: "desc" }, take: 50, select: { id: true, feature: true, model: true, success: true, errorCode: true, inputTokens: true, outputTokens: true, latencyMs: true, createdAt: true, clientKey: true } }),
    db.analyticsEvent.groupBy({ by: ["type"], _count: { _all: true }, orderBy: { _count: { type: "desc" } } }),
    db.$queryRaw<{ day: Date; count: bigint }[]>`SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS count FROM "AiUsageLog" WHERE "createdAt" >= ${since7} GROUP BY 1 ORDER BY 1`,
  ]);
  const features = ["CHAT", "ITINERARY", "RECOMMENDATIONS", "TRIP_STORY"] as const;
  const maxDay = Math.max(1, ...daily.map((d) => Number(d.count)));
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">AI usage & analytics</h1>
        <p className="mt-1 text-sm text-navy/60">Active: {PROVIDER_META[ai.provider].label} · <code className="rounded bg-navy/5 px-1">{ai.model || "—"}</code> · limits: {limits.perMinute()}/min burst, {limits.guestDaily()}/day guests, {limits.userDaily()}/day users.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {features.map((f) => {
          const ok = byFeature.find((b) => b.feature === f && b.success);
          const fail = byFeature.find((b) => b.feature === f && !b.success);
          return (
            <div key={f} className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/50">{f.replace("_", " ")}</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{(ok?._count._all ?? 0) + (fail?._count._all ?? 0)}</p>
              <p className="text-xs text-navy/55">{fail?._count._all ?? 0} failed · {Math.round(ok?._avg.latencyMs ?? 0)} ms avg</p>
              <p className="text-xs text-navy/55">{((ok?._sum.inputTokens ?? 0) + (ok?._sum.outputTokens ?? 0)).toLocaleString()} tokens</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <h2 className="font-semibold">AI requests · last 7 days</h2>
        {daily.length === 0 ? <p className="mt-4 text-sm text-navy/50">No requests yet.</p> : (
          <div className="mt-6 flex h-40 items-end gap-3">
            {daily.map((d) => (
              <div key={String(d.day)} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs tabular-nums text-navy/60">{Number(d.count)}</span>
                <div className="w-full rounded-t-lg bg-ocean-500" style={{ height: `${(Number(d.count) / maxDay) * 100}%`, minHeight: 4 }} />
                <span className="text-[11px] text-navy/50">{new Date(d.day).toISOString().slice(5, 10)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-white shadow-soft ring-1 ring-navy/5">
        <h2 className="p-6 pb-3 font-semibold">Recent AI requests</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sand-50 text-left text-xs uppercase tracking-wider text-navy/50">
              <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Feature</th><th className="px-4 py-3">Client</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Tokens in/out</th><th className="px-4 py-3 text-right">Latency</th></tr>
            </thead>
            <tbody className="divide-y divide-navy/5">
              {recent.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 text-navy/60">{r.createdAt.toISOString().slice(0, 19).replace("T", " ")}</td>
                  <td className="px-4 py-2.5">{r.feature}</td>
                  <td className="px-4 py-2.5 text-xs text-navy/50">{r.clientKey.startsWith("user:") ? "user" : "guest"}</td>
                  <td className="px-4 py-2.5">{r.success ? <Badge variant="success">ok</Badge> : <Badge variant="danger">{r.errorCode ?? "error"}</Badge>}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.inputTokens} / {r.outputTokens}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.latencyMs} ms</td>
                </tr>
              ))}
              {recent.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-navy/50">No AI requests yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-soft ring-1 ring-navy/5">
        <h2 className="font-semibold">Anonymous usage events</h2>
        <p className="mt-1 text-xs text-navy/50">No IPs, user agents or user IDs are stored. Visitors with Do-Not-Track / GPC are not counted.</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          {events.map((e) => <li key={e.type} className="flex justify-between rounded-xl bg-sand-50 px-3 py-2 text-sm"><span>{e.type}</span><span className="tabular-nums text-navy/60">{e._count._all}</span></li>)}
          {events.length === 0 && <li className="text-sm text-navy/50">No events yet.</li>}
        </ul>
      </section>
    </div>
  );
}
