"use client";

import { CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import type { ActivityWindowRecommendation } from "@/types/air-quality";

const SUITABILITY_STYLES = {
  "lower-exposure": {
    icon: CheckCircle,
    iconClass: "text-emerald-400",
    borderClass: "border-emerald-500/30",
    bgClass: "bg-emerald-500/10",
    glowClass: "shadow-[0_8px_32px_rgba(16,185,129,0.08)]",
    headingClass: "text-emerald-300",
    label: "Lower-Exposure Window Found",
  },
  "moderate-caution": {
    icon: AlertTriangle,
    iconClass: "text-amber-400",
    borderClass: "border-amber-500/30",
    bgClass: "bg-amber-500/10",
    glowClass: "shadow-[0_8px_32px_rgba(245,158,11,0.08)]",
    headingClass: "text-amber-300",
    label: "Best Available Window — Moderate Caution",
  },
  "no-suitable-window": {
    icon: XCircle,
    iconClass: "text-rose-400",
    borderClass: "border-rose-500/30",
    bgClass: "bg-rose-500/10",
    glowClass: "shadow-[0_8px_32px_rgba(244,63,94,0.08)]",
    headingClass: "text-rose-300",
    label: "No Suitable Window Found",
  },
} as const;

function formatTimeRange(start: string, end: string): string {
  const fmt = (t: string) => {
    const hourStr = t.slice(11, 13);
    const hour = parseInt(hourStr, 10);
    if (isNaN(hour)) return t.slice(11, 16);
    const suffix = hour < 12 ? "am" : "pm";
    const h = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${h}${suffix}`;
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

interface ActivityRecommendationCardProps {
  recommendation: ActivityWindowRecommendation;
}

export function ActivityRecommendationCard({
  recommendation,
}: ActivityRecommendationCardProps) {
  const style = SUITABILITY_STYLES[recommendation.suitability];
  const Icon = style.icon;

  return (
    <div
      role="region"
      className={`rounded-2xl border p-5 sm:p-6 backdrop-blur-xl ${style.borderClass} ${style.bgClass} ${style.glowClass}`}
      aria-label="Activity window recommendation"
    >
      {/* Header */}
      <div className="flex items-start gap-3.5">
        <div className={`mt-0.5 rounded-xl border border-white/[0.08] bg-slate-950/60 p-2 shadow-inner ${style.iconClass}`}>
          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h2 className={`text-base font-semibold tracking-tight ${style.headingClass}`}>
            {style.label}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-200">
            {recommendation.summary}
          </p>
        </div>
      </div>

      {/* Window detail tiles */}
      {recommendation.recommendedWindow ? (
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/[0.06] bg-slate-950/50 p-3.5 backdrop-blur-md">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Window
            </dt>
            <dd className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
              {formatTimeRange(
                recommendation.recommendedWindow.startTime,
                recommendation.recommendedWindow.endTime
              )}
            </dd>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-slate-950/50 p-3.5 backdrop-blur-md">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Avg AQI
            </dt>
            <dd className="mt-1 font-mono text-sm font-bold text-cyan-300 tabular-nums">
              {recommendation.recommendedWindow.averageUsAqi}
            </dd>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-slate-950/50 p-3.5 backdrop-blur-md">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Peak AQI
            </dt>
            <dd className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
              {recommendation.recommendedWindow.peakUsAqi}
            </dd>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-slate-950/50 p-3.5 backdrop-blur-md">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Category
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-200">
              {recommendation.recommendedWindow.category.label}
            </dd>
          </div>
        </dl>
      ) : null}

      {/* Threshold note */}
      <p className="mt-4 text-xs text-slate-400">
        Conservative peak AQI threshold for this profile:{" "}
        <span className="font-mono font-medium text-cyan-300">
          ≤ {recommendation.thresholdMaxPeakAqi}
        </span>{" "}
        · Windows evaluated: <span className="font-mono text-slate-300">{recommendation.evaluatedWindowsCount}</span>
      </p>

      {/* Health disclaimer */}
      <p
        className="mt-3.5 rounded-xl border border-white/[0.06] bg-slate-950/40 px-3.5 py-2.5 text-xs text-slate-400 leading-relaxed"
        aria-label="Health disclaimer"
      >
        ⚠️ These are forecast-based planning heuristics, not clinically validated
        medical limits. Not medical advice. Always follow local public health
        advisories.
      </p>
    </div>
  );
}
