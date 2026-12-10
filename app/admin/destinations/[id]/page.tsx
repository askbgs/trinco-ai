import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth/guards";
import { DestinationForm } from "@/components/admin/destination-form";

export default async function EditDestination({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const [d, categories] = await Promise.all([
    db.destination.findUnique({ where: { id }, include: { translations: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!d) notFound();
  return (
    <div>
      <h1 className="mb-6 font-display text-3xl font-semibold">Edit · {d.name}</h1>
      <DestinationForm
        categories={categories}
        initial={{
          id: d.id, name: d.name, slug: d.slug, description: d.description, fullDescription: d.fullDescription, categoryId: d.categoryId, region: d.region,
          address: d.address ?? "", latitude: d.latitude, longitude: d.longitude, imageUrl: d.imageUrl ?? "", imageCredit: d.imageCredit ?? "", gallery: d.gallery,
          tags: d.tags, thingsToDo: d.thingsToDo, estimatedVisitDuration: d.estimatedVisitDuration ?? "", visitMinutes: d.visitMinutes, bestSeason: d.bestSeason ?? "",
          accessibilityInfo: d.accessibilityInfo ?? "", familyFriendly: d.familyFriendly, culturalInformation: d.culturalInformation ?? "", travelTips: d.travelTips ?? "",
          howToGetThere: d.howToGetThere ?? "", mapsUrl: d.mapsUrl ?? "", featured: d.featured, popularity: d.popularity, verificationStatus: d.verificationStatus,
          translations: (["ta", "si"] as const).map((language) => {
            const tr = d.translations.find((x) => x.language === language);
            return { language, localizedName: tr?.localizedName ?? "", localizedDescription: tr?.localizedDescription ?? "", localizedFullDescription: tr?.localizedFullDescription ?? "", localizedTravelTips: tr?.localizedTravelTips ?? "", reviewed: tr?.reviewed ?? false };
          }),
        }}
      />
    </div>
  );
}
