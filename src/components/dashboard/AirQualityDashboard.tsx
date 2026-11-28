"use client";

import { LocationSearch } from "./LocationSearch";
import { AqiHeroCard } from "./AqiHeroCard";
import { PollutantGrid } from "./PollutantGrid";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { StatusBanner } from "@/components/shared/StatusBanner";
import {
  useAirQualityState,
  useOptionalAirQualityContext,
  type AirQualitySessionValue,
} from "@/components/shared/AirQualityContext";

function AirQualityDashboardView({
  session,
}: {
  session: AirQualitySessionValue;
}) {
  const {
    selectedLocation,
    isDefaultLocation,
    airQuality,
    lastFetchedAt,
    isLoading,
    isRefreshing,
    errorMessage,
    selectLocation,
    refresh,
  } = session;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <LocationSearch
        selectedLocation={selectedLocation}
        isDefaultLocation={isDefaultLocation}
        onSelectLocation={selectLocation}
      />

      {errorMessage ? (
        <StatusBanner
          title="Air quality data unavailable"
          message={errorMessage}
          onRetry={refresh}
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
            refreshCooldown={session.refreshCooldown}
            onRefresh={refresh}
          />
          <PollutantGrid pollutants={airQuality.pollutants} />
        </>
      ) : !errorMessage ? (
        <StatusBanner
          title="No air-quality data available"
          message="Select a city above or retry fetching current air-quality estimates."
          onRetry={refresh}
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

function StandaloneAirQualityDashboard() {
  const session = useAirQualityState();
  return <AirQualityDashboardView session={session} />;
}

export function AirQualityDashboard() {
  const sharedSession = useOptionalAirQualityContext();
  if (sharedSession) {
    return <AirQualityDashboardView session={sharedSession} />;
  }
  return <StandaloneAirQualityDashboard />;
}
