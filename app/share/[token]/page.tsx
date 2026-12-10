import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { getTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { itineraryDataSchema } from "@/types/itinerary";
import { ItineraryView } from "@/components/itinerary/itinerary-view";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ token: string }> };

async function load(token: string) {
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(token)) return null;
  return db.itinerary.findFirst({ where: { shareToken: token, isPublic: true }, include: { user: { select: { name: true } } } });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const it = await load(token).catch(() => null);
  if (!it) return { title: "Itinerary" };
  const data = it.itineraryData as { overview?: string };
  return { title: it.title, description: data.overview?.slice(0, 160), robots: { index: false } };
}

export default async function SharedItinerary({ params }: Props) {
  const { token } = await params;
  const it = await load(token);
  if (!it) notFound();
  const data = itineraryDataSchema.safeParse(it.itineraryData);
  if (!data.success) notFound();
  const { t } = await getTranslator();
  const user = await getCurrentUser().catch(() => null);
  return (
    <div className="container-page pb-10 pt-24">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Badge variant="sand">{t("itinerary.sharedBy")} · {it.user.name.split(" ")[0]}</Badge>
        <Button asChild size="sm"><Link href="/plan-my-trip"><Sparkles /> {t("home.ctaButton")}</Link></Button>
      </div>
      <ItineraryView initialData={data.data} prefs={null} initialTitle={it.title} readOnly signedIn={Boolean(user)} destinations={[]} />
    </div>
  );
}
