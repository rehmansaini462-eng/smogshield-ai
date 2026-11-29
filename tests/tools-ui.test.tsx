import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AirQualityProvider } from "@/components/shared/AirQualityContext";
import ToolsPage from "@/app/tools/page";
import type { ForecastData } from "@/types/air-quality";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeForecastData(aqiSeries: Array<number | null>): ForecastData {
  const hourly = aqiSeries.map((usAqi, i) => {
    const hh = String(i).padStart(2, "0");
    return {
      time: `2026-11-28T${hh}:00`,
      usAqi,
      pm2_5: usAqi !== null ? Math.round(usAqi * 0.4 * 10) / 10 : null,
      pm10: null,
      ozone: 38,
      uvIndex: 2.1,
    };
  });
  return {
    latitude: 32.04,
    longitude: 75.4,
    timezone: "Asia/Kolkata",
    hourly,
    source: "Open-Meteo",
  };
}

// 24-point AQI series with mostly good-moderate values
const GOOD_FORECAST = makeForecastData(
  Array.from({ length: 24 }, (_, i) => 30 + i)
);

function mockForecastFetch(forecastHandler: (url: string) => Response | Promise<Response>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/air-quality/forecast")) {
      return forecastHandler(url);
    }
    // Handle AirQualityProvider's /api/air-quality fetch gracefully
    return new Response(JSON.stringify({ data: null }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
}

function successFetchMock(data: ForecastData) {
  return mockForecastFetch(() =>
    new Response(JSON.stringify({ data }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  );
}

function errorFetchMock(message = "Upstream error") {
  return mockForecastFetch(() =>
    new Response(
      JSON.stringify({
        error: { code: "FORECAST_UNREACHABLE", message },
      }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    )
  );
}

// Wrap in AirQualityProvider so selectedLocation is available
function renderTools() {
  return render(
    <AirQualityProvider>
      <ToolsPage />
    </AirQualityProvider>
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("ToolsPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("loading state", () => {
    it("renders a loading skeleton while the forecast fetch is pending", async () => {
      // Return a pending promise only for forecast requests
      mockForecastFetch(() => new Promise(() => { }));

      renderTools();

      // The page starts fetching immediately (default location is set)
      await waitFor(() => {
        expect(screen.getByRole("status", { name: /loading forecast/i })).toBeInTheDocument();
      });
    });
  });

  describe("successful render", () => {
    beforeEach(() => {
      successFetchMock(GOOD_FORECAST);
    });

    it("renders 24 hourly AQI bars with keyboard accessibility in the forecast chart", async () => {
      renderTools();

      await waitFor(() => {
        const bars = screen.getAllByRole("listitem");
        expect(bars.length).toBe(24);
        // Each bar must be focusable via keyboard with an informative label
        expect(bars[0]).toHaveAttribute("tabIndex", "0");
        expect(bars[0]).toHaveAttribute("aria-label");
        expect(bars[0]?.getAttribute("aria-label")).toMatch(/US AQI/);
      });
    });

    it("shows Open-Meteo attribution text", async () => {
      renderTools();

      await waitFor(() => {
        const attributions = screen.getAllByText(/open-meteo/i);
        expect(attributions.length).toBeGreaterThan(0);
      });
    });

    it("renders the forecast chart heading", async () => {
      renderTools();

      await waitFor(() => {
        expect(
          screen.getByText(/24-Hour US AQI Forecast/i)
        ).toBeInTheDocument();
      });
    });

    it("renders the hourly detail table", async () => {
      renderTools();

      await waitFor(() => {
        expect(screen.getByText(/Hourly Detail/i)).toBeInTheDocument();
      });
    });
  });

  describe("null AQI values", () => {
    it("renders null AQI hours as unavailable without crashing", async () => {
      const mixedData = makeForecastData([
        null,
        45,
        null,
        ...Array.from({ length: 21 }, () => 60),
      ]);
      successFetchMock(mixedData);

      renderTools();

      await waitFor(() => {
        const bars = screen.getAllByRole("listitem");
        // All 24 bars present regardless of nulls
        expect(bars.length).toBe(24);
      });

      // Bars with null AQI show "unavailable" label
      const nullBars = screen
        .getAllByRole("listitem")
        .filter((el) =>
          el.getAttribute("aria-label")?.includes("unavailable")
        );
      expect(nullBars.length).toBe(2);
    });
  });

  describe("error state", () => {
    it("shows an error alert with retry button on fetch failure", async () => {
      errorFetchMock();

      renderTools();

      await waitFor(() => {
        expect(screen.getByRole("alert")).toBeInTheDocument();
      });
      expect(screen.getByRole("button", { name: /retry forecast/i })).toBeInTheDocument();
    });

    it("shows an error alert on network error", async () => {
      mockForecastFetch(() => {
        throw new TypeError("Failed to fetch");
      });

      renderTools();

      await waitFor(() => {
        expect(screen.getByRole("alert")).toBeInTheDocument();
      });
    });
  });

  describe("retry behavior", () => {
    it("re-fetches when the retry button is clicked", async () => {
      let forecastCallCount = 0;
      mockForecastFetch(() => {
        forecastCallCount++;
        if (forecastCallCount === 1) {
          return new Response(
            JSON.stringify({
              error: {
                code: "FORECAST_UNREACHABLE",
                message: "Network error",
              },
            }),
            { status: 502, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify({ data: GOOD_FORECAST }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      });

      renderTools();

      await waitFor(() => {
        expect(screen.getByRole("alert")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole("button", { name: /retry forecast/i }));

      await waitFor(() => {
        expect(screen.getByText(/24-Hour US AQI Forecast/i)).toBeInTheDocument();
      });

      expect(forecastCallCount).toBe(2);
    });
  });

  describe("activity planner controls", () => {
    beforeEach(() => {
      successFetchMock(GOOD_FORECAST);
    });

    it("renders plan-your-activity heading", async () => {
      renderTools();

      await waitFor(() => {
        expect(
          screen.getByText(/Plan Your Outdoor Activity/i)
        ).toBeInTheDocument();
      });
    });

    it("renders all profile, intensity, and duration options within semantic fieldsets", async () => {
      renderTools();

      await waitFor(() => {
        expect(screen.getByLabelText(/General Public/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Sensitive Groups/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Light/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Vigorous/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/1 hour/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/2 hours/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/3 hours/i)).toBeInTheDocument();

        // Verify native fieldset and legend grouping without redundant radiogroup role
        const fieldsets = document.querySelectorAll("fieldset");
        expect(fieldsets.length).toBe(3);
        expect(document.querySelector('div[role="radiogroup"]')).toBeNull();
      });
    });

    it("shows a recommendation card after data loads", async () => {
      renderTools();

      await waitFor(() => {
        expect(
          screen.getByRole("region", { name: /activity window recommendation/i })
        ).toBeInTheDocument();
      });
    });

    it("switches profile to Sensitive and updates recommendation threshold", async () => {
      renderTools();

      await waitFor(() => {
        expect(screen.getByLabelText(/Sensitive Groups/i)).toBeInTheDocument();
      });

      fireEvent.click(screen.getByLabelText(/Sensitive Groups/i));

      await waitFor(() => {
        // Sensitive threshold should be mentioned in the card
        expect(screen.getByText(/≤ 50/)).toBeInTheDocument();
      });
    });

    it("changes duration from 1h to 3h via radio button", async () => {
      renderTools();

      await waitFor(() => {
        expect(screen.getByLabelText(/3 hours/i)).toBeInTheDocument();
      });

      fireEvent.click(screen.getByLabelText(/3 hours/i));

      await waitFor(() => {
        const threeHour = screen.getByLabelText(/3 hours/i) as HTMLInputElement;
        expect(threeHour.checked).toBe(true);
      });
    });
  });

  describe("no-suitable-window state", () => {
    it("shows no-suitable-window message when all AQI values exceed threshold", async () => {
      // All hours at AQI 400 — well beyond any threshold
      const highData = makeForecastData(Array.from({ length: 24 }, () => 400));
      successFetchMock(highData);

      renderTools();

      await waitFor(() => {
        expect(
          screen.getByText(/No Suitable Window Found/i)
        ).toBeInTheDocument();
      });
    });
  });

  describe("health disclaimer", () => {
    beforeEach(() => {
      successFetchMock(GOOD_FORECAST);
    });

    it("displays the non-medical disclaimer text", async () => {
      renderTools();

      await waitFor(() => {
        const disclaimers = screen.getAllByText(/not.*medical advice/i);
        expect(disclaimers.length).toBeGreaterThan(0);
      });
    });

    it("shows the health disclaimer aria-label", async () => {
      renderTools();

      await waitFor(() => {
        expect(
          screen.getByLabelText(/health disclaimer/i)
        ).toBeInTheDocument();
      });
    });
  });

  describe("refresh protection and cooldown", () => {
    it("disables refresh button and prevents duplicate requests while in-flight", async () => {
      let resolveRefresh: ((value: Response) => void) | undefined;
      const refreshPromise = new Promise<Response>((resolve) => {
        resolveRefresh = resolve;
      });

      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url.includes("/api/air-quality/forecast")) {
            if (url.includes("fresh=1")) {
              return refreshPromise;
            }
            return new Response(JSON.stringify({ data: GOOD_FORECAST }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
          return new Response(JSON.stringify({ data: null }), { status: 200 });
        });

      renderTools();

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: "Refresh forecast" })
        ).toBeInTheDocument();
      });

      const refreshBtn = screen.getByRole("button", {
        name: "Refresh forecast",
      });
      expect(refreshBtn).not.toBeDisabled();

      // Click refresh
      fireEvent.click(refreshBtn);

      // In flight: button is disabled and shows Refreshing...
      expect(refreshBtn).toBeDisabled();
      expect(refreshBtn).toHaveTextContent("Refreshing...");

      // Repeated clicks while in-flight do not trigger duplicate calls
      fireEvent.click(refreshBtn);
      fireEvent.click(refreshBtn);

      const forecastCalls = fetchSpy.mock.calls.filter(([url]) =>
        String(url).includes("/api/air-quality/forecast")
      );
      // 1 initial load + 1 fresh manual refresh
      expect(forecastCalls.length).toBe(2);

      // Resolve refresh
      resolveRefresh?.(
        new Response(JSON.stringify({ data: GOOD_FORECAST }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

      // After successful refresh: 30-second cooldown activates
      await waitFor(() => {
        expect(refreshBtn).toHaveTextContent(/Refresh \(30s\)/);
      });
      expect(refreshBtn).toBeDisabled();

      // Duplicate clicks during cooldown are ignored
      fireEvent.click(refreshBtn);
      const callsAfterClick = fetchSpy.mock.calls.filter(([url]) =>
        String(url).includes("/api/air-quality/forecast")
      );
      expect(callsAfterClick.length).toBe(2);
    });

    it("does not start cooldown when manual refresh fails", async () => {
      let callCount = 0;
      vi.spyOn(globalThis, "fetch").mockImplementation(
        async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url.includes("/api/air-quality/forecast")) {
            callCount++;
            if (callCount === 1) {
              return new Response(JSON.stringify({ data: GOOD_FORECAST }), {
                status: 200,
              });
            }
            return new Response(
              JSON.stringify({ error: { message: "Upstream failure" } }),
              { status: 502 }
            );
          }
          return new Response(JSON.stringify({ data: null }), { status: 200 });
        }
      );

      renderTools();

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: "Refresh forecast" })
        ).toBeInTheDocument();
      });

      const refreshBtn = screen.getByRole("button", {
        name: "Refresh forecast",
      });
      fireEvent.click(refreshBtn);

      // When it fails, the error banner appears with retry button and cooldown is NOT started
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent("Upstream failure");
      });

      const retryBtn = screen.getByRole("button", { name: "Retry forecast" });
      expect(retryBtn).not.toBeDisabled();
    });
  });
});
