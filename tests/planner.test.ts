import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchHourlyForecast,
  parseHourlyForecastResponse,
} from "@/lib/air-quality/open-meteo";
import { evaluateActivityWindows } from "@/lib/air-quality/planner";
import type { HourlyForecastPoint } from "@/types/air-quality";

function makeHourlyPoints(
  aqiSeries: Array<number | null>,
  startHour = 8
): HourlyForecastPoint[] {
  return aqiSeries.map((usAqi, idx) => {
    const hour = String((startHour + idx) % 24).padStart(2, "0");
    return {
      time: `2026-11-28T${hour}:00`,
      usAqi,
      pm2_5: usAqi !== null ? usAqi * 0.5 : null,
      pm10: null,
      ozone: 40,
      uvIndex: 2.1,
    };
  });
}

describe("parseHourlyForecastResponse & fetchHourlyForecast", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("parses valid hourly forecast and maps missing/null pollutants to null", () => {
    const parsed = parseHourlyForecastResponse({
      latitude: 32.04,
      longitude: 75.4,
      timezone: "Asia/Kolkata",
      hourly: {
        time: ["2026-11-28T08:00", "2026-11-28T09:00"],
        us_aqi: [120, null],
        pm2_5: [45.2, 30.1],
        pm10: [null, 55.0],
        ozone: [38, 42],
      },
    });

    expect(parsed.timezone).toBe("Asia/Kolkata");
    expect(parsed.hourly).toHaveLength(2);
    expect(parsed.hourly[0]).toEqual({
      time: "2026-11-28T08:00",
      usAqi: 120,
      pm2_5: 45.2,
      pm10: null,
      ozone: 38,
      uvIndex: null,
    });
    expect(parsed.hourly[1]?.usAqi).toBeNull();
  });

  it("rejects invalid timestamps and malformed arrays", () => {
    expect(() =>
      parseHourlyForecastResponse({
        latitude: 32.04,
        longitude: 75.4,
        hourly: {
          time: ["not-a-timestamp"],
          us_aqi: [50],
        },
      })
    ).toThrow("Received unexpected forecast format");

    expect(() =>
      parseHourlyForecastResponse({
        latitude: 32.04,
        longitude: 75.4,
        hourly: {
          time: ["2026-11-28T08:00"],
          us_aqi: ["bad-type"],
        },
      })
    ).toThrow("Received unexpected forecast format");
  });

  it("rejects array-length mismatches against hourly.time", () => {
    expect(() =>
      parseHourlyForecastResponse({
        latitude: 32.04,
        longitude: 75.4,
        hourly: {
          time: ["2026-11-28T08:00", "2026-11-28T09:00"],
          us_aqi: [60],
        },
      })
    ).toThrow("Received unexpected forecast format");
  });

  it("fetches 24-hour forecast and supports bypassCache", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          latitude: 32.04,
          longitude: 75.4,
          hourly: {
            time: ["2026-11-28T10:00"],
            us_aqi: [48],
          },
        }),
        { status: 200 }
      )
    );

    const data = await fetchHourlyForecast(32.04, 75.4, { bypassCache: true });

    expect(data.hourly[0]?.usAqi).toBe(48);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("forecast_hours=24"),
      expect.objectContaining({ cache: "no-store" })
    );
  });
});

describe("evaluateActivityWindows", () => {
  it("evaluates 1-hour, 2-hour, and 3-hour sliding windows accurately", () => {
    const hourly = makeHourlyPoints([90, 40, 30, 35, 85], 10);

    const w1 = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "light",
      durationHours: 1,
    });
    expect(w1.hasRecommendation).toBe(true);
    expect(w1.recommendedWindow).toMatchObject({
      startTime: "2026-11-28T12:00",
      endTime: "2026-11-28T13:00",
      averageUsAqi: 30,
      peakUsAqi: 30,
    });

    const w2 = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "light",
      durationHours: 2,
    });
    expect(w2.recommendedWindow).toMatchObject({
      startTime: "2026-11-28T12:00",
      endTime: "2026-11-28T14:00",
      averageUsAqi: 32.5,
      peakUsAqi: 35,
    });

    const w3 = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "light",
      durationHours: 3,
    });
    expect(w3.recommendedWindow).toMatchObject({
      startTime: "2026-11-28T11:00",
      endTime: "2026-11-28T14:00",
      averageUsAqi: 35,
      peakUsAqi: 40,
    });
  });

  it("enforces stricter thresholds for Sensitive Group and Vigorous Exercise", () => {
    const hourly = makeHourlyPoints([65, 68, 45, 48], 8);

    const generalLight = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "light",
      durationHours: 2,
    });
    expect(generalLight.hasRecommendation).toBe(true);
    expect(generalLight.thresholdMaxPeakAqi).toBe(100);

    const sensitiveVigorous = evaluateActivityWindows(hourly, {
      profile: "sensitive",
      activity: "vigorous",
      durationHours: 2,
    });
    expect(sensitiveVigorous.hasRecommendation).toBe(false);
    expect(sensitiveVigorous.suitability).toBe("no-suitable-window");
    expect(sensitiveVigorous.thresholdMaxPeakAqi).toBe(35);
    expect(sensitiveVigorous.recommendedWindow).toBeNull();

    const generalVigorous = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "vigorous",
      durationHours: 2,
    });
    expect(generalVigorous.hasRecommendation).toBe(true);
    expect(generalVigorous.recommendedWindow?.startTime).toBe(
      "2026-11-28T10:00"
    );
  });

  it("skips windows containing missing/null US AQI values", () => {
    const hourly = makeHourlyPoints([20, null, 35, 38], 8);

    const result = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "light",
      durationHours: 2,
    });

    expect(result.hasRecommendation).toBe(true);
    expect(result.evaluatedWindowsCount).toBe(1);
    expect(result.recommendedWindow).toMatchObject({
      startTime: "2026-11-28T10:00",
      endTime: "2026-11-28T12:00",
      averageUsAqi: 36.5,
      peakUsAqi: 38,
    });
  });

  it("returns no-suitable-window when all windows exceed thresholds", () => {
    const hourly = makeHourlyPoints([140, 155, 170], 9);

    const result = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "light",
      durationHours: 2,
    });

    expect(result.hasRecommendation).toBe(false);
    expect(result.suitability).toBe("no-suitable-window");
    expect(result.recommendedWindow).toBeNull();
    expect(result.evaluatedWindowsCount).toBe(2);
  });

  it("breaks ties deterministically by selecting the earliest window", () => {
    const hourly = makeHourlyPoints([30, 30, 80, 30, 30], 8);

    const result = evaluateActivityWindows(hourly, {
      profile: "general",
      activity: "light",
      durationHours: 2,
    });

    expect(result.hasRecommendation).toBe(true);
    expect(result.recommendedWindow?.startTime).toBe("2026-11-28T08:00");
  });

  it("handles empty and insufficient forecast data gracefully", () => {
    const empty = evaluateActivityWindows([], {
      profile: "general",
      activity: "light",
      durationHours: 1,
    });
    expect(empty.hasRecommendation).toBe(false);
    expect(empty.evaluatedWindowsCount).toBe(0);

    const tooShort = evaluateActivityWindows(makeHourlyPoints([25]), {
      profile: "general",
      activity: "light",
      durationHours: 2,
    });
    expect(tooShort.hasRecommendation).toBe(false);
    expect(tooShort.evaluatedWindowsCount).toBe(0);
  });
});
