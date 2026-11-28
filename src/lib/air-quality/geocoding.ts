import { openMeteoGeocodingResponseSchema } from "@/lib/validation/air-quality";
import { AirQualityServiceError, isAbortOrTimeoutError } from "./errors";
import type { GeocodingLocation } from "@/types/air-quality";

const DEFAULT_GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const REQUEST_TIMEOUT_MS = 8000;

export async function searchCities(
  name: string,
  signal?: AbortSignal
): Promise<GeocodingLocation[]> {
  const baseUrl =
    process.env.NEXT_PUBLIC_OPEN_METEO_GEOCODING_URL || DEFAULT_GEOCODING_URL;

  const url = new URL(baseUrl);
  url.searchParams.set("name", name);
  url.searchParams.set("count", "8");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: "GET",
      signal: combinedSignal,
      next: { revalidate: 300 },
    });
  } catch (error) {
    if (isAbortOrTimeoutError(error)) {
      throw new AirQualityServiceError(
        "GEOCODING_TIMEOUT",
        "City search timed out. Please try again.",
        504
      );
    }
    throw new AirQualityServiceError(
      "GEOCODING_UNREACHABLE",
      "Unable to reach the geocoding service right now.",
      502
    );
  }

  if (!response.ok) {
    throw new AirQualityServiceError(
      "GEOCODING_UPSTREAM_ERROR",
      "The geocoding service returned an unexpected response.",
      502
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new AirQualityServiceError(
      "GEOCODING_INVALID_JSON",
      "Received malformed data from the geocoding service.",
      502
    );
  }

  return parseGeocodingResponse(rawJson);
}

export function parseGeocodingResponse(rawJson: unknown): GeocodingLocation[] {
  const parsed = openMeteoGeocodingResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new AirQualityServiceError(
      "GEOCODING_MALFORMED_RESPONSE",
      "Received unexpected data format from the geocoding service.",
      502
    );
  }

  const results = parsed.data.results ?? [];
  return results.map((item) => ({
    id: item.id,
    name: item.name,
    latitude: item.latitude,
    longitude: item.longitude,
    country: item.country ?? "Unknown",
    countryCode: item.country_code ?? "",
    admin1: item.admin1,
    timezone: item.timezone,
  }));
}
