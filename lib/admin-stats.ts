import "server-only";
import { db } from "@/lib/db";

export async function getAdminStats() {
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const [
    totalDestinations,
    featuredDestinations,
    pendingDestinations,
    itineraryGenerations,
    savedItineraries,
    chatRequests,
    totalUsers,
    feedbackAgg,
    tokenAgg,
    failures,
    popularFavorites,
    recentItineraryLogs,
    eventViews,
  ] = await Promise.all([
    db.destination.count(),
    db.destination.count({ where: { featured: true } }),
    db.destination.count({ where: { verificationStatus: "PENDING_VERIFICATION" } }),
    db.aiUsageLog.count({ where: { feature: "ITINERARY", success: true } }),
    db.itinerary.count(),
    db.aiUsageLog.count({ where: { feature: "CHAT" } }),
    db.user.count(),
    db.feedback.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
    db.aiUsageLog.aggregate({ where: { createdAt: { gte: since30 } }, _sum: { inputTokens: true, outputTokens: true }, _avg: { latencyMs: true }, _count: { _all: true } }),
    db.aiUsageLog.count({ where: { success: false, createdAt: { gte: since30 } } }),
    db.favorite.groupBy({ by: ["destinationId"], _count: { _all: true }, orderBy: { _count: { destinationId: "desc" } }, take: 6 }),
    db.aiUsageLog.findMany({ where: { feature: "ITINERARY", success: true }, orderBy: { createdAt: "desc" }, take: 500, select: { meta: true } }),
    db.analyticsEvent.count({ where: { type: "event.view" } }),
  ]);

  const favDests = await db.destination.findMany({ where: { id: { in: popularFavorites.map((f) => f.destinationId) } }, select: { id: true, name: true, slug: true } });
  const popularDestinations = popularFavorites.map((f) => ({ ...favDests.find((d) => d.id === f.destinationId), favorites: f._count._all }));

  const itineraryCounts = new Map<string, number>();
  for (const log of recentItineraryLogs) {
    const m = (log.meta ?? {}) as { destination?: string; duration?: string };
    if (!m.destination) continue;
    const key = `${m.destination} · ${m.duration === "half" ? "half day" : `${m.duration} day(s)`}`;
    itineraryCounts.set(key, (itineraryCounts.get(key) ?? 0) + 1);
  }
  const topItineraryRequests = [...itineraryCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, count]) => ({ label, count }));

  return {
    totalDestinations,
    featuredDestinations,
    pendingDestinations,
    itineraryGenerations,
    savedItineraries,
    chatRequests,
    totalUsers,
    feedback: { count: feedbackAgg._count._all, averageRating: feedbackAgg._avg.rating },
    ai30d: {
      requests: tokenAgg._count._all,
      inputTokens: tokenAgg._sum.inputTokens ?? 0,
      outputTokens: tokenAgg._sum.outputTokens ?? 0,
      avgLatencyMs: Math.round(tokenAgg._avg.latencyMs ?? 0),
      failures,
    },
    popularDestinations,
    topItineraryRequests,
    eventViews,
  };
}
