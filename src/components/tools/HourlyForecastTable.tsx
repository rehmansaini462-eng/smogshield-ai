"use client";

import { classifyUsAqi } from "@/lib/air-quality/aqi";
import type { HourlyForecastPoint } from "@/types/air-quality";

const AQI_BADGE_COLOURS: Record<string, string> = {
  good: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  moderate: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  sensitive: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  unhealthy: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  "very-unhealthy": "bg-purple-500/15 text-purple-300 border-purple-500/30",
  hazardous: "bg-red-600/20 text-red-200 border-red-600/35",
  unavailable: "bg-slate-800 text-slate-400 border-slate-700",
};

function formatHour(isoTime: string): string {
  const hourStr = isoTime.slice(11, 13);
  const hour = parseInt(hourStr, 10);
  if (isNaN(hour)) return isoTime.slice(11, 16);
  const suffix = hour < 12 ? "am" : "pm";
  const h = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${h}${suffix}`;
}

function fmt(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toFixed(decimals);
}

interface HourlyForecastTableProps {
  hourly: HourlyForecastPoint[];
}

export function HourlyForecastTable({ hourly }: HourlyForecastTableProps) {
  return (
    <div
      className="rounded-2xl border border-white/[0.08] bg-[#0b1120]/75 p-5 sm:p-6 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.25)]"
      aria-label="Hourly forecast table"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
          Hourly Detail
        </h2>
        <span className="font-mono text-xs text-slate-400">
          24 forecast points
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[500px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/[0.08] text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
              <th className="pb-3 pr-4">Time</th>
              <th className="pb-3 pr-4">US AQI</th>
              <th className="pb-3 pr-4">PM2.5 μg/m³</th>
              <th className="pb-3 pr-4">PM10 μg/m³</th>
              <th className="pb-3 pr-4">Ozone μg/m³</th>
              <th className="pb-3">UV Index</th>
            </tr>
          </thead>
          <tbody>
            {hourly.map((point) => {
              const category = classifyUsAqi(point.usAqi);
              const badgeClass =
                AQI_BADGE_COLOURS[category.id] ?? AQI_BADGE_COLOURS.unavailable;

              return (
                <tr
                  key={point.time}
                  className="border-b border-white/[0.04] last:border-0 transition-colors hover:bg-white/[0.03]"
                >
                  <td className="py-2.5 pr-4 font-mono font-medium text-slate-300">
                    {formatHour(point.time)}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums backdrop-blur-md ${badgeClass}`}
                      aria-label={`US AQI ${point.usAqi ?? "unavailable"}, ${category.label}`}
                    >
                      {point.usAqi !== null ? point.usAqi : "—"}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-slate-300 tabular-nums">
                    {fmt(point.pm2_5)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-slate-300 tabular-nums">
                    {fmt(point.pm10)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-slate-300 tabular-nums">
                    {fmt(point.ozone, 0)}
                  </td>
                  <td className="py-2.5 font-mono text-slate-300 tabular-nums">
                    {fmt(point.uvIndex)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
