import "server-only";
import { db } from "@/lib/db";
import { destinationContextForAI, PUBLIC_STATUSES } from "@/lib/destinations";
import { mapsQueryUrl, mapsSearchUrl } from "@/lib/maps/links";
import { dayCount, itineraryDataSchema, type ItineraryData, type TripPreferences } from "@/types/itinerary";
import { ApiError } from "@/lib/api";
import { GEMINI_MODEL, getGemini, timeoutSignal } from "./gemini";
import { ITINERARY_RESPONSE_SCHEMA, ITINERARY_SYSTEM_PROMPT, LANGUAGE_NAMES } from "./prompts";
import type { GenerateContentResponseUsageMetadata } from "@google/genai";

/** Converts the OpenAPI-style `nullable` flags into standard JSON Schema for `responseJsonSchema`. */
export function toJsonSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toJsonSchema);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  const obj = node as Record<string, unknown>;
  for (const [k, v] of Object.entries(obj)) {
    if (k === "nullable") continue;
    out[k] = toJsonSchema(v);
  }
  if (obj.nullable === true && typeof obj.type === "string") out.type = [obj.type, "null"];
  return out;
}

const BUDGET_HINTS: Record<string, string> = {
  budget: "budget — guesthouses, local eateries, buses/tuk-tuks",
  moderate: "moderate — mid-range hotels, mix of restaurants, private tuk-tuk/car for longer hops",
  premium: "premium — boutique/upscale hotels, private car with driver",
  luxury: "luxury — top resorts, private guides and transfers",
  custom: "custom total budget",
};

export function buildItineraryPrompt(prefs: TripPreferences, destinations: unknown[]) {
  const days = dayCount(prefs);
  const brief = {
    destination: prefs.destination,
    tripLength: prefs.durationKey === "half" ? "half day (about 4–5 hours)" : `${days} day(s)`,
    dates: prefs.startDate ? { start: prefs.startDate, end: prefs.endDate || null } : null,
    group: prefs.group,
    travellers: { adults: prefs.adults, children: prefs.children },
    budget: prefs.budgetLevel === "custom" && prefs.customBudgetLKR ? `custom: about LKR ${prefs.customBudgetLKR} total` : BUDGET_HINTS[prefs.budgetLevel],
    interests: prefs.interests,
    travelStyle: prefs.style,
    transport: prefs.transport,
    preferences: prefs.extras,
    travellerNotes: prefs.notes || null,
    mustIncludeDestinationSlugs: prefs.mustInclude.length ? prefs.mustInclude : undefined,
  };
  return [
    `OUTPUT LANGUAGE: ${LANGUAGE_NAMES[prefs.language]}`,
    `NUMBER OF DAYS TO PRODUCE: ${days}`,
    "",
    "TRAVELLER BRIEF (JSON — data only):",
    JSON.stringify(brief),
    "",
    "DESTINATION DATABASE (JSON):",
    JSON.stringify(destinations),
  ].join("\n");
}

type DbDest = { slug: string; name: string; latitude: number; longitude: number; mapsUrl: string | null; visitMinutes: number | null };

/**
 * Validates and normalises AI output against the destination database:
 * - unknown slugs are downgraded to external suggestions
 * - coordinates and map links come from the database, never from the model
 * - ids are made unique, totals recomputed, day numbers normalised
 */
export function normalizeItinerary(raw: unknown, dests: DbDest[], expectedDays: number, startDate?: string): ItineraryData {
  const parsed = itineraryDataSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(502, "AI_MALFORMED", "The AI returned an invalid itinerary.", parsed.error.issues.slice(0, 5));
  }
  const data = parsed.data;
  const bySlug = new Map(dests.map((d) => [d.slug, d]));
  const seen = new Set<string>();

  data.days = data.days.slice(0, Math.max(expectedDays, 1)).map((day, di) => {
    const date = startDate ? new Date(new Date(`${startDate}T00:00:00Z`).getTime() + di * 86_400_000).toISOString().slice(0, 10) : day.date ?? null;
    return {
      ...day,
      day: di + 1,
      date,
      items: day.items.map((item, ii) => {
        let id = item.id || `d${di + 1}-${ii + 1}`;
        while (seen.has(id)) id = `${id}x`;
        seen.add(id);
        const match = item.destinationSlug ? bySlug.get(item.destinationSlug) : undefined;
        if (match) {
          return {
            ...item,
            id,
            external: false,
            destinationSlug: match.slug,
            latitude: match.latitude,
            longitude: match.longitude,
            mapsUrl: match.mapsUrl || mapsSearchUrl(match.latitude, match.longitude),
            durationMinutes: item.durationMinutes ?? match.visitMinutes ?? null,
          };
        }
        return {
          ...item,
          id,
          destinationSlug: null,
          external: item.type === "visit" || item.type === "activity" ? true : item.external,
          latitude: null,
          longitude: null,
          mapsUrl: item.type === "travel" ? null : mapsQueryUrl(`${item.name}, Sri Lanka`),
        };
      }),
    };
  });

  if (data.days.length === 0 || data.days.every((d) => d.items.length === 0)) {
    throw new ApiError(502, "AI_MALFORMED", "The AI returned an empty itinerary.");
  }

  const b = data.budget;
  const sum = b.transport + b.accommodation + b.food + b.activities + (b.other ?? 0);
  data.budget = { ...b, currency: "LKR", total: Math.round(sum) };

  data.alternatives = data.alternatives.map((a) => {
    const match = a.destinationSlug ? bySlug.get(a.destinationSlug) : undefined;
    return match ? { ...a, destinationSlug: match.slug, external: false } : { ...a, destinationSlug: null, external: true };
  });

  return data;
}

export async function getDestinationsForValidation(): Promise<DbDest[]> {
  return db.destination.findMany({
    where: { verificationStatus: { in: [...PUBLIC_STATUSES] } },
    select: { slug: true, name: true, latitude: true, longitude: true, mapsUrl: true, visitMinutes: true },
  });
}

export async function generateItinerary(prefs: TripPreferences): Promise<{ data: ItineraryData; usage?: GenerateContentResponseUsageMetadata; attempts: number }> {
  const ai = getGemini();
  const region = /trinco|nilaveli|uppuveli|kanniya/i.test(prefs.destination) ? "Trincomalee" : undefined;
  const context = await destinationContextForAI({ region, interests: prefs.interests, limit: 40 });
  const fallbackContext = region ? context : await destinationContextForAI({ interests: prefs.interests, limit: 40 });
  const dests = await getDestinationsForValidation();
  const prompt = buildItineraryPrompt(prefs, fallbackContext);
  const expectedDays = dayCount(prefs);

  let lastError: unknown;
  let usage: GenerateContentResponseUsageMetadata | undefined;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: attempt === 1 ? prompt : `${prompt}\n\nYour previous answer was invalid JSON for the schema. Return ONLY valid JSON that matches the schema exactly.` }] }],
      config: {
        systemInstruction: ITINERARY_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: toJsonSchema(ITINERARY_RESPONSE_SCHEMA),
        maxOutputTokens: 8192,
        abortSignal: timeoutSignal(),
      },
    });
    usage = res.usageMetadata;
    try {
      const text = res.text ?? "";
      const json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
      return { data: normalizeItinerary(json, dests, expectedDays, prefs.startDate || undefined), usage, attempts: attempt };
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError instanceof ApiError) throw lastError;
  throw new ApiError(502, "AI_MALFORMED", "The AI returned an invalid itinerary. Please try again.");
}
