import { memo } from "react";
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

export const PollutantGrid = memo(function PollutantGrid({
  pollutants,
}: PollutantGridProps) {
  return (
    <section aria-label="Pollutant breakdown">
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
          Current Pollutants &amp; UV
        </h2>
        <span className="text-xs text-slate-400">
          Current air-quality estimates
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {pollutants.map((pollutant) => {
          const Icon = getPollutantIcon(pollutant.key);
          const isAvailable = pollutant.value !== null;
          const isUv = pollutant.key === "uv_index";

          return (
            <article
              key={pollutant.key}
              className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0b1120]/70 p-4 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.2)] transition-all duration-200 hover:border-cyan-500/30 hover:bg-[#0f172a]/80 hover:shadow-[0_8px_32px_rgba(6,182,212,0.08)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p
                    className={`text-xs font-bold uppercase tracking-wider transition-colors ${
                      isUv
                        ? "text-amber-400 group-hover:text-amber-300"
                        : "text-cyan-400 group-hover:text-cyan-300"
                    }`}
                  >
                    {pollutant.shortLabel}
                  </p>
                  <h3 className="mt-0.5 text-sm font-medium text-slate-200 line-clamp-1">
                    {pollutant.label}
                  </h3>
                </div>
                <div
                  className={`rounded-xl border border-white/[0.06] bg-slate-950/60 p-2 shadow-inner transition-colors ${
                    isUv
                      ? "text-amber-400 group-hover:border-amber-500/30"
                      : "text-cyan-400 group-hover:border-cyan-500/30"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span
                  className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                    isAvailable ? "text-white" : "text-slate-500 text-base"
                  }`}
                >
                  {formatPollutantValue(pollutant.value)}
                </span>
                {isAvailable ? (
                  <span className="font-sans text-xs text-slate-400">
                    {pollutant.unit}
                  </span>
                ) : null}
              </div>

              <p className="mt-2.5 border-t border-white/[0.04] pt-2 text-xs leading-relaxed text-slate-400">
                {pollutant.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
});
