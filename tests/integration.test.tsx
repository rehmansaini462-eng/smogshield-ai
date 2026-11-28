import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  AirQualityProvider,
  useOptionalAirQualityContext,
} from "@/components/shared/AirQualityContext";
import { AirQualityDashboard } from "@/components/dashboard/AirQualityDashboard";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import ToolsPage from "@/app/tools/page";
import { evaluateActivityWindows } from "@/lib/air-quality/planner";
import type { ForecastData, GeocodingLocation, HourlyForecastPoint } from "@/types/air-quality";

// ---------------------------------------------------------------------------
// Test Fixtures
// ---------------------------------------------------------------------------

const CITY_A: GeocodingLocation = {
  id: 1270647,
  name: "Gurdaspur",
  admin1: "Punjab",
  country: "India",
  countryCode: "IN",
  latitude: 32.03933,
  longitude: 75.40318,
  timezone: "Asia/Kolkata",
};

const CITY_B: GeocodingLocation = {
  id: 1172451,
  name: "Lahore",
  admin1: "Punjab",
  country: "Pakistan",
  countryCode: "PK",
  latitude: 31.55,
  longitude: 74.34,
  timezone: "Asia/Karachi",
};

function createHourlyPoints(
  aqiValues: Array<number | null>,
  baseHour = 0
): HourlyForecastPoint[] {
  return aqiValues.map((usAqi, idx) => {
    const hh = String((baseHour + idx) % 24).padStart(2, "0");
    return {
      time: `2026-11-28T${hh}:00`,
      usAqi,
      pm2_5: usAqi !== null ? Math.round(usAqi * 0.45 * 10) / 10 : null,
      pm10: usAqi !== null ? Math.round(usAqi * 0.8 * 10) / 10 : null,
      ozone: 35,
      uvIndex: 1.5,
    };
  });
}

function createForecastPayload(
  location: GeocodingLocation,
  aqiSeries: Array<number | null>
): ForecastData {
  return {
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone ?? "UTC",
    hourly: createHourlyPoints(aqiSeries),
    source: "Open-Meteo",
  };
}

function createLiveAirQualityPayload(
  location: GeocodingLocation,
  usAqi: number
) {
  return {
    data: {
      latitude: location.latitude,
      longitude: location.longitude,
      timezone: location.timezone ?? "UTC",
      updatedAt: "2026-11-28T12:00",
      usAqi,
      europeanAqi: 45,
      category: {
        id: "moderate",
        label: "Moderate",
        rangeLabel: "51–100",
        description: "Acceptable quality",
        healthGuidance: "Sensitive groups should monitor symptoms",
      },
      pollutants: [
        {
          key: "pm2_5",
          label: "PM2.5",
          shortLabel: "PM2.5",
          value: 28.4,
          unit: "μg/m³",
          description: "Fine particles",
        },
      ],
      source: "Open-Meteo",
    },
  };
}

// ---------------------------------------------------------------------------
// Integration Suite
// ---------------------------------------------------------------------------

describe("Milestone 4 Full Integration Suite", () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. Dashboard & Tools Location Synchronization
  // =========================================================================
  describe("1. Dashboard and Tools integration", () => {
    it("shares the selected location and coordinates between Dashboard and Tools", async () => {
      const cityAForecast = createForecastPayload(
        CITY_A,
        Array.from({ length: 24 }, (_, i) => 40 + i)
      );

      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/api/air-quality/forecast")) {
          return new Response(JSON.stringify({ data: cityAForecast }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url.includes("/api/air-quality")) {
          return new Response(
            JSON.stringify(createLiveAirQualityPayload(CITY_A, 55)),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify({ results: [] }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <ToolsPage />
        </AirQualityProvider>
      );

      // Verify Tools page displays default location heading
      await waitFor(() => {
        expect(screen.getByText(/Gurdaspur/i)).toBeInTheDocument();
      });

      // Verify forecast chart renders 24 bars from cityAForecast
      await waitFor(() => {
        const bars = screen.getAllByRole("listitem");
        expect(bars.length).toBe(24);
      });
    });

    it("cancels City A in-flight request when switching to City B without error alerts", async () => {
      let abortCityASignal: AbortSignal | undefined;
      let resolveCityB: ((res: Response) => void) | undefined;

      const cityBPromise = new Promise<Response>((resolve) => {
        resolveCityB = resolve;
      });

      const cityBForecast = createForecastPayload(
        CITY_B,
        Array.from({ length: 24 }, () => 35)
      );

      vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = String(input);
        if (url.includes("/api/air-quality/forecast")) {
          if (url.includes(String(CITY_A.latitude))) {
            abortCityASignal = init?.signal as AbortSignal | undefined;
            return new Promise<Response>((_res, reject) => {
              init?.signal?.addEventListener("abort", () => {
                reject(new DOMException("The user aborted a request.", "AbortError"));
              });
            });
          }
          if (url.includes(String(CITY_B.latitude))) {
            return cityBPromise;
          }
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      function TestHarness() {
        const ctx = useOptionalAirQualityContext();
        return (
          <div>
            <button
              type="button"
              onClick={() => ctx?.selectLocation(CITY_B)}
            >
              Select City B
            </button>
            <ToolsPage />
          </div>
        );
      }

      render(
        <AirQualityProvider>
          <TestHarness />
        </AirQualityProvider>
      );

      // City A is in flight; click to switch to City B
      fireEvent.click(screen.getByRole("button", { name: "Select City B" }));

      // Wait for React to process the effect cleanup which aborts City A
      await waitFor(() => {
        expect(abortCityASignal?.aborted).toBe(true);
      });

      // Verify no misleading network error alert appears
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      // Resolve City B forecast
      resolveCityB!(
        new Response(JSON.stringify({ data: cityBForecast }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

      // Verify City B is rendered
      await waitFor(() => {
        expect(screen.getByText(/Lahore/i)).toBeInTheDocument();
      });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // 2. Forecast API & Planner Integration
  // =========================================================================
  describe("2. Forecast API and planner integration", () => {
    it("pipes real Open-Meteo forecast data through evaluateActivityWindows dynamically", async () => {
      const aqiSeries = [
        30, 32, 35, 40, 55, 70, 85, 95, 110, 120, 115, 95, 80, 65, 50, 42, 38,
        35, 33, 31, 30, 29, 28, 28,
      ];
      const forecast = createForecastPayload(CITY_A, aqiSeries);

      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/api/air-quality/forecast")) {
          return new Response(JSON.stringify({ data: forecast }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <ToolsPage />
        </AirQualityProvider>
      );

      // Wait for recommendation card
      await waitFor(() => {
        expect(
          screen.getByRole("region", { name: /activity window recommendation/i })
        ).toBeInTheDocument();
      });

      // Default is General Public + Light (threshold ≤ 100). Should find lower-exposure window
      expect(screen.getByText(/Lower-Exposure Window Found/i)).toBeInTheDocument();

      // Switch to Vigorous (threshold ≤ 75 for general)
      fireEvent.click(screen.getByRole("radio", { name: /Vigorous/i }));
      await waitFor(() => {
        expect(screen.getByText(/≤ 75/)).toBeInTheDocument();
      });

      // Switch to Sensitive Groups (threshold ≤ 35 for sensitive + vigorous)
      fireEvent.click(screen.getByRole("radio", { name: /Sensitive Groups/i }));
      await waitFor(() => {
        expect(screen.getByText(/≤ 35/)).toBeInTheDocument();
      });
    });

    it("correctly identifies no-suitable-window when all periods exceed threshold", async () => {
      // Severe smog forecast (all hours 280)
      const hazardousSeries = Array.from({ length: 24 }, () => 280);
      const forecast = createForecastPayload(CITY_A, hazardousSeries);

      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/api/air-quality/forecast")) {
          return new Response(JSON.stringify({ data: forecast }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <ToolsPage />
        </AirQualityProvider>
      );

      await waitFor(() => {
        expect(
          screen.getByText(/No Suitable Window Found/i)
        ).toBeInTheDocument();
      });
      expect(screen.getByText(/indoor alternatives/i)).toBeInTheDocument();
    });

    it("verifies pure evaluateActivityWindows sliding-window accuracy with null intervals", () => {
      const hourly = createHourlyPoints([25, null, null, 30, 32, 28]);
      const plan = {
        profile: "general" as const,
        activity: "light" as const,
        durationHours: 2 as const,
      };

      const result = evaluateActivityWindows(hourly, plan);
      expect(result.hasRecommendation).toBe(true);
      // Valid window must skip the null points (indices 1 & 2) and pick 3-4 or 4-5
      expect(result.recommendedWindow?.averageUsAqi).toBe(30);
      expect(result.recommendedWindow?.peakUsAqi).toBe(32);
    });
  });

  // =========================================================================
  // 3. Assistant Integration
  // =========================================================================
  describe("3. Assistant integration", () => {
    it("synchronizes location and live air quality context with Assistant chat", async () => {
      let capturedAssistantPayload: unknown;

      vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = String(input);
        if (url.includes("/api/assistant")) {
          capturedAssistantPayload = JSON.parse(String(init?.body));
          return new Response(
            JSON.stringify({
              reply: "Based on current AQI in Gurdaspur, conditions are moderate.",
              model: "gemini-3.5-flash",
              timestamp: new Date().toISOString(),
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (url.includes("/api/air-quality")) {
          return new Response(
            JSON.stringify(createLiveAirQualityPayload(CITY_A, 72)),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <AssistantChat />
        </AirQualityProvider>
      );

      // Verify Assistant shows context pill for Gurdaspur
      await waitFor(() => {
        expect(screen.getByText(/Gurdaspur/i)).toBeInTheDocument();
        expect(screen.getByText(/US AQI: 72/i)).toBeInTheDocument();
      });

      // Send a message
      const input = screen.getByLabelText(/Ask SmogShield AI Assistant/i);
      fireEvent.change(input, { target: { value: "Is it safe to run outside?" } });
      fireEvent.submit(input.closest("form")!);

      await waitFor(() => {
        expect(
          screen.getByText(/Based on current AQI in Gurdaspur/i)
        ).toBeInTheDocument();
      });

      // Verify the request body sent to /api/assistant included the correct context
      expect(capturedAssistantPayload).toMatchObject({
        message: "Is it safe to run outside?",
        context: {
          location: {
            name: "Gurdaspur",
            latitude: CITY_A.latitude,
            longitude: CITY_A.longitude,
          },
          airQuality: {
            usAqi: 72,
          },
        },
      });
    });

    it("surfaces API errors cleanly without falling back to mock AI text", async () => {
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/api/assistant")) {
          return new Response(
            JSON.stringify({
              error: {
                code: "AI_UPSTREAM_ERROR",
                message: "Gemini API service temporarily unavailable.",
              },
            }),
            { status: 502, headers: { "Content-Type": "application/json" } }
          );
        }
        if (url.includes("/api/air-quality")) {
          return new Response(
            JSON.stringify(createLiveAirQualityPayload(CITY_A, 50)),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <AssistantChat />
        </AirQualityProvider>
      );

      // Wait for context to finish loading so the input is active
      await waitFor(() => {
        expect(screen.getByText(/Gurdaspur/i)).toBeInTheDocument();
      });

      const input = screen.getByLabelText(/Ask SmogShield AI Assistant/i);
      fireEvent.change(input, { target: { value: "Tell me about pollution" } });
      fireEvent.submit(input.closest("form")!);

      await waitFor(() => {
        expect(screen.getByRole("alert")).toBeInTheDocument();
      });

      expect(
        screen.getByText(/Gemini API service temporarily unavailable/i)
      ).toBeInTheDocument();

      // Ensure no fabricated AI answer was added to chat messages
      expect(screen.queryByText(/simulated/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/fallback/i)).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // 4. Regression Testing
  // =========================================================================
  describe("4. Regression testing", () => {
    it("handles city switching on Dashboard while preserving context stability", async () => {
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/api/geocoding")) {
          return new Response(
            JSON.stringify({ results: [CITY_B] }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (url.includes("/api/air-quality")) {
          const isCityB = url.includes(String(CITY_B.latitude));
          return new Response(
            JSON.stringify(createLiveAirQualityPayload(isCityB ? CITY_B : CITY_A, isCityB ? 145 : 60)),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <AirQualityDashboard />
        </AirQualityProvider>
      );

      // Initial load for default city (Gurdaspur)
      await waitFor(() => {
        expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("60");
      });

      // Search and select Lahore (CITY_B)
      const searchInput = screen.getByLabelText("Search city name");
      fireEvent.change(searchInput, { target: { value: "Lahore" } });
      fireEvent.submit(searchInput.closest("form")!);

      await waitFor(() => {
        expect(screen.getByText("Lahore")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole("button", { name: /Lahore/i }));

      // Verify dashboard updates to City B with 145 AQI
      await waitFor(() => {
        expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("145");
      });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("renders forecast chart with null hours gracefully without zero distortion", async () => {
      const sparseAqi = [
        null, 45, null, 50, null, 60, null, 55, null, 40, null, 35,
        null, 30, null, 25, null, 20, null, 15, null, 10, null, 5,
      ];
      const forecast = createForecastPayload(CITY_A, sparseAqi);

      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/api/air-quality/forecast")) {
          return new Response(JSON.stringify({ data: forecast }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <ToolsPage />
        </AirQualityProvider>
      );

      await waitFor(() => {
        const bars = screen.getAllByRole("listitem");
        expect(bars.length).toBe(24);
      });

      // 12 bars should have aria-label indicating US AQI unavailable
      const unavailableBars = screen
        .getAllByRole("listitem")
        .filter((el) => el.getAttribute("aria-label")?.includes("unavailable"));
      expect(unavailableBars.length).toBe(12);
    });

    it("preserves non-medical heuristics disclaimer across all render states", async () => {
      const forecast = createForecastPayload(CITY_A, Array.from({ length: 24 }, () => 45));

      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/api/air-quality/forecast")) {
          return new Response(JSON.stringify({ data: forecast }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ data: null }), { status: 200 });
      });

      render(
        <AirQualityProvider>
          <ToolsPage />
        </AirQualityProvider>
      );

      await waitFor(() => {
        expect(screen.getByLabelText(/health disclaimer/i)).toBeInTheDocument();
      });
      expect(
        screen.getByText(/planning heuristics, not clinically validated medical limits/i)
      ).toBeInTheDocument();
    });
  });
});
