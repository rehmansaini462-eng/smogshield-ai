"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isAbortError } from "@/lib/air-quality/errors";
import { safeParseJsonResponse } from "@/lib/air-quality/client-parse";
import type { AirQualityData, GeocodingLocation } from "@/types/air-quality";

export const DEFAULT_LOCATION: GeocodingLocation = {
  id: 1270647,
  name: "Gurdaspur",
  admin1: "Punjab",
  country: "India",
  countryCode: "IN",
  latitude: 32.03933,
  longitude: 75.40318,
  timezone: "Asia/Kolkata",
};

export interface AirQualitySessionValue {
  selectedLocation: GeocodingLocation;
  isDefaultLocation: boolean;
  airQuality: AirQualityData | null;
  lastFetchedAt: Date | null;
  isLoading: boolean;
  isRefreshing: boolean;
  refreshCooldown: number;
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
  const [refreshCooldown, setRefreshCooldown] = useState(0);

  useEffect(() => {
    if (refreshCooldown <= 0) return;
    const timer = setInterval(() => {
      setRefreshCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [refreshCooldown]);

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
        const payload = await safeParseJsonResponse<{
          data?: AirQualityData;
          error?: { message?: string };
        }>(response);

        if (controller.signal.aborted) {
          return;
        }

        if (!response.ok || !payload?.data) {
          setErrorMessage(
            payload?.error?.message ??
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
        if (isManualRefresh) {
          setRefreshCooldown(30);
        }
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) {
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

  // Track current state in refs to keep refresh callback reference permanently stable
  const stateRef = useRef({ isLoading, isRefreshing, refreshCooldown, airQuality });
  useEffect(() => {
    stateRef.current = { isLoading, isRefreshing, refreshCooldown, airQuality };
  }, [isLoading, isRefreshing, refreshCooldown, airQuality]);

  const selectLocation = useCallback((location: GeocodingLocation) => {
    setSelectedLocation(location);
    setIsDefaultLocation(false);
    setAirQuality(null);
    setLastFetchedAt(null);
    setIsLoading(true);
    setIsRefreshing(false);
    setErrorMessage(null);
    setRefreshTick(0);
    setRefreshCooldown(0);
  }, []);

  const refresh = useCallback(() => {
    const { isLoading: loading, isRefreshing: refreshing, refreshCooldown: cooldown, airQuality: currentAqi } = stateRef.current;
    if (loading || refreshing || cooldown > 0) {
      return;
    }

    if (currentAqi !== null) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);
    setRefreshTick((prev) => prev + 1);
  }, []);

  return {
    selectedLocation,
    isDefaultLocation,
    airQuality,
    lastFetchedAt,
    isLoading,
    isRefreshing,
    refreshCooldown,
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
