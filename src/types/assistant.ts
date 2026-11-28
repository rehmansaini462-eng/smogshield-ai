import type { AirQualityData } from "./air-quality";

export type ChatRole = "user" | "assistant";

export interface ChatMessageItem {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
}

export interface AssistantAirQualityContext {
  location?: {
    name: string;
    admin1?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  };
  airQuality?: AirQualityData | null;
}

export interface AssistantRequestPayload {
  message: string;
  history?: Array<{
    role: ChatRole;
    content: string;
  }>;
  context?: AssistantAirQualityContext;
}

export interface AssistantResponsePayload {
  reply: string;
  model: string;
  timestamp: string;
}
