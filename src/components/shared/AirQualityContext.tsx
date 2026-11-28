"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AirQualityData, GeocodingLocation } from "@/types/air-quality";

export const DEFAULT_LOCATION: GeocodingLocation = {
  id: 1172451,
  name: "Lahore",
  admin1: "Punjab",
  country: "Pakistan",
  countryCode: "PK",
  latitude: 31.5497,
  longitude: 74.3436,
};

export interface AirQualitySessionValue {
  selectedLocation: GeocodingLocation;
  isDefaultLocation: boolean;
  airQuality: AirQualityData | null;
  lastFetchedAt: Date | null;
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
  selectLocation: (location: GeocodingLocation) => void;
  refresh: () => void;
}

const AirQualityContext = createContext<AirQualitySessionValue | null>(null);

export function useAirQualityState(): AirQualitySessionValue {
  const [selectedLocation, setSelectedLocation] =
    useState<GeocodingLocation>(DEFAULT_LOCATION);
  const [isDefaultLocation, setIsDefaultLocation] = useState(true);
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const isManualRefresh = refreshTick > 0;

    async function fetchAirQuality() {
      try {
        const params = new URLSearchParams({
          latitude: String(selectedLocation.latitude),
          longitude: String(selectedLocation.longitude),
        });
        if (isManualRefresh) {
          params.set("fresh", "1");
        }

        const response = await fetch(`/api/air-quality?${params.toString()}`, {
          signal: controller.signal,
          ...(isManualRefresh ? { cache: "no-store" as const } : {}),
        });
        const payload = (await response.json()) as {
          data?: AirQualityData;
          error?: { message?: string };
        };

        if (controller.signal.aborted) {
          return;
        }

        if (!response.ok || !payload.data) {
          setErrorMessage(
            payload.error?.message ??
              "Unable to retrieve live air quality data for this location."
          );
          if (!isManualRefresh) {
            setAirQuality(null);
          }
          return;
        }

        setAirQuality(payload.data);
        setLastFetchedAt(new Date());
        setErrorMessage(null);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setErrorMessage(
          "Network error while loading air quality measurements."
        );
        if (!isManualRefresh) {
          setAirQuality(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void fetchAirQuality();
    return () => controller.abort();
  }, [selectedLocation, refreshTick]);

  function selectLocation(location: GeocodingLocation) {
    setSelectedLocation(location);
    setIsDefaultLocation(false);
    setAirQuality(null);
    setLastFetchedAt(null);
    setIsLoading(true);
    setIsRefreshing(false);
    setErrorMessage(null);
    setRefreshTick(0);
  }

  function refresh() {
    if (isLoading || isRefreshing) {
      return;
    }

    if (airQuality !== null) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);
    setRefreshTick((prev) => prev + 1);
  }

  return {
    selectedLocation,
    isDefaultLocation,
    airQuality,
    lastFetchedAt,
    isLoading,
    isRefreshing,
    errorMessage,
    selectLocation,
    refresh,
  };
}

export function AirQualityProvider({ children }: { children: ReactNode }) {
  const value = useAirQualityState();
  return (
    <AirQualityContext.Provider value={value}>
      {children}
    </AirQualityContext.Provider>
  );
}

export function useOptionalAirQualityContext(): AirQualitySessionValue | null {
  return useContext(AirQualityContext);
}
