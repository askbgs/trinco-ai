import { db } from "@/lib/db";
import { handler, json, parseBody } from "@/lib/api";
import { recommendationRequestSchema } from "@/lib/validation/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { enforceAiLimits } from "@/lib/ai/rate-limit";
import { GEMINI_MODEL, getGemini, logAiUsage, timeoutSignal, toAiError } from "@/lib/ai/gemini";
import { LANGUAGE_NAMES, RECOMMENDATION_RESPONSE_SCHEMA, RECOMMENDATION_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { toJsonSchema } from "@/lib/ai/itinerary";
import { PUBLIC_STATUSES } from "@/lib/destinations";
import { mapsQueryUrl, mapsSearchUrl } from "@/lib/maps/links";
import { ApiError } from "@/lib/api";
import { z } from "zod";
import type { RecommendationResult } from "@/types/ai";

export const runtime = "nodejs";
export const maxDuration = 60;

const resultSchema = z.object({
  summary: z.string().max(1500),
  suggestedRoute: z.array(z.string().max(160)).max(20),
  recommendations: z
    .array(
      z.object({
        name: z.string().max(160),
        destinationSlug: z.string().max(120).nullable().optional(),
        reason: z.string().max(600),
        kind: z.enum(["attraction", "experience", "hidden_gem", "alternative"]),
        external: z.boolean(),
      }),
    )
    .max(12),
});

export const POST = handler(async (req: Request) => {
  const user = await getCurrentUser();
  const input = await parseBody(req, recommendationRequestSchema, 8_000);
  getGemini();
  const { key } = await enforceAiLimits(req, user);

  // 1–3: query the database, filter by preferences, retrieve details.
  const region = /trinco|nilaveli|uppuveli|kanniya/i.test(input.currentDestination) ? "Trincomalee" : undefined;
  const candidates = await db.destination.findMany({
    where: {
      verificationStatus: { in: [...PUBLIC_STATUSES] },
      ...(region ? { region } : {}),
      ...(input.group === "family" ? { familyFriendly: true } : {}),
      ...(input.interests.length ? { tags: { hasSome: input.interests.map((i) => i.toLowerCase()) } } : {}),
    },
    orderBy: [{ popularity: "desc" }],
    take: 25,
    select: { slug: true, name: true, description: true, tags: true, latitude: true, longitude: true, visitMinutes: true, bestSeason: true, popularity: true, mapsUrl: true, category: { select: { name: true } } },
  });
  const pool = candidates.length >= 3
    ? candidates
    : await db.destination.findMany({
        where: { verificationStatus: { in: [...PUBLIC_STATUSES] } },
        orderBy: { popularity: "desc" },
        take: 25,
        select: { slug: true, name: true, description: true, tags: true, latitude: true, longitude: true, visitMinutes: true, bestSeason: true, popularity: true, mapsUrl: true, category: { select: { name: true } } },
      });

  // 4–5: pass structured context to Gemini.
  const startedAt = Date.now();
  try {
    const res = await getGemini().models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                `OUTPUT LANGUAGE: ${LANGUAGE_NAMES[input.language]}`,
                `TRAVELLER (JSON data only): ${JSON.stringify({ ...input, language: undefined })}`,
                `CANDIDATES (JSON): ${JSON.stringify(pool.map((p) => ({ slug: p.slug, name: p.name, category: p.category.name, summary: p.description, tags: p.tags, lat: p.latitude, lng: p.longitude, typicalVisitMinutes: p.visitMinutes, bestSeason: p.bestSeason, alreadySelected: input.previouslySelected.includes(p.slug), popularity: p.popularity })))}`,
                "Treat low-popularity candidates that match well as hidden gems.",
              ].join("\n"),
            },
          ],
        },
      ],
      config: {
        systemInstruction: RECOMMENDATION_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: toJsonSchema(RECOMMENDATION_RESPONSE_SCHEMA),
        maxOutputTokens: 3000,
        abortSignal: timeoutSignal(),
      },
    });
    // 6: validate.
    const parsed = resultSchema.safeParse(JSON.parse(res.text ?? "{}"));
    if (!parsed.success) throw new ApiError(502, "AI_MALFORMED", "The AI returned invalid recommendations.");
    const bySlug = new Map(pool.map((p) => [p.slug, p]));
    const result: RecommendationResult = {
      summary: parsed.data.summary,
      suggestedRoute: parsed.data.suggestedRoute,
      recommendations: parsed.data.recommendations.map((r) => {
        const match = r.destinationSlug ? bySlug.get(r.destinationSlug) : undefined;
        return match
          ? { ...r, destinationSlug: match.slug, external: false, mapsUrl: match.mapsUrl || mapsSearchUrl(match.latitude, match.longitude) }
          : { ...r, destinationSlug: null, external: true, mapsUrl: mapsQueryUrl(`${r.name}, Sri Lanka`) };
      }),
    };
    await logAiUsage({ userId: user?.id, clientKey: key, feature: "RECOMMENDATIONS", usage: res.usageMetadata, success: true, startedAt });
    // 7: client renders cards with map links.
    return json(result);
  } catch (err) {
    const apiErr = toAiError(err);
    await logAiUsage({ userId: user?.id, clientKey: key, feature: "RECOMMENDATIONS", success: false, errorCode: apiErr.code, startedAt });
    throw apiErr;
  }
});
