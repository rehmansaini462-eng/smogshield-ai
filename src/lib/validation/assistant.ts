import { z } from "zod";

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_HISTORY_MESSAGES = 12;

export const chatRoleSchema = z.enum(["user", "assistant"]);

export const assistantHistoryItemSchema = z.object({
  role: chatRoleSchema,
  content: z
    .string({ message: "History message content must be text." })
    .trim()
    .min(1, "History message cannot be empty.")
    .max(
      MAX_MESSAGE_LENGTH,
      `History message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`
    ),
});

const pollutantReadingSchema = z.object({
  key: z.enum([
    "pm2_5",
    "pm10",
    "carbon_monoxide",
    "nitrogen_dioxide",
    "sulphur_dioxide",
    "ozone",
    "uv_index",
  ]),
  label: z.string().max(100),
  shortLabel: z.string().max(20),
  value: z.number().finite().nullable(),
  unit: z.string().max(30),
  description: z.string().max(240),
});

const airQualityDataSchema = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  timezone: z.string().max(100),
  updatedAt: z.string().max(64).nullable(),
  usAqi: z.number().finite().nullable(),
  europeanAqi: z.number().finite().nullable(),
  category: z.object({
    id: z.enum([
      "good",
      "moderate",
      "sensitive",
      "unhealthy",
      "very-unhealthy",
      "hazardous",
      "unavailable",
    ]),
    label: z.string().max(60),
    rangeLabel: z.string().max(30),
    description: z.string().max(400),
    healthGuidance: z.string().max(400),
  }),
  pollutants: z.array(pollutantReadingSchema).max(12),
  source: z.literal("Open-Meteo"),
});

export const assistantContextSchema = z.object({
  location: z
    .object({
      name: z.string().trim().min(1).max(120),
      admin1: z.string().trim().max(120).optional(),
      country: z.string().trim().max(120).optional(),
      latitude: z.number().finite().min(-90).max(90).optional(),
      longitude: z.number().finite().min(-180).max(180).optional(),
    })
    .optional(),
  airQuality: airQualityDataSchema.nullable().optional(),
});

export const assistantRequestSchema = z.object({
  message: z
    .string({ message: "Message is required." })
    .trim()
    .min(1, "Please enter a message before sending.")
    .max(
      MAX_MESSAGE_LENGTH,
      `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`
    ),
  history: z
    .array(assistantHistoryItemSchema)
    .max(
      MAX_HISTORY_MESSAGES,
      `Conversation history is limited to ${MAX_HISTORY_MESSAGES} messages.`
    )
    .optional()
    .default([]),
  context: assistantContextSchema.optional(),
});
