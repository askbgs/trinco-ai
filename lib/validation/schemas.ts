import { z } from "zod";
import { MAX_PROMPT_CHARS_DEFAULT } from "./constants";

const lang = z.enum(["en", "ta", "si"]);

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(1).max(128),
});

export const preferencesSchema = z.object({ preferredLanguage: lang });

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(MAX_PROMPT_CHARS_DEFAULT),
  conversationId: z.string().max(40).optional().nullable(),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(6000) }))
    .max(20)
    .optional()
    .default([]),
  language: z.enum(["auto", "en", "ta", "si"]).default("auto"),
  itineraryContext: z.string().max(8000).optional(),
});

export const recommendationRequestSchema = z.object({
  currentDestination: z.string().max(80).optional().default("Trincomalee"),
  durationDays: z.number().int().min(1).max(14).optional().default(2),
  budgetLevel: z.enum(["budget", "moderate", "premium", "luxury"]).optional().default("moderate"),
  interests: z.array(z.string().max(30)).max(11).optional().default([]),
  group: z.enum(["solo", "couple", "family", "friends", "group"]).optional().default("family"),
  preferredActivities: z.array(z.string().max(60)).max(10).optional().default([]),
  travelMonth: z.number().int().min(1).max(12).optional(),
  previouslySelected: z.array(z.string().max(120)).max(30).optional().default([]),
  language: lang.optional().default("en"),
});

export const tripStorySchema = z.object({
  itineraryId: z.string().max(40).optional(),
  itineraryData: z.unknown().optional(),
  language: lang.default("en"),
});

export const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(""),
  source: z.enum(["app", "event"]).optional().default("app"),
});

export const favoriteSchema = z.object({ destinationId: z.string().min(1).max(40) });

export const analyticsSchema = z.object({
  type: z.string().regex(/^[a-z0-9_.:-]{2,40}$/),
  path: z.string().max(200).optional(),
  sessionId: z.string().max(40).optional(),
});

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));

export const destinationInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase letters, numbers and dashes only").max(120),
  description: z.string().trim().min(10).max(400),
  fullDescription: z.string().trim().min(10).max(8000),
  categoryId: z.string().min(1).max(40),
  region: z.string().trim().min(2).max(80).default("Trincomalee"),
  address: optionalText(300),
  latitude: z.number().min(5.5).max(10.1, "Latitude must be within Sri Lanka"),
  longitude: z.number().min(79.4).max(82.1, "Longitude must be within Sri Lanka"),
  imageUrl: z.string().trim().url().max(600).optional().nullable().or(z.literal("")).transform((v) => (v ? v : null)),
  imageCredit: optionalText(200),
  gallery: z.array(z.string().trim().url().max(600)).max(12).default([]),
  tags: z.array(z.string().trim().min(1).max(30)).max(15).default([]),
  thingsToDo: z.array(z.string().trim().min(1).max(200)).max(15).default([]),
  estimatedVisitDuration: optionalText(60),
  visitMinutes: z.number().int().min(0).max(1440).optional().nullable(),
  bestSeason: optionalText(300),
  accessibilityInfo: optionalText(1000),
  familyFriendly: z.boolean().default(true),
  culturalInformation: optionalText(3000),
  travelTips: optionalText(3000),
  howToGetThere: optionalText(1500),
  mapsUrl: z.string().trim().url().max(600).optional().nullable().or(z.literal("")).transform((v) => (v ? v : null)),
  featured: z.boolean().default(false),
  popularity: z.number().int().min(0).max(1000).default(0),
  verificationStatus: z.enum(["VERIFIED", "PENDING_VERIFICATION", "DRAFT"]).default("PENDING_VERIFICATION"),
  translations: z
    .array(
      z.object({
        language: z.enum(["ta", "si"]),
        localizedName: z.string().trim().max(160),
        localizedDescription: z.string().trim().max(1000),
        localizedFullDescription: optionalText(8000),
        localizedTravelTips: optionalText(3000),
        reviewed: z.boolean().default(false),
      }),
    )
    .max(2)
    .default([]),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),
  description: optionalText(300),
  nameTa: optionalText(80),
  nameSi: optionalText(80),
  icon: optionalText(40),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const userRoleSchema = z.object({ role: z.enum(["USER", "ADMIN"]) });

export const itinerarySaveSchema = z.object({
  title: z.string().trim().min(1).max(160),
  preferences: z.record(z.string(), z.unknown()),
  itineraryData: z.unknown(),
  language: lang.default("en"),
});

export const itineraryUpdateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  itineraryData: z.unknown().optional(),
  isPublic: z.boolean().optional(),
});
