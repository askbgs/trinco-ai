import { handler, json, parseBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { enforceAiLimits } from "@/lib/ai/rate-limit";
import { getGemini, logAiUsage, toAiError } from "@/lib/ai/gemini";
import { generateItinerary } from "@/lib/ai/itinerary";
import { tripPreferencesSchema } from "@/types/itinerary";
import { ApiError } from "@/lib/api";

export const runtime = "nodejs";
export const maxDuration = 90;

export const POST = handler(async (req: Request) => {
  const user = await getCurrentUser();
  const prefs = await parseBody(req, tripPreferencesSchema, 8_000);
  if (prefs.startDate && prefs.endDate && prefs.endDate < prefs.startDate) {
    throw new ApiError(400, "INVALID_DATES", "End date must be on or after the start date");
  }
  getGemini();
  const { key, quota } = await enforceAiLimits(req, user);
  const startedAt = Date.now();
  try {
    const { data, usage, attempts } = await generateItinerary(prefs);
    await logAiUsage({ userId: user?.id, clientKey: key, feature: "ITINERARY", usage, success: true, startedAt, meta: { destination: prefs.destination, duration: prefs.durationKey, attempts, interests: prefs.interests } });
    return json({ itinerary: data, preferences: prefs, quota: { remaining: quota.remaining - 1 } });
  } catch (err) {
    const apiErr = toAiError(err);
    await logAiUsage({ userId: user?.id, clientKey: key, feature: "ITINERARY", success: false, errorCode: apiErr.code, startedAt, meta: { destination: prefs.destination } });
    throw apiErr;
  }
});
