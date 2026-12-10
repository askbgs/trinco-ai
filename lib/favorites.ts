import "server-only";
import { db } from "@/lib/db";

export async function getFavoriteIds(userId: string | undefined | null): Promise<Set<string>> {
  if (!userId) return new Set();
  const rows = await db.favorite.findMany({ where: { userId }, select: { destinationId: true } });
  return new Set(rows.map((r) => r.destinationId));
}
