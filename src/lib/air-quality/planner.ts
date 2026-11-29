import { classifyUsAqi } from "./aqi";
import type {
  ActivityIntensity,
  ActivityPlanInput,
  ActivityProfile,
  ActivityWindowEvaluation,
  ActivityWindowRecommendation,
  HourlyForecastPoint,
} from "@/types/air-quality";

const PEAK_AQI_THRESHOLDS: Record<
  ActivityProfile,
  Record<ActivityIntensity, number>
> = {
  general: {
    light: 100,
    vigorous: 75,
  },
  sensitive: {
    light: 50,
    vigorous: 35,
  },
};

function addOneHourToTimestamp(timestamp: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(timestamp);
  if (!match) {
    return timestamp;
  }

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  const utcDate = new Date(Date.UTC(year, month, day, hour + 1, minute));
  const yyyy = utcDate.getUTCFullYear();
  const mm = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utcDate.getUTCDate()).padStart(2, "0");
  const hh = String(utcDate.getUTCHours()).padStart(2, "0");
  const min = String(utcDate.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function evaluateActivityWindows(
  hourly: HourlyForecastPoint[],
  input: ActivityPlanInput
): ActivityWindowRecommendation {
  const thresholdMaxPeakAqi =
    PEAK_AQI_THRESHOLDS[input.profile][input.activity];

  if (hourly.length < input.durationHours) {
    return {
      hasRecommendation: false,
      suitability: "no-suitable-window",
      summary:
        "Insufficient hourly forecast data to evaluate a full window. Check again later or rely on current conditions.",
      thresholdMaxPeakAqi,
      recommendedWindow: null,
      evaluatedWindowsCount: 0,
    };
  }

  const qualifyingWindows: Array<{
    index: number;
    evaluation: ActivityWindowEvaluation;
  }> = [];
  let validWindowsCount = 0;

  for (let i = 0; i <= hourly.length - input.durationHours; i++) {
    const slice = hourly.slice(i, i + input.durationHours);
    const hasInvalidOrMissingAqi = slice.some(
      (point) =>
        point.usAqi === null ||
        !Number.isFinite(point.usAqi) ||
        point.usAqi < 0 ||
        point.usAqi > 500
    );

    if (hasInvalidOrMissingAqi) {
      continue;
    }

    validWindowsCount += 1;

    const aqiValues = slice.map((point) => point.usAqi as number);
    const sum = aqiValues.reduce((acc, val) => acc + val, 0);
    const averageUsAqi = Math.round((sum / input.durationHours) * 10) / 10;
    const peakUsAqi = Math.max(...aqiValues);

    if (peakUsAqi <= thresholdMaxPeakAqi) {
      const startPoint = slice[0];
      const endPoint = slice[slice.length - 1];
      if (startPoint && endPoint) {
        qualifyingWindows.push({
          index: i,
          evaluation: {
            startTime: startPoint.time,
            endTime: addOneHourToTimestamp(endPoint.time),
            durationHours: input.durationHours,
            averageUsAqi,
            peakUsAqi,
            category: classifyUsAqi(peakUsAqi),
          },
        });
      }
    }
  }

  if (validWindowsCount === 0) {
    return {
      hasRecommendation: false,
      suitability: "no-suitable-window",
      summary:
        "Forecast US AQI values are unavailable for consecutive windows. Unable to suggest a lower-exposure outdoor window.",
      thresholdMaxPeakAqi,
      recommendedWindow: null,
      evaluatedWindowsCount: 0,
    };
  }

  if (qualifyingWindows.length === 0) {
    return {
      hasRecommendation: false,
      suitability: "no-suitable-window",
      summary: `No upcoming ${input.durationHours}-hour window stays within the conservative peak US AQI threshold (≤ ${thresholdMaxPeakAqi}) for your selection. Consider indoor alternatives.`,
      thresholdMaxPeakAqi,
      recommendedWindow: null,
      evaluatedWindowsCount: validWindowsCount,
    };
  }

  qualifyingWindows.sort((a, b) => {
    if (a.evaluation.averageUsAqi !== b.evaluation.averageUsAqi) {
      return a.evaluation.averageUsAqi - b.evaluation.averageUsAqi;
    }
    if (a.evaluation.peakUsAqi !== b.evaluation.peakUsAqi) {
      return a.evaluation.peakUsAqi - b.evaluation.peakUsAqi;
    }
    return a.index - b.index;
  });

  const bestWindow = qualifyingWindows[0];
  if (!bestWindow) {
    return {
      hasRecommendation: false,
      suitability: "no-suitable-window",
      summary: `No upcoming ${input.durationHours}-hour window stays within the conservative peak US AQI threshold (≤ ${thresholdMaxPeakAqi}) for your selection. Consider indoor alternatives.`,
      thresholdMaxPeakAqi,
      recommendedWindow: null,
      evaluatedWindowsCount: validWindowsCount,
    };
  }

  const best = bestWindow.evaluation;
  const suitability =
    best.peakUsAqi <= 50 ? "lower-exposure" : "moderate-caution";

  const summary =
    suitability === "lower-exposure"
      ? `Lowest forecasted exposure window: ${best.startTime.replace("T", " ")}–${best.endTime.slice(11)} (avg US AQI ${best.averageUsAqi}, peak ${best.peakUsAqi}). Forecast guidance only, not medical advice.`
      : `Best available lower-exposure window with caution: ${best.startTime.replace("T", " ")}–${best.endTime.slice(11)} (avg US AQI ${best.averageUsAqi}, peak ${best.peakUsAqi}). Sensitive individuals should monitor symptoms. Forecast guidance only, not medical advice.`;

  return {
    hasRecommendation: true,
    suitability,
    summary,
    thresholdMaxPeakAqi,
    recommendedWindow: best,
    evaluatedWindowsCount: validWindowsCount,
  };
}
