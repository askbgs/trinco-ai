import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { itineraryUpdateSchema } from "@/lib/validation/schemas";
import { dayCount, itineraryDataSchema, tripPreferencesSchema } from "@/types/itinerary";
import { getDestinationsForValidation, normalizeItinerary } from "@/lib/ai/itinerary";

type Ctx = { params: Promise<{ id: string }> };

async function own(userId: string, id: string) {
  const it = await db.itinerary.findFirst({ where: { id, userId } });
  if (!it) throw new ApiError(404, "NOT_FOUND", "Itinerary not found");
  return it;
}

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return json({ itinerary: await own(user.id, id) });
});

export const PUT = handler(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const existing = await own(user.id, id);
  const body = await parseBody(req, itineraryUpdateSchema, 200_000);
  const update: { title?: string; itineraryData?: object; isPublic?: boolean; shareToken?: string | null } = {};
  if (body.title) update.title = body.title;
  if (body.itineraryData !== undefined) {
    const check = itineraryDataSchema.safeParse(body.itineraryData);
    if (!check.success) throw new ApiError(400, "INVALID_ITINERARY", "Itinerary data is invalid", check.error.issues.slice(0, 5));
    const prefs = tripPreferencesSchema.safeParse(existing.preferences);
    const days = prefs.success ? dayCount(prefs.data) : check.data.days.length;
    update.itineraryData = normalizeItinerary(check.data, await getDestinationsForValidation(), Math.max(days, check.data.days.length), prefs.success ? prefs.data.startDate || undefined : undefined);
  }
  if (body.isPublic !== undefined) {
    update.isPublic = body.isPublic;
    if (body.isPublic && !existing.shareToken) update.shareToken = randomBytes(12).toString("base64url");
  }
  const itinerary = await db.itinerary.update({ where: { id }, data: update });
  return json({ itinerary });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await own(user.id, id);
  await db.itinerary.delete({ where: { id } });
  return json({ deleted: true });
});
