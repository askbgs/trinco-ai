import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { Locale } from "@/lib/i18n/config";
import { haversineKm, mapsSearchUrl } from "@/lib/maps/links";
import type { DestinationCard } from "@/types/destination";

export const PUBLIC_STATUSES = ["VERIFIED", "PENDING_VERIFICATION"] as const;

export type ListParams = {
  q?: string;
  category?: string;
  region?: string;
  interest?: string;
  featured?: boolean;
  sort?: "popular" | "name" | "category";
  limit?: number;
  locale?: Locale;
};

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  region: true,
  imageUrl: true,
  latitude: true,
  longitude: true,
  tags: true,
  featured: true,
  familyFriendly: true,
  estimatedVisitDuration: true,
  verificationStatus: true,
  mapsUrl: true,
  popularity: true,
  category: { select: { slug: true, name: true, nameTa: true, nameSi: true, icon: true } },
  translations: { select: { language: true, localizedName: true, localizedDescription: true } },
} satisfies Prisma.DestinationSelect;

type CardRow = Prisma.DestinationGetPayload<{ select: typeof cardSelect }>;

export function localizedCategoryName(c: { name: string; nameTa: string | null; nameSi: string | null }, locale: Locale) {
  if (locale === "ta" && c.nameTa) return c.nameTa;
  if (locale === "si" && c.nameSi) return c.nameSi;
  return c.name;
}

function toCard(row: CardRow, locale: Locale): DestinationCard {
  const tr = locale !== "en" ? row.translations.find((t) => t.language === locale) : undefined;
  return {
    id: row.id,
    slug: row.slug,
    name: tr?.localizedName || row.name,
    description: tr?.localizedDescription || row.description,
    region: row.region,
    imageUrl: row.imageUrl,
    latitude: row.latitude,
    longitude: row.longitude,
    tags: row.tags,
    featured: row.featured,
    familyFriendly: row.familyFriendly,
    estimatedVisitDuration: row.estimatedVisitDuration,
    verificationStatus: row.verificationStatus,
    mapsUrl: row.mapsUrl || mapsSearchUrl(row.latitude, row.longitude),
    popularity: row.popularity,
    category: { slug: row.category.slug, name: localizedCategoryName(row.category, locale), icon: row.category.icon },
  };
}

export async function listDestinations(params: ListParams = {}): Promise<DestinationCard[]> {
  const locale = params.locale ?? "en";
  const where: Prisma.DestinationWhereInput = { verificationStatus: { in: [...PUBLIC_STATUSES] } };
  if (params.category) where.category = { slug: params.category };
  if (params.region) where.region = { equals: params.region, mode: "insensitive" };
  if (params.interest) where.tags = { has: params.interest };
  if (params.featured) where.featured = true;
  if (params.q) {
    const q = params.q.trim().slice(0, 80);
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { tags: { has: q.toLowerCase() } },
      { category: { name: { contains: q, mode: "insensitive" } } },
      { translations: { some: { localizedName: { contains: q, mode: "insensitive" } } } },
    ];
  }
  const orderBy: Prisma.DestinationOrderByWithRelationInput[] =
    params.sort === "name"
      ? [{ name: "asc" }]
      : params.sort === "category"
        ? [{ category: { sortOrder: "asc" } }, { name: "asc" }]
        : [{ featured: "desc" }, { popularity: "desc" }, { name: "asc" }];

  const rows = await db.destination.findMany({ where, orderBy, take: params.limit ?? 200, select: cardSelect });
  return rows.map((r) => toCard(r, locale));
}

export async function getDestinationBySlug(slug: string, locale: Locale = "en") {
  const row = await db.destination.findUnique({
    where: { slug },
    include: { category: true, translations: true },
  });
  if (!row || row.verificationStatus === "DRAFT") return null;
  const tr = locale !== "en" ? row.translations.find((t) => t.language === locale) : undefined;

  const others = await db.destination.findMany({
    where: { id: { not: row.id }, verificationStatus: { in: [...PUBLIC_STATUSES] } },
    select: cardSelect,
  });
  const nearby = others
    .map((o) => ({ card: toCard(o, locale), km: haversineKm({ lat: row.latitude, lng: row.longitude }, { lat: o.latitude, lng: o.longitude }) }))
    .filter((n) => n.km < 60)
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);

  return {
    ...row,
    displayName: tr?.localizedName || row.name,
    displayDescription: tr?.localizedDescription || row.description,
    displayFullDescription: tr?.localizedFullDescription || row.fullDescription,
    displayTravelTips: tr?.localizedTravelTips || row.travelTips,
    translationReviewed: tr?.reviewed ?? true,
    isTranslated: Boolean(tr),
    categoryName: localizedCategoryName(row.category, locale),
    mapsLink: row.mapsUrl || mapsSearchUrl(row.latitude, row.longitude),
    nearby,
  };
}

export async function listCategories(locale: Locale = "en") {
  const cats = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { destinations: { where: { verificationStatus: { in: [...PUBLIC_STATUSES] } } } } } },
  });
  return cats.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: localizedCategoryName(c, locale),
    description: c.description,
    icon: c.icon,
    count: c._count.destinations,
  }));
}

export async function listRegions() {
  const rows = await db.destination.groupBy({
    by: ["region"],
    where: { verificationStatus: { in: [...PUBLIC_STATUSES] } },
    _count: { _all: true },
    orderBy: { region: "asc" },
  });
  return rows.map((r) => ({ region: r.region, count: r._count._all }));
}

/** Compact, token-efficient destination context for Gemini prompts. Contains no user data. */
export async function destinationContextForAI(opts: { region?: string; interests?: string[]; limit?: number } = {}) {
  const rows = await db.destination.findMany({
    where: { verificationStatus: { in: [...PUBLIC_STATUSES] }, ...(opts.region ? { region: { equals: opts.region, mode: "insensitive" } } : {}) },
    orderBy: [{ featured: "desc" }, { popularity: "desc" }],
    take: opts.limit ?? 40,
    select: {
      slug: true,
      name: true,
      region: true,
      description: true,
      latitude: true,
      longitude: true,
      tags: true,
      visitMinutes: true,
      estimatedVisitDuration: true,
      bestSeason: true,
      familyFriendly: true,
      accessibilityInfo: true,
      culturalInformation: true,
      verificationStatus: true,
      category: { select: { name: true } },
    },
  });
  const interests = new Set((opts.interests ?? []).map((i) => i.toLowerCase()));
  const scored = rows
    .map((r) => ({ r, score: r.tags.filter((t) => interests.has(t)).length }))
    .sort((a, b) => b.score - a.score)
    .map(({ r }) => r);
  return scored.map((r) => ({
    slug: r.slug,
    name: r.name,
    region: r.region,
    category: r.category.name,
    summary: r.description,
    lat: Number(r.latitude.toFixed(4)),
    lng: Number(r.longitude.toFixed(4)),
    tags: r.tags,
    typicalVisitMinutes: r.visitMinutes,
    bestSeason: r.bestSeason,
    familyFriendly: r.familyFriendly,
    accessibility: r.accessibilityInfo?.slice(0, 200) ?? null,
    culturalNote: r.culturalInformation?.slice(0, 200) ?? null,
    verified: r.verificationStatus === "VERIFIED",
  }));
}
