import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getTranslator } from "@/lib/i18n/server";
import { requireUserPage } from "@/lib/auth/guards";
import { destinationOptions } from "@/lib/itinerary-page";
import { itineraryDataSchema, tripPreferencesSchema } from "@/types/itinerary";
import { ItineraryView } from "@/components/itinerary/itinerary-view";
import { DeleteItineraryButton } from "@/components/itinerary/delete-itinerary-button";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const it = await db.itinerary.findUnique({ where: { id }, select: { title: true } }).catch(() => null);
  return { title: it?.title ?? "Itinerary" };
}

export default async function ItineraryDetail({ params }: Props) {
  const { id } = await params;
  const user = await requireUserPage(`/itineraries/${id}`);
  const { locale } = await getTranslator();
  const it = await db.itinerary.findFirst({ where: { id, userId: user.id } });
  if (!it) notFound();
  const data = itineraryDataSchema.safeParse(it.itineraryData);
  if (!data.success) notFound();
  const prefs = tripPreferencesSchema.safeParse(it.preferences);
  return (
    <div className="container-page pb-10 pt-24">
      <ItineraryView
        initialData={data.data}
        prefs={prefs.success ? prefs.data : null}
        initialTitle={it.title}
        savedId={it.id}
        initialIsPublic={it.isPublic}
        initialShareToken={it.shareToken}
        signedIn
        destinations={await destinationOptions(locale)}
      />
      <div className="no-print mt-8 flex justify-end"><DeleteItineraryButton id={it.id} redirectTo="/itineraries" /></div>
    </div>
  );
}
