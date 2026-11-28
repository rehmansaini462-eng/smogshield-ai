import {
  openMeteoAirQualityResponseSchema,
  openMeteoHourlyForecastResponseSchema,
} from "@/lib/validation/air-quality";
import { classifyUsAqi } from "./aqi";
import { AirQualityServiceError, isAbortOrTimeoutError } from "./errors";
import type {
  AirQualityData,
  ForecastData,
  HourlyForecastPoint,
  PollutantReading,
} from "@/types/air-quality";

const DEFAULT_AIR_QUALITY_URL =
  "https://air-quality-api.open-meteo.com/v1/air-quality";
const REQUEST_TIMEOUT_MS = 8000;

const CURRENT_VARIABLES = [
  "us_aqi",
  "european_aqi",
  "pm2_5",
  "pm10",
  "carbon_monoxide",
  "nitrogen_dioxide",
  "sulphur_dioxide",
  "ozone",
  "uv_index",
].join(",");

export interface FetchAirQualityOptions {
  signal?: AbortSignal;
  bypassCache?: boolean;
}

export async function fetchCurrentAirQuality(
  latitude: number,
  longitude: number,
  options?: AbortSignal | FetchAirQualityOptions
): Promise<AirQualityData> {
  const signal =
    options instanceof AbortSignal ? options : options?.signal;
  const bypassCache =
    options instanceof AbortSignal ? false : (options?.bypassCache ?? false);

  const baseUrl =
    process.env.NEXT_PUBLIC_OPEN_METEO_AIR_QUALITY_URL ||
    DEFAULT_AIR_QUALITY_URL;

  const url = new URL(baseUrl);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("current", CURRENT_VARIABLES);

  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: "GET",
      signal: combinedSignal,
      ...(bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 120 } }),
    });
  } catch (error) {
    if (isAbortOrTimeoutError(error)) {
      throw new AirQualityServiceError(
        "AIR_QUALITY_TIMEOUT",
        "Air quality request timed out. Please try again.",
        504
      );
    }
    throw new AirQualityServiceError(
      "AIR_QUALITY_UNREACHABLE",
      "Unable to reach the air quality service right now.",
      502
    );
  }

  if (!response.ok) {
    throw new AirQualityServiceError(
      "AIR_QUALITY_UPSTREAM_ERROR",
      "The air quality service returned an unexpected response.",
      502
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new AirQualityServiceError(
      "AIR_QUALITY_INVALID_JSON",
      "Received malformed data from the air quality service.",
      502
    );
  }

  return parseAirQualityResponse(rawJson);
}

export function parseAirQualityResponse(rawJson: unknown): AirQualityData {
  const parsed = openMeteoAirQualityResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new AirQualityServiceError(
      "AIR_QUALITY_MALFORMED_RESPONSE",
      "Received unexpected data format from the air quality service.",
      502
    );
  }

  const data = parsed.data;
  if (!data.current) {
    throw new AirQualityServiceError(
      "CURRENT_DATA_UNAVAILABLE",
      "Current air-quality estimates are unavailable for this location.",
      502
    );
  }

  const current = data.current;
  const units = data.current_units ?? {};
  const usAqi = current.us_aqi ?? null;
  const europeanAqi = current.european_aqi ?? null;

  const pollutants: PollutantReading[] = [
    {
      key: "pm2_5",
      label: "Fine Particulate Matter",
      shortLabel: "PM2.5",
      value: current.pm2_5 ?? null,
      unit: units.pm2_5 ?? "μg/m³",
      description: "Inhalable particles ≤ 2.5 µm that penetrate deep into lungs.",
    },
    {
      key: "pm10",
      label: "Coarse Particulate Matter",
      shortLabel: "PM10",
      value: current.pm10 ?? null,
      unit: units.pm10 ?? "μg/m³",
      description: "Dust, pollen, and smoke particles ≤ 10 µm.",
    },
    {
      key: "carbon_monoxide",
      label: "Carbon Monoxide",
      shortLabel: "CO",
      value: current.carbon_monoxide ?? null,
      unit: units.carbon_monoxide ?? "μg/m³",
      description: "Colorless combustion gas from traffic and heating.",
    },
    {
      key: "nitrogen_dioxide",
      label: "Nitrogen Dioxide",
      shortLabel: "NO₂",
      value: current.nitrogen_dioxide ?? null,
      unit: units.nitrogen_dioxide ?? "μg/m³",
      description: "Traffic and industrial emission irritant affecting airways.",
    },
    {
      key: "sulphur_dioxide",
      label: "Sulphur Dioxide",
      shortLabel: "SO₂",
      value: current.sulphur_dioxide ?? null,
      unit: units.sulphur_dioxide ?? "μg/m³",
      description: "Gas from fossil fuel burning and industrial processes.",
    },
    {
      key: "ozone",
      label: "Ground-Level Ozone",
      shortLabel: "O₃",
      value: current.ozone ?? null,
      unit: units.ozone ?? "μg/m³",
      description: "Photochemical pollutant that triggers respiratory irritation.",
    },
    {
      key: "uv_index",
      label: "UV Index",
      shortLabel: "UV",
      value: current.uv_index ?? null,
      unit: units.uv_index || "Index",
      description: "Solar ultraviolet radiation intensity at ground level.",
    },
  ];

  return {
    latitude: data.latitude,
    longitude: data.longitude,
    timezone: data.timezone ?? "UTC",
    updatedAt: current.time ?? null,
    usAqi,
    europeanAqi,
    category: classifyUsAqi(usAqi),
    pollutants,
    source: "Open-Meteo",
  };
}

const HOURLY_FORECAST_VARIABLES = [
  "us_aqi",
  "pm2_5",
  "pm10",
  "ozone",
  "uv_index",
].join(",");

export async function fetchHourlyForecast(
  latitude: number,
  longitude: number,
  options?: AbortSignal | FetchAirQualityOptions
): Promise<ForecastData> {
  const signal =
    options instanceof AbortSignal ? options : options?.signal;
  const bypassCache =
    options instanceof AbortSignal ? false : (options?.bypassCache ?? false);

  const baseUrl =
    process.env.NEXT_PUBLIC_OPEN_METEO_AIR_QUALITY_URL ||
    DEFAULT_AIR_QUALITY_URL;

  const url = new URL(baseUrl);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_hours", "24");
  url.searchParams.set("hourly", HOURLY_FORECAST_VARIABLES);

  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: "GET",
      signal: combinedSignal,
      ...(bypassCache
        ? { cache: "no-store" as const }
        : { next: { revalidate: 300 } }),
    });
  } catch (error) {
    if (isAbortOrTimeoutError(error)) {
      throw new AirQualityServiceError(
        "FORECAST_TIMEOUT",
        "Air quality forecast request timed out. Please try again.",
        504
      );
    }
    throw new AirQualityServiceError(
      "FORECAST_UNREACHABLE",
      "Unable to reach the air quality forecast service right now.",
      502
    );
  }

  if (!response.ok) {
    throw new AirQualityServiceError(
      "FORECAST_UPSTREAM_ERROR",
      "The air quality forecast service returned an unexpected response.",
      502
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new AirQualityServiceError(
      "FORECAST_INVALID_JSON",
      "Received malformed data from the air quality forecast service.",
      502
    );
  }

  return parseHourlyForecastResponse(rawJson);
}

export function parseHourlyForecastResponse(rawJson: unknown): ForecastData {
  const parsed = openMeteoHourlyForecastResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new AirQualityServiceError(
      "FORECAST_MALFORMED_RESPONSE",
      "Received unexpected forecast format from the air quality service.",
      502
    );
  }

  const { latitude, longitude, timezone, hourly } = parsed.data;
  const points: HourlyForecastPoint[] = hourly.time.map((time, index) => ({
    time,
    usAqi: hourly.us_aqi?.[index] ?? null,
    pm2_5: hourly.pm2_5?.[index] ?? null,
    pm10: hourly.pm10?.[index] ?? null,
    ozone: hourly.ozone?.[index] ?? null,
    uvIndex: hourly.uv_index?.[index] ?? null,
  }));

  return {
    latitude,
    longitude,
    timezone: timezone ?? "UTC",
    hourly: points,
    source: "Open-Meteo",
  };
}
