"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useOptionalAirQualityContext } from "@/components/shared/AirQualityContext";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { ForecastChart } from "@/components/tools/ForecastChart";
import { HourlyForecastTable } from "@/components/tools/HourlyForecastTable";
import { ActivityPlannerControls } from "@/components/tools/ActivityPlannerControls";
import { ActivityRecommendationCard } from "@/components/tools/ActivityRecommendationCard";
import { evaluateActivityWindows } from "@/lib/air-quality/planner";
import type {
  ActivityPlanInput,
  ActivityWindowRecommendation,
  ForecastData,
  GeocodingLocation,
} from "@/types/air-quality";

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

function ToolsSkeleton() {
  return (
    <div
      aria-label="Loading forecast data"
      aria-busy="true"
      role="status"
      className="space-y-6"
    >
      {[80, 48, 64].map((h) => (
        <div
          key={h}
          className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/70"
          style={{ height: `${h}px` }}
        />
      ))}
      <div className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-4 h-4 w-32 rounded bg-slate-800" />
        <div className="flex gap-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-14 flex-1 rounded-lg bg-slate-800" />
          ))}
        </div>
      </div>
    </div>
  );
}

const DEFAULT_PLAN_INPUT: ActivityPlanInput = {
  profile: "general",
  activity: "light",
  durationHours: 1,
};

function useForecast(location: GeocodingLocation | null) {
  const [forecastData, setForecastData] = useState<ForecastData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [freshTick, setFreshTick] = useState(0);
  const [refreshCooldown, setRefreshCooldown] = useState(0);

  useEffect(() => {
    if (refreshCooldown <= 0) return;
    const timer = setInterval(() => {
      setRefreshCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [refreshCooldown]);

  const [prevLocKey, setPrevLocKey] = useState<string | null>(
    location ? `${location.latitude},${location.longitude}` : null
  );
  const currentLocKey = location
    ? `${location.latitude},${location.longitude}`
    : null;

  if (currentLocKey !== prevLocKey) {
    setPrevLocKey(currentLocKey);
    setFreshTick(0);
    setRefreshCooldown(0);
    setIsRefreshing(false);
  }

  useEffect(() => {
    if (!location) return;

    const loc = location;
    const controller = new AbortController();
    const isFresh = freshTick > 0;

    async function load() {
      if (!isFresh) {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const params = new URLSearchParams({
          latitude: String(loc.latitude),
          longitude: String(loc.longitude),
        });
        if (isFresh) params.set("fresh", "1");

        const response = await fetch(
          `/api/air-quality/forecast?${params.toString()}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        const payload = (await response.json()) as {
          data?: ForecastData;
          error?: { message?: string };
        };

        if (controller.signal.aborted) return;

        if (!response.ok || !payload.data) {
          setErrorMessage(
            payload.error?.message ??
              "Unable to retrieve forecast data for this location."
          );
          return;
        }

        setForecastData(payload.data);
        if (isFresh) {
          setRefreshCooldown(30);
        }
      } catch (err) {
        if (controller.signal.aborted || isAbortError(err)) return;
        setErrorMessage("Network error while loading forecast. Please retry.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [location, freshTick]);

  function refresh() {
    if (isLoading || isRefreshing || refreshCooldown > 0) return;
    if (forecastData !== null) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setFreshTick((n) => n + 1);
  }

  return {
    forecastData,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh,
    refreshCooldown,
  };
}

export default function ToolsPage() {
  const sharedCtx = useOptionalAirQualityContext();
  const selectedLocation = sharedCtx?.selectedLocation ?? null;

  const {
    forecastData,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh,
    refreshCooldown,
  } = useForecast(selectedLocation);

  const [planInput, setPlanInput] = useState<ActivityPlanInput>(DEFAULT_PLAN_INPUT);

  const locationLabel = selectedLocation
    ? [selectedLocation.name, selectedLocation.admin1, selectedLocation.country]
        .filter(Boolean)
        .join(", ")
    : null;

  const recommendation: ActivityWindowRecommendation | null =
    forecastData && forecastData.hourly.length > 0
      ? evaluateActivityWindows(forecastData.hourly, planInput)
      : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Forecast &amp; Activity Planner
        </h1>
        {locationLabel ? (
          <p className="mt-1 text-sm text-slate-400">
            24-hour air quality forecast for{" "}
            <span className="font-medium text-slate-300">{locationLabel}</span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-slate-400">
            Select a city on the Dashboard to load a local forecast.
          </p>
        )}
      </div>

      {/* No location selected */}
      {!selectedLocation ? (
        <StatusBanner
          title="No location selected"
          message="Use the Dashboard to pick a city first. The forecast and planner will then load automatically."
        />
      ) : isLoading ? (
        <ToolsSkeleton />
      ) : errorMessage ? (
        <StatusBanner
          title="Forecast unavailable"
          message={errorMessage}
          onRetry={refresh}
          retryLabel="Retry forecast"
        />
      ) : forecastData ? (
        <div className="flex flex-col gap-6">
          {/* Refresh button */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={refresh}
              disabled={isLoading || isRefreshing || refreshCooldown > 0}
              aria-label="Refresh forecast"
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-all duration-200 hover:border-cyan-500/40 hover:bg-slate-800 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060913]"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing || isLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isRefreshing || isLoading
                ? "Refreshing..."
                : refreshCooldown > 0
                ? `Refresh (${refreshCooldown}s)`
                : "Refresh"}
            </button>
          </div>

          {/* AQI Trend Chart */}
          <ForecastChart hourly={forecastData.hourly} />

          {/* Activity Planner Controls */}
          <ActivityPlannerControls value={planInput} onChange={setPlanInput} />

          {/* Recommendation */}
          {recommendation ? (
            <ActivityRecommendationCard recommendation={recommendation} />
          ) : null}

          {/* Hourly Table */}
          <HourlyForecastTable hourly={forecastData.hourly} />

          {/* Footer */}
          <footer className="mt-auto border-t border-slate-800/80 pt-5 text-xs text-slate-500">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <p>
                Forecast data provided by{" "}
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-teal-400 hover:underline"
                >
                  Open-Meteo
                </a>
                . Forecasts are model estimates — not official government
                readings.
              </p>
              <p>SmogShield AI · Forecast &amp; Activity Planner</p>
            </div>
          </footer>
        </div>
      ) : null}
    </div>
  );
}
