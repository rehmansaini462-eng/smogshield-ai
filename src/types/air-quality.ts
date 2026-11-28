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

export type ActivityProfile = "general" | "sensitive";
export type ActivityIntensity = "light" | "vigorous";
export type ActivityDurationHours = 1 | 2 | 3;

export interface HourlyForecastPoint {
  time: string;
  usAqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  uvIndex: number | null;
}

export interface ForecastData {
  latitude: number;
  longitude: number;
  timezone: string;
  hourly: HourlyForecastPoint[];
  source: "Open-Meteo";
}

export interface ActivityPlanInput {
  profile: ActivityProfile;
  activity: ActivityIntensity;
  durationHours: ActivityDurationHours;
}

export type ActivityWindowSuitability =
  | "lower-exposure"
  | "moderate-caution"
  | "no-suitable-window";

export interface ActivityWindowEvaluation {
  startTime: string;
  endTime: string;
  durationHours: ActivityDurationHours;
  averageUsAqi: number;
  peakUsAqi: number;
  category: AqiCategoryInfo;
}

export interface ActivityWindowRecommendation {
  hasRecommendation: boolean;
  suitability: ActivityWindowSuitability;
  summary: string;
  thresholdMaxPeakAqi: number;
  recommendedWindow: ActivityWindowEvaluation | null;
  evaluatedWindowsCount: number;
}
