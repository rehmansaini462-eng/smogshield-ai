"use client";

import { classifyUsAqi } from "@/lib/air-quality/aqi";
import type { HourlyForecastPoint } from "@/types/air-quality";

const AQI_BADGE_COLOURS: Record<string, string> = {
  good: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  moderate: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  sensitive: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  unhealthy: "bg-red-500/20 text-red-300 border-red-500/30",
  "very-unhealthy": "bg-purple-500/20 text-purple-300 border-purple-500/30",
  hazardous: "bg-rose-900/40 text-rose-300 border-rose-700/50",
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
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
      aria-label="Hourly forecast table"
    >
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-slate-400">
        Hourly Detail
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">
              <th className="pb-2 pr-4 font-medium">Time</th>
              <th className="pb-2 pr-4 font-medium">US AQI</th>
              <th className="pb-2 pr-4 font-medium">PM2.5 μg/m³</th>
              <th className="pb-2 pr-4 font-medium">PM10 μg/m³</th>
              <th className="pb-2 pr-4 font-medium">Ozone μg/m³</th>
              <th className="pb-2 font-medium">UV Index</th>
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
                  className="border-b border-slate-800/60 last:border-0 hover:bg-slate-800/30"
                >
                  <td className="py-2 pr-4 font-medium text-slate-300">
                    {formatHour(point.time)}
                  </td>
                  <td className="py-2 pr-4">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${badgeClass}`}
                      aria-label={`US AQI ${point.usAqi ?? "unavailable"}, ${category.label}`}
                    >
                      {point.usAqi !== null ? point.usAqi : "—"}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-slate-300">{fmt(point.pm2_5)}</td>
                  <td className="py-2 pr-4 text-slate-300">{fmt(point.pm10)}</td>
                  <td className="py-2 pr-4 text-slate-300">{fmt(point.ozone, 0)}</td>
                  <td className="py-2 text-slate-300">{fmt(point.uvIndex)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
