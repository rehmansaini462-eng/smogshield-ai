import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AirQualityDashboard } from "@/components/dashboard/AirQualityDashboard";
import { AirQualityProvider } from "@/components/shared/AirQualityContext";
import {
  AqiHeroCard,
  formatLocationHeading,
} from "@/components/dashboard/AqiHeroCard";
import { PollutantGrid } from "@/components/dashboard/PollutantGrid";
import { classifyUsAqi } from "@/lib/air-quality/aqi";
import type { PollutantReading } from "@/types/air-quality";

function createAirQualityPayload(overrides?: {
  usAqi?: number | null;
  pm10?: number | null;
}) {
  return {
    data: {
      latitude: 31.55,
      longitude: 74.34,
      timezone: "Asia/Karachi",
      updatedAt: "2026-11-28T17:00",
      usAqi: overrides?.usAqi ?? 165,
      europeanAqi: 88,
      category: {
        id: "unhealthy",
        label: "Unhealthy",
        rangeLabel: "151–200",
        description:
          "Everyone may begin to experience health effects; sensitive groups may experience more serious effects.",
        healthGuidance:
          "Limit prolonged outdoor exertion, wear a well-fitted N95/KN95 mask outdoors, and keep windows closed.",
      },
      pollutants: [
        {
          key: "pm2_5",
          label: "Fine Particulate Matter",
          shortLabel: "PM2.5",
          value: 82.4,
          unit: "μg/m³",
          description: "Inhalable particles ≤ 2.5 µm.",
        },
        {
          key: "pm10",
          label: "Coarse Particulate Matter",
          shortLabel: "PM10",
          value: overrides?.pm10 !== undefined ? overrides.pm10 : 120.5,
          unit: "μg/m³",
          description: "Dust and smoke particles ≤ 10 µm.",
        },
        {
          key: "carbon_monoxide",
          label: "Carbon Monoxide",
          shortLabel: "CO",
          value: 540,
          unit: "μg/m³",
          description: "Combustion gas.",
        },
        {
          key: "nitrogen_dioxide",
          label: "Nitrogen Dioxide",
          shortLabel: "NO₂",
          value: 34.1,
          unit: "μg/m³",
          description: "Traffic emission.",
        },
        {
          key: "sulphur_dioxide",
          label: "Sulphur Dioxide",
          shortLabel: "SO₂",
          value: 12.0,
          unit: "μg/m³",
          description: "Industrial emission.",
        },
        {
          key: "ozone",
          label: "Ground-Level Ozone",
          shortLabel: "O₃",
          value: 44.0,
          unit: "μg/m³",
          description: "Photochemical pollutant.",
        },
        {
          key: "uv_index",
          label: "UV Index",
          shortLabel: "UV",
          value: 1.2,
          unit: "Index",
          description: "Solar ultraviolet radiation.",
        },
      ],
      source: "Open-Meteo",
    },
  };
}

describe("AirQualityDashboard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders loading skeleton then live AQI and unavailable pollutant states", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(createAirQualityPayload({ pm10: null })), {
        status: 200,
      })
    );

    render(<AirQualityDashboard />);

    expect(
      screen.getByLabelText("Loading air quality data")
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    expect(screen.getAllByText("Default location").length).toBeGreaterThan(0);
    expect(screen.getByText("Unhealthy (151–200)")).toBeInTheDocument();
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByText("Open-Meteo")).toBeInTheDocument();
  });

  it("supports searching for a city and selecting a result", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload()), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 2643743,
                name: "London",
                latitude: 51.51,
                longitude: -0.13,
                country: "United Kingdom",
                countryCode: "GB",
                admin1: "England",
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify(createAirQualityPayload({ usAqi: 32 })),
          { status: 200 }
        )
      );

    render(<AirQualityDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /London/i }));

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("32");
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("renders error banner with retry when air quality fetch fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: "AIR_QUALITY_UPSTREAM_ERROR",
            message: "The air quality service returned an unexpected response.",
          },
        }),
        { status: 502 }
      )
    );

    render(<AirQualityDashboard />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Air quality data unavailable"
      );
    });

    expect(
      screen.getByRole("button", { name: "Try again" })
    ).toBeInTheDocument();
  });

  it("refreshes live data with fresh=1 and distinguishes observation vs last fetched time", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 165 })), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 192 })), {
          status: 200,
        })
      );

    render(<AirQualityDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    expect(
      screen.getByText(/Observation: 2026-11-28 17:00/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Last fetched:/)).toBeInTheDocument();

    const refreshBtn = screen.getByRole("button", {
      name: "Refresh air quality data",
    });
    fireEvent.click(refreshBtn);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("192");
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [refreshUrl, refreshInit] = fetchMock.mock.calls[1] ?? [];
    expect(
      screen.getByRole("heading", { name: "Gurdaspur, Punjab, India" })
    ).toBeInTheDocument();
    expect(String(refreshUrl)).toContain("latitude=32.03933");
    expect(String(refreshUrl)).toContain("longitude=75.40318");
    expect(String(refreshUrl)).toContain("fresh=1");
    expect(refreshInit).toMatchObject({ cache: "no-store" });
  });

  it("preserves previously displayed valid data when refresh fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 165 })), {
          status: 200,
        })
      )
      .mockRejectedValueOnce(new Error("Network down"));

    render(<AirQualityDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Refresh air quality data" })
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Air quality data unavailable"
      );
    });

    expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    // Cooldown is NOT started on failure, allowing immediate user retry
    expect(
      screen.getByRole("button", { name: "Refresh air quality data" })
    ).not.toBeDisabled();
  });

  it("prevents duplicate requests on repeated refresh clicks while in-flight", async () => {
    let resolveRefresh: ((value: Response) => void) | undefined;
    const refreshPromise = new Promise<Response>((resolve) => {
      resolveRefresh = resolve;
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 165 })), {
          status: 200,
        })
      )
      .mockReturnValueOnce(refreshPromise);

    render(<AirQualityDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    const refreshBtn = screen.getByRole("button", {
      name: "Refresh air quality data",
    });
    fireEvent.click(refreshBtn);

    expect(refreshBtn).toBeDisabled();
    expect(refreshBtn).toHaveTextContent("Refreshing...");

    fireEvent.click(refreshBtn);
    fireEvent.click(refreshBtn);

    expect(fetchMock).toHaveBeenCalledTimes(2);

    resolveRefresh?.(
      new Response(JSON.stringify(createAirQualityPayload({ usAqi: 140 })), {
        status: 200,
      })
    );

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("140");
    });
    expect(refreshBtn).toBeDisabled();
    expect(refreshBtn).toHaveTextContent(/Refresh \(30s\)/);

    // Duplicate clicks during cooldown are ignored and do not trigger extra fetches
    fireEvent.click(refreshBtn);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("clears previous city data and refreshes using the newly selected city coordinates", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 165 })), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 2643743,
                name: "London",
                latitude: 51.51,
                longitude: -0.13,
                country: "United Kingdom",
                countryCode: "GB",
                admin1: "England",
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 28 })), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 35 })), {
          status: 200,
        })
      );

    render(<AirQualityDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /London/i }));

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("28");
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Refresh air quality data" })
    );

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("35");
    });

    const lastUrl = String(fetchMock.mock.calls[3]?.[0]);
    expect(lastUrl).toContain("latitude=51.51");
    expect(lastUrl).toContain("longitude=-0.13");
    expect(lastUrl).toContain("fresh=1");
  });

  it("formats AqiHeroCard location heading cleanly without duplicate city/state/country names", () => {
    expect(
      formatLocationHeading({
        id: 1,
        name: "Gurdaspur",
        admin1: "Punjab",
        country: "India",
        countryCode: "IN",
        latitude: 32.04,
        longitude: 75.4,
      })
    ).toBe("Gurdaspur, Punjab, India");

    expect(
      formatLocationHeading({
        id: 2,
        name: "Delhi",
        admin1: "Delhi",
        country: "India",
        countryCode: "IN",
        latitude: 28.65,
        longitude: 77.23,
      })
    ).toBe("Delhi, India");

    expect(
      formatLocationHeading({
        id: 3,
        name: "Paris",
        country: "France",
        countryCode: "FR",
        latitude: 48.85,
        longitude: 2.35,
      })
    ).toBe("Paris, France");

    expect(
      formatLocationHeading({
        id: 4,
        name: "Singapore",
        admin1: "Singapore",
        country: "Singapore",
        countryCode: "SG",
        latitude: 1.35,
        longitude: 103.82,
      })
    ).toBe("Singapore");
  });

  it("renders Unavailable states for null US AQI, null European AQI, and missing observation timestamp", () => {
    const baseData = createAirQualityPayload().data;

    render(
      <AqiHeroCard
        location={{
          id: 1270647,
          name: "Gurdaspur",
          admin1: "Punjab",
          country: "India",
          countryCode: "IN",
          latitude: 32.03933,
          longitude: 75.40318,
        }}
        isDefaultLocation={true}
        data={{
          ...baseData,
          usAqi: null,
          europeanAqi: null,
          updatedAt: null,
          category: classifyUsAqi(null),
          pollutants: baseData.pollutants as PollutantReading[],
          source: "Open-Meteo",
        }}
        lastFetchedAt={null}
        isRefreshing={false}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.getByTestId("us-aqi-value")).toHaveTextContent(
      "Unavailable"
    );
    expect(screen.queryByText(/\(N\/A\)/)).not.toBeInTheDocument();
    expect(screen.getByText(/European AQI:/)).toHaveTextContent(
      "European AQI: Unavailable"
    );
    expect(
      screen.getByText("Observation time unavailable")
    ).toBeInTheDocument();
  });

  it("renders Unavailable for all seven pollutants when all values are null", () => {
    const nullPollutants = createAirQualityPayload().data.pollutants.map(
      (pollutant) => ({
        ...pollutant,
        value: null,
      })
    ) as PollutantReading[];

    const { container } = render(<PollutantGrid pollutants={nullPollutants} />);

    expect(screen.getAllByText("Unavailable")).toHaveLength(7);
    expect(container.textContent).not.toContain("NaN");
  });

  it("formats integer and decimal pollutant values with intended precision", () => {
    const pollutants = createAirQualityPayload().data
      .pollutants as PollutantReading[];

    render(<PollutantGrid pollutants={pollutants} />);

    expect(screen.getByText("540")).toBeInTheDocument();
    expect(screen.getByText("82.4")).toBeInTheDocument();
    expect(screen.getByText("1.2")).toBeInTheDocument();
    expect(screen.getByText("Index")).toBeInTheDocument();
  });

  it("preserves previously valid AQI data when manual refresh returns HTTP 502", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 165 })), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "AIR_QUALITY_UPSTREAM_ERROR",
              message: "The air quality service returned an unexpected response.",
            },
          }),
          { status: 502 }
        )
      );

    render(<AirQualityDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Refresh air quality data" })
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "The air quality service returned an unexpected response."
      );
    });

    expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    // Cooldown is NOT started on failure, allowing immediate user retry
    expect(
      screen.getByRole("button", { name: "Refresh air quality data" })
    ).not.toBeDisabled();
  });

  it("aborts pending City A request on rapid switch to City B and ignores late City A response", async () => {
    let resolveCityA: ((value: Response) => void) | undefined;
    let cityASignal: AbortSignal | undefined;

    const cityAPromise = new Promise<Response>((resolve) => {
      resolveCityA = resolve;
    });

    vi.spyOn(globalThis, "fetch")
      .mockImplementationOnce((_url, init) => {
        cityASignal = init?.signal as AbortSignal | undefined;
        return cityAPromise;
      })
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 2643743,
                name: "London",
                latitude: 51.51,
                longitude: -0.13,
                country: "United Kingdom",
                countryCode: "GB",
                admin1: "England",
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 28 })), {
          status: 200,
        })
      );

    render(
      <AirQualityProvider>
        <AirQualityDashboard />
      </AirQualityProvider>
    );

    expect(cityASignal?.aborted).toBe(false);

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /London/i }));

    expect(cityASignal?.aborted).toBe(true);

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("28");
    });

    expect(
      screen.getByRole("heading", { name: "London, England, United Kingdom" })
    ).toBeInTheDocument();

    // Attempt to resolve stale City A request after City B has already loaded
    resolveCityA?.(
      new Response(JSON.stringify(createAirQualityPayload({ usAqi: 190 })), {
        status: 200,
      })
    );

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("28");
    });
    expect(
      screen.getByRole("heading", { name: "London, England, United Kingdom" })
    ).toBeInTheDocument();
  });

  it("clears City A data when switching to City B fails with HTTP 502", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createAirQualityPayload({ usAqi: 165 })), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 2643743,
                name: "London",
                latitude: 51.51,
                longitude: -0.13,
                country: "United Kingdom",
                countryCode: "GB",
                admin1: "England",
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "AIR_QUALITY_UPSTREAM_ERROR",
              message: "The air quality service returned an unexpected response.",
            },
          }),
          { status: 502 }
        )
      );

    render(
      <AirQualityProvider>
        <AirQualityDashboard />
      </AirQualityProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /London/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Air quality data unavailable"
      );
    });

    expect(
      screen.getByText("London, England, United Kingdom")
    ).toBeInTheDocument();
    expect(screen.queryByTestId("us-aqi-value")).not.toBeInTheDocument();
  });

  it("ignores DOMException AbortError when City A AQI request is cancelled on switch to City B", async () => {
    let rejectCityA: ((reason?: unknown) => void) | undefined;
    let resolveCityB: ((value: Response) => void) | undefined;
    let cityASignal: AbortSignal | undefined;

    const cityAPromise = new Promise<Response>((_resolve, reject) => {
      rejectCityA = reject;
    });
    const cityBPromise = new Promise<Response>((resolve) => {
      resolveCityB = resolve;
    });

    vi.spyOn(globalThis, "fetch")
      .mockImplementationOnce((_url, init) => {
        cityASignal = init?.signal as AbortSignal | undefined;
        return cityAPromise;
      })
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 2643743,
                name: "London",
                latitude: 51.51,
                longitude: -0.13,
                country: "United Kingdom",
                countryCode: "GB",
                admin1: "England",
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockImplementationOnce(() => cityBPromise);

    render(
      <AirQualityProvider>
        <AirQualityDashboard />
      </AirQualityProvider>
    );

    const input = screen.getByLabelText("Search city name");
    fireEvent.change(input, { target: { value: "London" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /London/i }));
    expect(cityASignal?.aborted).toBe(true);

    rejectCityA?.(new DOMException("Aborted", "AbortError"));

    await waitFor(() => {
      expect(screen.getByLabelText("Loading air quality data")).toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    resolveCityB?.(
      new Response(JSON.stringify(createAirQualityPayload({ usAqi: 28 })), {
        status: 200,
      })
    );

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("28");
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
