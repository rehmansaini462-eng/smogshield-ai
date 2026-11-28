export interface GeocodingLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  countryCode: string;
  admin1?: string;
  timezone?: string;
}

export type AqiCategoryId =
  | "good"
  | "moderate"
  | "sensitive"
  | "unhealthy"
  | "very-unhealthy"
  | "hazardous"
  | "unavailable";

export interface AqiCategoryInfo {
  id: AqiCategoryId;
  label: string;
  rangeLabel: string;
  description: string;
  healthGuidance: string;
}

export type PollutantKey =
  | "pm2_5"
  | "pm10"
  | "carbon_monoxide"
  | "nitrogen_dioxide"
  | "sulphur_dioxide"
  | "ozone"
  | "uv_index";

export interface PollutantReading {
  key: PollutantKey;
  label: string;
  shortLabel: string;
  value: number | null;
  unit: string;
  description: string;
}

export interface AirQualityData {
  latitude: number;
  longitude: number;
  timezone: string;
  updatedAt: string | null;
  usAqi: number | null;
  europeanAqi: number | null;
  category: AqiCategoryInfo;
  pollutants: PollutantReading[];
  source: "Open-Meteo";
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
  };
}
