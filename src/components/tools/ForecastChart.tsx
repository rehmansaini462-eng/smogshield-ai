"use client";

import { classifyUsAqi } from "@/lib/air-quality/aqi";
import type { HourlyForecastPoint } from "@/types/air-quality";

const AQI_CATEGORY_COLOURS: Record<string, string> = {
  good: "bg-gradient-to-t from-emerald-600 to-emerald-400",
  moderate: "bg-gradient-to-t from-amber-600 to-amber-400",
  sensitive: "bg-gradient-to-t from-orange-600 to-orange-400",
  unhealthy: "bg-gradient-to-t from-rose-700 to-rose-500",
  "very-unhealthy": "bg-gradient-to-t from-purple-700 to-purple-500",
  hazardous: "bg-gradient-to-t from-red-800 to-red-600",
  unavailable: "bg-slate-700",
};

const AQI_LEGEND_DOTS: Record<string, string> = {
  good: "bg-emerald-400",
  moderate: "bg-amber-400",
  sensitive: "bg-orange-400",
  unhealthy: "bg-rose-500",
  "very-unhealthy": "bg-purple-400",
  hazardous: "bg-red-500",
  unavailable: "bg-slate-600",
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
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1120]/75 p-5 sm:p-6 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.25)]"
      aria-label="24-hour US AQI forecast chart"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
          24-Hour US AQI Forecast
        </h2>
        <span className="font-mono text-xs text-slate-400">
          Scale peak: {scale} AQI
        </span>
      </div>

      {/* Chart bars area */}
      <div
        className="flex items-end gap-1 overflow-x-auto pb-2 pt-4"
        role="list"
        aria-label="Hourly AQI bars"
      >
        {hourly.map((point) => {
          const category = classifyUsAqi(point.usAqi);
          const colourClass =
            AQI_CATEGORY_COLOURS[category.id] ?? "bg-slate-700";
          const heightPct =
            point.usAqi !== null
              ? Math.max(6, Math.round((point.usAqi / scale) * 100))
              : 8;
          const label =
            point.usAqi !== null
              ? `${formatHour(point.time)}: US AQI ${point.usAqi} — ${category.label}`
              : `${formatHour(point.time)}: US AQI unavailable`;

          return (
            <div
              key={point.time}
              role="listitem"
              tabIndex={0}
              aria-label={label}
              className="group relative flex min-w-[24px] flex-1 flex-col items-center rounded-t-md focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
            >
              {/* Bar track and bar */}
              <div className="flex w-full flex-col-reverse rounded-t-md bg-white/[0.02]" style={{ height: "96px" }}>
                <div
                  className={`w-full rounded-t-md transition-all duration-300 shadow-sm ${colourClass} ${
                    point.usAqi === null
                      ? "opacity-30"
                      : "group-hover:brightness-110 group-focus-visible:brightness-110"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>

              {/* Tooltip */}
              <span
                className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#0b1120]/95 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-100 shadow-2xl backdrop-blur-md group-hover:block group-focus-visible:block"
                aria-hidden="true"
              >
                {label}
              </span>

              {/* Hour label — show every 4th */}
              {hourly.indexOf(point) % 4 === 0 ? (
                <span className="mt-1.5 font-mono text-[10px] text-slate-400" aria-hidden="true">
                  {formatHour(point.time)}
                </span>
              ) : (
                <span className="mt-1.5 text-[10px] text-transparent select-none" aria-hidden="true">
                  &nbsp;
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3 border-t border-white/[0.04] pt-3.5">
        {[
          { id: "good", label: "Good (0–50)" },
          { id: "moderate", label: "Moderate (51–100)" },
          { id: "sensitive", label: "Sensitive (101–150)" },
          { id: "unhealthy", label: "Unhealthy (151–200)" },
          { id: "very-unhealthy", label: "Very Unhealthy (201–300)" },
          { id: "hazardous", label: "Hazardous (301–500)" },
        ].map(({ id, label }) => (
          <span key={id} className="flex items-center gap-1.5 text-xs text-slate-300">
            <span
              className={`inline-block h-2 w-2 rounded-full shadow-sm ${AQI_LEGEND_DOTS[id]}`}
              aria-hidden="true"
            />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-xs text-slate-400">
          <span
            className="inline-block h-2 w-2 rounded-full bg-slate-700 opacity-40"
            aria-hidden="true"
          />
          Data unavailable
        </span>
      </div>
    </div>
  );
}
