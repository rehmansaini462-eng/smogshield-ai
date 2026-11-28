"use client";

import { useEffect, useState } from "react";
import { LocationSearch } from "./LocationSearch";
import { AqiHeroCard } from "./AqiHeroCard";
import { PollutantGrid } from "./PollutantGrid";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { StatusBanner } from "@/components/shared/StatusBanner";
import type { AirQualityData, GeocodingLocation } from "@/types/air-quality";

const DEFAULT_LOCATION: GeocodingLocation = {
  id: 1172451,
  name: "Lahore",
  admin1: "Punjab",
  country: "Pakistan",
  countryCode: "PK",
  latitude: 31.5497,
  longitude: 74.3436,
};

export function AirQualityDashboard() {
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

  function handleSelectLocation(location: GeocodingLocation) {
    setSelectedLocation(location);
    setIsDefaultLocation(false);
    setAirQuality(null);
    setLastFetchedAt(null);
    setIsLoading(true);
    setIsRefreshing(false);
    setErrorMessage(null);
    setRefreshTick(0);
  }

  function handleRefresh() {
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <LocationSearch
        selectedLocation={selectedLocation}
        isDefaultLocation={isDefaultLocation}
        onSelectLocation={handleSelectLocation}
      />

      {errorMessage ? (
        <StatusBanner
          title="Air quality data unavailable"
          message={errorMessage}
          onRetry={handleRefresh}
        />
      ) : null}

      {isLoading ? (
        <DashboardSkeleton />
      ) : airQuality ? (
        <>
          <AqiHeroCard
            location={selectedLocation}
            isDefaultLocation={isDefaultLocation}
            data={airQuality}
            lastFetchedAt={lastFetchedAt}
            isRefreshing={isRefreshing}
            isLoading={isLoading}
            onRefresh={handleRefresh}
          />
          <PollutantGrid pollutants={airQuality.pollutants} />
        </>
      ) : !errorMessage ? (
        <StatusBanner
          title="No measurements available"
          message="Select a city above or retry fetching live air quality measurements."
          onRetry={handleRefresh}
        />
      ) : null}

      <footer className="mt-auto border-t border-slate-800/80 pt-5 text-xs text-slate-500">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <p>
            Air quality &amp; geocoding data provided by{" "}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-teal-400 hover:underline"
            >
              Open-Meteo
            </a>
            .
          </p>
          <p>SmogShield AI · Environmental Intelligence Dashboard</p>
        </div>
      </footer>
    </div>
  );
}
