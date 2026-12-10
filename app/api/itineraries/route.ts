import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { itinerarySaveSchema } from "@/lib/validation/schemas";
import { itineraryDataSchema, tripPreferencesSchema, dayCount } from "@/types/itinerary";
import { getDestinationsForValidation, normalizeItinerary } from "@/lib/ai/itinerary";

export const GET = handler(async () => {
  const user = await requireUser();
  const itineraries = await db.itinerary.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, destination: true, duration: true, budget: true, startDate: true, language: true, isPublic: true, shareToken: true, createdAt: true },
  });
  return json({ itineraries });
});

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const body = await parseBody(req, itinerarySaveSchema, 200_000);
  const prefs = tripPreferencesSchema.safeParse(body.preferences);
  if (!prefs.success) throw new ApiError(400, "INVALID_PREFERENCES", "Trip preferences are invalid");
  const check = itineraryDataSchema.safeParse(body.itineraryData);
  if (!check.success) throw new ApiError(400, "INVALID_ITINERARY", "Itinerary data is invalid", check.error.issues.slice(0, 5));
  // Re-validate against the database so clients can't inject fake verified places or coordinates.
  const data = normalizeItinerary(check.data, await getDestinationsForValidation(), dayCount(prefs.data), prefs.data.startDate || undefined);
  const itinerary = await db.itinerary.create({
    data: {
      userId: user.id,
      title: body.title,
      destination: prefs.data.destination,
      startDate: prefs.data.startDate ? new Date(prefs.data.startDate) : null,
      endDate: prefs.data.endDate ? new Date(prefs.data.endDate) : null,
      duration: prefs.data.durationKey === "custom" ? `${prefs.data.customDays}` : prefs.data.durationKey,
      budget: prefs.data.budgetLevel,
      preferences: prefs.data,
      itineraryData: data,
      language: body.language,
    },
    select: { id: true },
  });
  return json({ id: itinerary.id }, 201);
});
