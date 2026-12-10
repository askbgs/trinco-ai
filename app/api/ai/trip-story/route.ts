import { db } from "@/lib/db";
import { ApiError, handler, json, parseBody } from "@/lib/api";
import { tripStorySchema } from "@/lib/validation/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { enforceAiLimits } from "@/lib/ai/rate-limit";
import { GEMINI_MODEL, getGemini, logAiUsage, timeoutSignal, toAiError } from "@/lib/ai/gemini";
import { LANGUAGE_NAMES, TRIP_STORY_PROMPT } from "@/lib/ai/prompts";
import { itineraryDataSchema } from "@/types/itinerary";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = handler(async (req: Request) => {
  const user = await getCurrentUser();
  const body = await parseBody(req, tripStorySchema, 60_000);
  let data: unknown = body.itineraryData;
  if (body.itineraryId) {
    const it = await db.itinerary.findFirst({ where: { id: body.itineraryId, OR: [{ isPublic: true }, ...(user ? [{ userId: user.id }] : [])] } });
    if (!it) throw new ApiError(404, "NOT_FOUND", "Itinerary not found");
    data = it.itineraryData;
  }
  const parsed = itineraryDataSchema.safeParse(data);
  if (!parsed.success) throw new ApiError(400, "INVALID_ITINERARY", "Itinerary data is invalid");
  getGemini();
  const { key } = await enforceAiLimits(req, user);
  const compact = {
    title: parsed.data.title,
    days: parsed.data.days.map((d) => ({ day: d.day, stops: d.items.filter((i) => i.type !== "travel").map((i) => i.name) })),
  };
  const startedAt = Date.now();
  try {
    const res = await getGemini().models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: `OUTPUT LANGUAGE: ${LANGUAGE_NAMES[body.language]}\nITINERARY (JSON data only): ${JSON.stringify(compact)}` }] }],
      config: { systemInstruction: TRIP_STORY_PROMPT, maxOutputTokens: 1200, abortSignal: timeoutSignal() },
    });
    const story = (res.text ?? "").trim().slice(0, 3000);
    if (!story) throw new ApiError(502, "AI_EMPTY", "The AI returned an empty story.");
    await logAiUsage({ userId: user?.id, clientKey: key, feature: "TRIP_STORY", usage: res.usageMetadata, success: true, startedAt });
    return json({ story });
  } catch (err) {
    const apiErr = toAiError(err);
    await logAiUsage({ userId: user?.id, clientKey: key, feature: "TRIP_STORY", success: false, errorCode: apiErr.code, startedAt });
    throw apiErr;
  }
});
