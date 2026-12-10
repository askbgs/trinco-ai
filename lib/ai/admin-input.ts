import { z } from "zod";
import { AI_PROVIDERS } from "./providers";

const baseUrl = z
  .string()
  .trim()
  .max(300)
  .regex(/^https?:\/\/[^\s]+$/i, "Must start with http:// or https://")
  .optional()
  .nullable()
  .or(z.literal(""));

export const providerInput = z.object({
  provider: z.enum(AI_PROVIDERS),
  apiKey: z.string().trim().max(400).optional().or(z.literal("")),
  baseUrl,
});

export const testInput = providerInput.extend({ model: z.string().trim().min(1).max(200) });

export const saveInput = testInput.extend({ clearApiKey: z.boolean().optional().default(false) });
