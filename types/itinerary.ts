import { z } from "zod";

export const periodEnum = z.enum(["morning", "afternoon", "evening"]);
export const itemTypeEnum = z.enum(["visit", "meal", "travel", "activity"]);

export const itineraryItemSchema = z.object({
  id: z.string().min(1).max(40),
  period: periodEnum,
  type: itemTypeEnum,
  name: z.string().min(1).max(160),
  description: z.string().max(1200).default(""),
  destinationSlug: z.string().max(120).nullable().optional(),
  durationMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  travelMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  external: z.boolean().default(false),
  mapsUrl: z.string().url().max(600).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const itineraryDaySchema = z.object({
  day: z.number().int().min(1).max(31),
  title: z.string().max(160).default(""),
  date: z.string().max(20).nullable().optional(),
  items: z.array(itineraryItemSchema).max(30),
});

const money = z.number().min(0).max(100_000_000);

export const itineraryDataSchema = z.object({
  title: z.string().min(1).max(160),
  overview: z.string().max(2000),
  destinationSummary: z.string().max(2000),
  days: z.array(itineraryDaySchema).min(1).max(31),
  route: z.array(z.string().max(160)).max(60).default([]),
  budget: z.object({
    currency: z.literal("LKR").default("LKR"),
    transport: money,
    accommodation: money,
    food: money,
    activities: money,
    other: money.default(0),
    total: money,
    notes: z.string().max(800).default(""),
  }),
  accommodation: z
    .array(z.object({ area: z.string().max(120), type: z.string().max(120), priceRange: z.string().max(80).default(""), note: z.string().max(400).default("") }))
    .max(8)
    .default([]),
  tips: z.array(z.string().max(400)).max(15).default([]),
  alternatives: z
    .array(z.object({ name: z.string().max(160), destinationSlug: z.string().max(120).nullable().optional(), reason: z.string().max(400).default(""), external: z.boolean().default(false) }))
    .max(8)
    .default([]),
});

export type ItineraryItem = z.infer<typeof itineraryItemSchema>;
export type ItineraryDay = z.infer<typeof itineraryDaySchema>;
export type ItineraryData = z.infer<typeof itineraryDataSchema>;

export const tripPreferencesSchema = z.object({
  destination: z.string().min(2).max(80),
  durationKey: z.enum(["half", "1", "2", "3", "5", "7", "custom"]),
  customDays: z.number().int().min(1).max(14).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  group: z.enum(["solo", "couple", "family", "friends", "group"]),
  adults: z.number().int().min(1).max(50),
  children: z.number().int().min(0).max(30),
  budgetLevel: z.enum(["budget", "moderate", "premium", "luxury", "custom"]),
  customBudgetLKR: z.number().int().min(1000).max(100_000_000).optional(),
  interests: z.array(z.enum(["beaches", "history", "culture", "temples", "wildlife", "adventure", "food", "photography", "relaxation", "family", "nature"])).min(1).max(11),
  style: z.enum(["relaxed", "balanced", "adventure", "max"]),
  transport: z.enum(["car", "tuktuk", "motorbike", "public", "walking", "rental"]),
  extras: z.array(z.enum(["vegetarian", "familyFriendly", "accessibility", "shortDistances", "avoidCrowds"])).max(5).default([]),
  notes: z.string().max(500).optional().default(""),
  mustInclude: z.array(z.string().regex(/^[a-z0-9-]{1,120}$/)).max(10).optional().default([]),
  language: z.enum(["en", "ta", "si"]).default("en"),
});

export type TripPreferences = z.infer<typeof tripPreferencesSchema>;

export function dayCount(p: Pick<TripPreferences, "durationKey" | "customDays">) {
  if (p.durationKey === "half") return 1;
  if (p.durationKey === "custom") return Math.min(Math.max(p.customDays ?? 1, 1), 14);
  return Number(p.durationKey);
}
