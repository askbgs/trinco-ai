import "server-only";
import { db } from "@/lib/db";
import { listDestinations, PUBLIC_STATUSES } from "@/lib/destinations";
import type { Locale } from "@/lib/i18n/config";

export async function destinationOptions(locale: Locale) {
  const cards = await listDestinations({ locale, sort: "name" });
  const minutes = await db.destination.findMany({ where: { verificationStatus: { in: [...PUBLIC_STATUSES] } }, select: { slug: true, visitMinutes: true } });
  const mins = new Map(minutes.map((m) => [m.slug, m.visitMinutes]));
  return cards.map((c) => ({ slug: c.slug, name: c.name, region: c.region, latitude: c.latitude, longitude: c.longitude, visitMinutes: mins.get(c.slug) ?? null }));
}
