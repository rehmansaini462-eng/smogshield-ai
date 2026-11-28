"use client";

import { CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import type { ActivityWindowRecommendation } from "@/types/air-quality";

const SUITABILITY_STYLES = {
  "lower-exposure": {
    icon: CheckCircle,
    iconClass: "text-emerald-400",
    borderClass: "border-emerald-500/30",
    bgClass: "bg-emerald-500/5",
    headingClass: "text-emerald-300",
    label: "Lower-Exposure Window Found",
  },
  "moderate-caution": {
    icon: AlertTriangle,
    iconClass: "text-yellow-400",
    borderClass: "border-yellow-500/30",
    bgClass: "bg-yellow-500/5",
    headingClass: "text-yellow-300",
    label: "Best Available Window — Moderate Caution",
  },
  "no-suitable-window": {
    icon: XCircle,
    iconClass: "text-rose-400",
    borderClass: "border-rose-500/30",
    bgClass: "bg-rose-500/5",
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
      className={`rounded-xl border p-4 sm:p-5 ${style.borderClass} ${style.bgClass}`}
      aria-label="Activity window recommendation"
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <Icon
          className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconClass}`}
          aria-hidden="true"
        />
        <div className="flex-1">
          <h2 className={`text-sm font-semibold ${style.headingClass}`}>
            {style.label}
          </h2>
          <p className="mt-1 text-sm text-slate-300">{recommendation.summary}</p>
        </div>
      </div>

      {/* Window detail */}
      {recommendation.recommendedWindow ? (
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-700/60 bg-slate-800/50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Window
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-200">
              {formatTimeRange(
                recommendation.recommendedWindow.startTime,
                recommendation.recommendedWindow.endTime
              )}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-700/60 bg-slate-800/50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Avg AQI
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-200">
              {recommendation.recommendedWindow.averageUsAqi}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-700/60 bg-slate-800/50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Peak AQI
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-200">
              {recommendation.recommendedWindow.peakUsAqi}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-700/60 bg-slate-800/50 p-3">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Category
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-200">
              {recommendation.recommendedWindow.category.label}
            </dd>
          </div>
        </dl>
      ) : null}

      {/* Threshold note */}
      <p className="mt-4 text-xs text-slate-500">
        Conservative peak AQI threshold for this profile:{" "}
        <span className="font-medium text-slate-400">
          ≤ {recommendation.thresholdMaxPeakAqi}
        </span>{" "}
        · Windows evaluated: {recommendation.evaluatedWindowsCount}
      </p>

      {/* Health disclaimer */}
      <p
        className="mt-3 rounded-lg border border-slate-700/40 bg-slate-800/40 px-3 py-2 text-xs text-slate-400"
        aria-label="Health disclaimer"
      >
        ⚠️ These are forecast-based planning heuristics, not clinically validated
        medical limits. Not medical advice. Always follow local public health
        advisories.
      </p>
    </div>
  );
}
