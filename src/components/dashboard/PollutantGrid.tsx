import { Wind, Sun, Gauge } from "lucide-react";
import type { PollutantReading } from "@/types/air-quality";

interface PollutantGridProps {
  pollutants: PollutantReading[];
}

function getPollutantIcon(key: PollutantReading["key"]) {
  if (key === "uv_index") {
    return Sun;
  }
  if (key === "pm2_5" || key === "pm10") {
    return Wind;
  }
  return Gauge;
}

function formatPollutantValue(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "Unavailable";
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function PollutantGrid({ pollutants }: PollutantGridProps) {
  return (
    <section aria-label="Pollutant breakdown">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Current Pollutants &amp; UV
        </h2>
        <span className="text-xs text-slate-500">
          Current air-quality estimates
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {pollutants.map((pollutant) => {
          const Icon = getPollutantIcon(pollutant.key);
          const isAvailable = pollutant.value !== null;

          return (
            <article
              key={pollutant.key}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                    {pollutant.shortLabel}
                  </p>
                  <h3 className="mt-0.5 text-sm font-medium text-slate-200">
                    {pollutant.label}
                  </h3>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2 text-slate-400">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span
                  className={`text-2xl font-semibold tracking-tight ${
                    isAvailable ? "text-slate-50" : "text-slate-500 text-base"
                  }`}
                >
                  {formatPollutantValue(pollutant.value)}
                </span>
                {isAvailable ? (
                  <span className="text-xs text-slate-400">
                    {pollutant.unit}
                  </span>
                ) : null}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {pollutant.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
