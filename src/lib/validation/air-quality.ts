import { z } from "zod";

const numericCoordinate = (min: number, max: number, label: string) =>
  z
    .string({ message: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .transform((val, ctx) => {
      const parsed = Number(val);
      if (!Number.isFinite(parsed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must be a valid finite number.`,
        });
        return z.NEVER;
      }
      if (parsed < min || parsed > max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must be between ${min} and ${max}.`,
        });
        return z.NEVER;
      }
      return parsed;
    });

export const geocodingQuerySchema = z.object({
  name: z
    .string({ message: "City name is required." })
    .trim()
    .min(2, "Enter at least 2 characters to search for a city.")
    .max(100, "City query must be 100 characters or fewer."),
});

export const coordinatesQuerySchema = z.object({
  latitude: numericCoordinate(-90, 90, "Latitude"),
  longitude: numericCoordinate(-180, 180, "Longitude"),
});

export const openMeteoGeocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        country_code: z.string().optional(),
        admin1: z.string().optional(),
        timezone: z.string().optional(),
      })
    )
    .optional(),
});

const nullableFiniteNumber = z.number().finite().nullable().optional();

export const openMeteoAirQualityResponseSchema = z.object({
  latitude: z.number().finite(),
  longitude: z.number().finite(),
  timezone: z.string().optional(),
  current_units: z
    .object({
      us_aqi: z.string().optional(),
      european_aqi: z.string().optional(),
      pm2_5: z.string().optional(),
      pm10: z.string().optional(),
      carbon_monoxide: z.string().optional(),
      nitrogen_dioxide: z.string().optional(),
      sulphur_dioxide: z.string().optional(),
      ozone: z.string().optional(),
      uv_index: z.string().optional(),
    })
    .optional(),
  current: z
    .object({
      time: z.string().optional(),
      us_aqi: nullableFiniteNumber,
      european_aqi: nullableFiniteNumber,
      pm2_5: nullableFiniteNumber,
      pm10: nullableFiniteNumber,
      carbon_monoxide: nullableFiniteNumber,
      nitrogen_dioxide: nullableFiniteNumber,
      sulphur_dioxide: nullableFiniteNumber,
      ozone: nullableFiniteNumber,
      uv_index: nullableFiniteNumber,
    })
    .optional(),
});

const isoHourlyTimestampSchema = z
  .string()
  .refine(
    (value) =>
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) &&
      !Number.isNaN(Date.parse(value)),
    "Invalid hourly forecast timestamp."
  );

const nullableHourlyMetricArray = z.array(z.number().finite().nullable());

export const openMeteoHourlyForecastResponseSchema = z
  .object({
    latitude: z.number().finite(),
    longitude: z.number().finite(),
    timezone: z.string().optional(),
    hourly: z.object({
      time: z.array(isoHourlyTimestampSchema).min(1),
      us_aqi: nullableHourlyMetricArray.optional(),
      pm2_5: nullableHourlyMetricArray.optional(),
      pm10: nullableHourlyMetricArray.optional(),
      ozone: nullableHourlyMetricArray.optional(),
      uv_index: nullableHourlyMetricArray.optional(),
    }),
  })
  .superRefine((data, ctx) => {
    const expectedLength = data.hourly.time.length;
    const metricKeys = [
      "us_aqi",
      "pm2_5",
      "pm10",
      "ozone",
      "uv_index",
    ] as const;

    for (const key of metricKeys) {
      const arr = data.hourly[key];
      if (arr !== undefined && arr.length !== expectedLength) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Hourly ${key} array length (${arr.length}) does not match time array length (${expectedLength}).`,
        });
      }
    }
  });
