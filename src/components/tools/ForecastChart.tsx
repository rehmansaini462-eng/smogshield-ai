"use client";

import { classifyUsAqi } from "@/lib/air-quality/aqi";
import type { HourlyForecastPoint } from "@/types/air-quality";

const AQI_CATEGORY_COLOURS: Record<string, string> = {
  good: "bg-emerald-500",
  moderate: "bg-yellow-400",
  sensitive: "bg-orange-400",
  unhealthy: "bg-red-500",
  "very-unhealthy": "bg-purple-500",
  hazardous: "bg-rose-900",
  unavailable: "bg-slate-700",
};

function formatHour(isoTime: string): string {
  const hourStr = isoTime.slice(11, 13);
  const hour = parseInt(hourStr, 10);
  if (isNaN(hour)) return isoTime.slice(11, 16);
  if (hour === 0) return "12am";
  if (hour < 12) return `${hour}am`;
  if (hour === 12) return "12pm";
  return `${hour - 12}pm`;
}

interface ForecastChartProps {
  hourly: HourlyForecastPoint[];
}

export function ForecastChart({ hourly }: ForecastChartProps) {
  const maxAqi = hourly.reduce((m, p) => {
    if (p.usAqi !== null && p.usAqi > m) return p.usAqi;
    return m;
  }, 50);
  const scale = Math.max(maxAqi, 50);

  return (
    <div
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
      aria-label="24-hour US AQI forecast chart"
    >
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-slate-400">
        24-Hour US AQI Forecast
      </h2>

      {/* Chart bars */}
      <div
        className="flex items-end gap-0.5 overflow-x-auto pb-1"
        role="list"
        aria-label="Hourly AQI bars"
      >
        {hourly.map((point) => {
          const category = classifyUsAqi(point.usAqi);
          const colourClass =
            AQI_CATEGORY_COLOURS[category.id] ?? "bg-slate-700";
          const heightPct =
            point.usAqi !== null
              ? Math.max(4, Math.round((point.usAqi / scale) * 100))
              : 8;
          const label =
            point.usAqi !== null
              ? `${formatHour(point.time)}: US AQI ${point.usAqi} — ${category.label}`
              : `${formatHour(point.time)}: US AQI unavailable`;

          return (
            <div
              key={point.time}
              role="listitem"
              aria-label={label}
              className="group relative flex min-w-[20px] flex-1 flex-col items-center"
            >
              {/* Bar */}
              <div className="flex w-full flex-col-reverse" style={{ height: "80px" }}>
                <div
                  className={`w-full rounded-t transition-all ${colourClass} ${
                    point.usAqi === null ? "opacity-30" : ""
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>

              {/* Tooltip */}
              <span
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-800 px-2 py-1 text-[10px] text-slate-200 group-hover:block"
                aria-hidden="true"
              >
                {label}
              </span>

              {/* Hour label — show every 4th */}
              {hourly.indexOf(point) % 4 === 0 ? (
                <span className="mt-1 text-[9px] text-slate-500" aria-hidden="true">
                  {formatHour(point.time)}
                </span>
              ) : (
                <span className="mt-1 text-[9px] text-transparent select-none" aria-hidden="true">
                  &nbsp;
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3">
        {[
          { id: "good", label: "Good (0–50)" },
          { id: "moderate", label: "Moderate (51–100)" },
          { id: "sensitive", label: "Sensitive (101–150)" },
          { id: "unhealthy", label: "Unhealthy (151–200)" },
          { id: "very-unhealthy", label: "Very Unhealthy (201–300)" },
          { id: "hazardous", label: "Hazardous (301–500)" },
        ].map(({ id, label }) => (
          <span key={id} className="flex items-center gap-1.5 text-xs text-slate-400">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-sm ${AQI_CATEGORY_COLOURS[id]}`}
              aria-hidden="true"
            />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-xs text-slate-400">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-700 opacity-30"
            aria-hidden="true"
          />
          Data unavailable
        </span>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Source: Open-Meteo · Hourly US AQI forecast. Values are model estimates
        and may differ from ground-level measurements.
      </p>
    </div>
  );
}
