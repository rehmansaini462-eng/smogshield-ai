import { Clock, HeartPulse, RefreshCw } from "lucide-react";
import type {
  AirQualityData,
  AqiCategoryId,
  GeocodingLocation,
} from "@/types/air-quality";

interface AqiHeroCardProps {
  location: GeocodingLocation;
  isDefaultLocation: boolean;
  data: AirQualityData;
  lastFetchedAt: Date | null;
  isRefreshing: boolean;
  isLoading?: boolean;
  refreshCooldown?: number;
  onRefresh: () => void;
}

const CATEGORY_STYLES: Record<
  AqiCategoryId,
  {
    badge: string;
    bar: string;
    number: string;
    border: string;
  }
> = {
  good: {
    badge: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    bar: "bg-emerald-500",
    number: "text-emerald-400",
    border: "border-emerald-500/25",
  },
  moderate: {
    badge: "border-amber-400/30 bg-amber-400/15 text-amber-200",
    bar: "bg-amber-400",
    number: "text-amber-300",
    border: "border-amber-400/25",
  },
  sensitive: {
    badge: "border-orange-500/30 bg-orange-500/15 text-orange-300",
    bar: "bg-orange-500",
    number: "text-orange-400",
    border: "border-orange-500/25",
  },
  unhealthy: {
    badge: "border-rose-500/30 bg-rose-500/15 text-rose-300",
    bar: "bg-rose-500",
    number: "text-rose-400",
    border: "border-rose-500/25",
  },
  "very-unhealthy": {
    badge: "border-purple-500/30 bg-purple-500/15 text-purple-300",
    bar: "bg-purple-500",
    number: "text-purple-400",
    border: "border-purple-500/25",
  },
  hazardous: {
    badge: "border-red-600/40 bg-red-600/20 text-red-200",
    bar: "bg-red-600",
    number: "text-red-400",
    border: "border-red-600/35",
  },
  unavailable: {
    badge: "border-slate-700 bg-slate-800 text-slate-300",
    bar: "bg-slate-600",
    number: "text-slate-400",
    border: "border-slate-800",
  },
};

export function formatLocationHeading(location: GeocodingLocation): string {
  const parts = [location.name, location.admin1, location.country];
  const uniqueParts: string[] = [];

  for (const rawPart of parts) {
    const trimmed = rawPart?.trim();
    if (!trimmed) {
      continue;
    }
    const alreadyIncluded = uniqueParts.some(
      (existing) => existing.toLowerCase() === trimmed.toLowerCase()
    );
    if (!alreadyIncluded) {
      uniqueParts.push(trimmed);
    }
  }

  return uniqueParts.join(", ");
}

function computeBarPercent(usAqi: number | null, categoryId: AqiCategoryId) {
  if (usAqi === null || categoryId === "unavailable") {
    return 0;
  }
  const clamped = Math.max(0, Math.min(500, usAqi));
  return Math.max(4, Math.round((clamped / 500) * 100));
}

export function AqiHeroCard({
  location,
  isDefaultLocation,
  data,
  lastFetchedAt,
  isRefreshing,
  isLoading = false,
  refreshCooldown = 0,
  onRefresh,
}: AqiHeroCardProps) {
  const styles = CATEGORY_STYLES[data.category.id];
  const hasValidAqi =
    data.usAqi !== null && data.category.id !== "unavailable";
  const barPercent = computeBarPercent(data.usAqi, data.category.id);

  return (
    <section
      aria-label="Current Air Quality Index"
      className={`rounded-2xl border bg-slate-900/75 p-5 sm:p-6 ${styles.border}`}
    >
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
              {formatLocationHeading(location)}
            </h1>
            {isDefaultLocation ? (
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                Default location
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Coordinates: {data.latitude.toFixed(2)}, {data.longitude.toFixed(2)}{" "}
            · Timezone: {data.timezone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-col gap-0.5 text-xs text-slate-400 sm:items-end">
            <div className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {data.updatedAt
                  ? `Observation: ${data.updatedAt.replace("T", " ")}`
                  : "Observation time unavailable"}
              </span>
            </div>
            {lastFetchedAt ? (
              <span className="text-[11px] text-slate-500">
                Last fetched: {lastFetchedAt.toLocaleTimeString()}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing || isLoading || refreshCooldown > 0}
            aria-label="Refresh air quality data"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>
              {isRefreshing
                ? "Refreshing..."
                : refreshCooldown > 0
                ? `Refresh (${refreshCooldown}s)`
                : "Refresh"}
            </span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            US Air Quality Index (AQI)
          </p>
          <div className="mt-2 flex items-baseline gap-4">
            <span
              data-testid="us-aqi-value"
              className={`text-5xl font-bold tracking-tight sm:text-6xl ${styles.number}`}
            >
              {hasValidAqi ? Math.round(data.usAqi as number) : "Unavailable"}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${styles.badge}`}
            >
              {data.category.label}
              {data.category.rangeLabel !== "N/A"
                ? ` (${data.category.rangeLabel})`
                : ""}
            </span>
          </div>

          <div
            aria-hidden="true"
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${styles.bar}`}
              style={{ width: `${barPercent}%` }}
            />
          </div>

          <div className="mt-2 flex justify-between text-[11px] text-slate-500">
            <span>0 Good</span>
            <span>150</span>
            <span>300</span>
            <span>500 Hazardous</span>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            European AQI:{" "}
            <span className="font-medium text-slate-200">
              {data.europeanAqi !== null
                ? Math.round(data.europeanAqi)
                : "Unavailable"}
            </span>
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800/90 bg-slate-950/60 p-4 lg:col-span-7">
          <p className="text-sm leading-relaxed text-slate-200">
            {data.category.description}
          </p>
          <div className="flex items-start gap-2.5 border-t border-slate-800/80 pt-3">
            <HeartPulse
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                Health Guidance
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                {data.category.healthGuidance}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
