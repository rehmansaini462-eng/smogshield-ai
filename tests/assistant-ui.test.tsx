import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/assistant",
}));

import AssistantPage from "@/app/assistant/page";
import { AirQualityProvider } from "@/components/shared/AirQualityContext";
import { AirQualityDashboard } from "@/components/dashboard/AirQualityDashboard";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { ChatMessage } from "@/components/assistant/ChatMessage";

describe("AssistantPage", () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders assistant header, suggested questions, and no-context notice", () => {
    render(<AssistantPage />);

    expect(
      screen.getByRole("heading", { name: "SmogShield AI Assistant" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No air-quality data loaded/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText("Is it safe to exercise outdoors right now?")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    expect(screen.getByRole("log", { name: "Message history" })).toBeInTheDocument();
  });

  it("sends a message, shows typing indicator, and displays the AI response", async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    const pendingFetch = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockReturnValueOnce(pendingFetch);

    render(<AssistantPage />);

    const input = screen.getByLabelText("Ask SmogShield AI Assistant");
    fireEvent.change(input, {
      target: { value: "When should we wear an N95 mask?" },
    });

    const sendBtn = screen.getByRole("button", { name: "Send message" });
    expect(sendBtn).not.toBeDisabled();
    fireEvent.click(sendBtn);

    expect(
      screen.getByText("When should we wear an N95 mask?")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", {
        name: "SmogShield AI is generating a response",
      })
    ).toBeInTheDocument();

    resolveFetch?.(
      new Response(
        JSON.stringify({
          reply:
            "Wear a well-fitted N95/KN95 respirator when PM2.5 or AQI reaches unhealthy levels.",
          model: "gemini-2.5-flash",
          timestamp: new Date().toISOString(),
        }),
        { status: 200 }
      )
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Wear a well-fitted N95\/KN95 respirator/)
      ).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/assistant",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("shows error banner with retry when assistant request fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "AI_UPSTREAM_ERROR",
              message: "Unable to get a response from the AI assistant right now.",
            },
          }),
          { status: 502 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            reply: "Recovered response from assistant.",
            model: "gemini-2.5-flash",
            timestamp: new Date().toISOString(),
          }),
          { status: 200 }
        )
      );

    render(<AssistantPage />);

    const input = screen.getByLabelText("Ask SmogShield AI Assistant");
    fireEvent.change(input, { target: { value: "What does US AQI mean?" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Assistant request failed"
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(
        screen.getByText("Recovered response from assistant.")
      ).toBeInTheDocument();
    });
  });

  it("renders formatted Markdown safely and unescapes backslash-escaped delimiters without raw HTML", () => {
    const { container } = render(
      <ChatMessage
        message={{
          id: "m1",
          role: "assistant",
          timestamp: "2026-11-28T19:00:00.000Z",
          content: [
            "## Indoor Protection",
            "Keep \\*\\*windows closed\\*\\* and use *HEPA* filtration.",
            "\\* Avoid strenuous outdoor exercise.",
            "\\* Check <script>alert(1)</script> safety.",
          ].join("\n"),
        }}
      />
    );

    expect(
      screen.getByRole("heading", { name: "Indoor Protection" })
    ).toBeInTheDocument();
    expect(screen.getByText("windows closed").tagName).toBe("STRONG");
    expect(screen.getByText("HEPA").tagName).toBe("EM");
    expect(
      screen.getByText("Avoid strenuous outdoor exercise.")
    ).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).not.toContain("\\*\\*");
  });

  it("uses live selected-location context and distinguishes observation vs fetched timestamps", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              latitude: 32.03933,
              longitude: 75.40318,
              timezone: "Asia/Kolkata",
              updatedAt: "2026-11-28T18:00",
              usAqi: 184,
              europeanAqi: 96,
              category: {
                id: "unhealthy",
                label: "Unhealthy",
                rangeLabel: "151–200",
                description: "Everyone may begin to experience health effects.",
                healthGuidance: "Limit prolonged outdoor exertion.",
              },
              pollutants: [
                {
                  key: "pm2_5",
                  label: "Fine Particulate Matter",
                  shortLabel: "PM2.5",
                  value: 102.4,
                  unit: "μg/m³",
                  description: "Fine particles",
                },
              ],
              source: "Open-Meteo",
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            reply: "Grounded reply for Gurdaspur.",
            model: "gemini-3.8-flash",
            timestamp: new Date().toISOString(),
          }),
          { status: 200 }
        )
      );

    render(
      <AirQualityProvider>
        <AssistantPage />
      </AirQualityProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Gurdaspur, Punjab, India/)).toBeInTheDocument();
    });

    expect(screen.getByText("Default location")).toBeInTheDocument();
    expect(screen.getByText(/US AQI: 184 \(Unhealthy\)/)).toBeInTheDocument();
    expect(screen.getByText(/Observation: 2026-11-28 18:00/)).toBeInTheDocument();
    expect(screen.getByText(/Fetched:/)).toBeInTheDocument();

    const contextSection = screen.getByLabelText("Air quality context");
    expect(contextSection.textContent).toContain("Gurdaspur, Punjab, India");
    expect(contextSection.textContent).not.toContain("IndiaUS AQI");

    const input = screen.getByLabelText("Ask SmogShield AI Assistant");
    fireEvent.change(input, { target: { value: "Is it safe outside?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => {
      expect(
        screen.getByText("Grounded reply for Gurdaspur.")
      ).toBeInTheDocument();
    });

    const assistantCall = fetchMock.mock.calls[1];
    const parsedBody = JSON.parse(String(assistantCall?.[1]?.body)) as {
      context?: {
        location?: { name?: string; admin1?: string; country?: string };
        airQuality?: { usAqi?: number };
      };
    };
    expect(parsedBody.context?.location?.name).toBe("Gurdaspur");
    expect(parsedBody.context?.location?.admin1).toBe("Punjab");
    expect(parsedBody.context?.location?.country).toBe("India");
    expect(parsedBody.context?.airQuality?.usAqi).toBe(184);
  });

  it("displays context-fetch error with retry and does not send stale AQI when airQuality is null", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "AIR_QUALITY_UPSTREAM_ERROR",
              message: "Open-Meteo service temporarily unavailable.",
            },
          }),
          { status: 502 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            reply: "General air quality guidance.",
            model: "gemini-3.8-flash",
            timestamp: new Date().toISOString(),
          }),
          { status: 200 }
        )
      );

    render(
      <AirQualityProvider>
        <AssistantPage />
      </AirQualityProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Open-Meteo service temporarily unavailable."
      );
    });

    expect(
      screen.getByRole("button", { name: "Retry" })
    ).toBeInTheDocument();

    const input = screen.getByLabelText("Ask SmogShield AI Assistant");
    fireEvent.change(input, { target: { value: "What should I do?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => {
      expect(
        screen.getByText("General air quality guidance.")
      ).toBeInTheDocument();
    });

    const assistantCall = fetchMock.mock.calls[1];
    const parsedBody = JSON.parse(String(assistantCall?.[1]?.body)) as {
      context?: { airQuality?: unknown };
    };
    expect(parsedBody.context?.airQuality).toBeNull();
  });

  it("disables Send and Enter submission while air-quality context is loading, then re-enables on completion", async () => {
    let resolveContext: ((value: Response) => void) | undefined;
    const contextPromise = new Promise<Response>((resolve) => {
      resolveContext = resolve;
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockReturnValueOnce(contextPromise)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            reply: "Context-ready response.",
            model: "gemini-3.8-flash",
            timestamp: new Date().toISOString(),
          }),
          { status: 200 }
        )
      );

    render(
      <AirQualityProvider>
        <AssistantPage />
      </AirQualityProvider>
    );

    expect(
      screen.getByText("Loading air-quality context before sending...")
    ).toBeInTheDocument();

    const input = screen.getByLabelText("Ask SmogShield AI Assistant");
    const sendBtn = screen.getByRole("button", { name: "Send message" });

    fireEvent.change(input, { target: { value: "Can I go for a walk?" } });
    expect(sendBtn).toBeDisabled();

    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveContext?.(
      new Response(
        JSON.stringify({
          data: {
            latitude: 32.03933,
            longitude: 75.40318,
            timezone: "Asia/Kolkata",
            updatedAt: "2026-11-28T18:00",
            usAqi: 90,
            europeanAqi: 55,
            category: {
              id: "moderate",
              label: "Moderate",
              rangeLabel: "51–100",
              description: "Moderate air quality.",
              healthGuidance: "Monitor symptoms.",
            },
            pollutants: [],
            source: "Open-Meteo",
          },
        }),
        { status: 200 }
      )
    );

    await waitFor(() => {
      expect(sendBtn).not.toBeDisabled();
    });

    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

    await waitFor(() => {
      expect(screen.getByText("Context-ready response.")).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("synchronizes Assistant context when user switches city on Dashboard without sending old city data", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              latitude: 32.03933,
              longitude: 75.40318,
              timezone: "Asia/Kolkata",
              updatedAt: "2026-11-28T18:00",
              usAqi: 165,
              europeanAqi: 88,
              category: {
                id: "unhealthy",
                label: "Unhealthy",
                rangeLabel: "151–200",
                description: "Unhealthy air quality.",
                healthGuidance: "Limit outdoor exertion.",
              },
              pollutants: [],
              source: "Open-Meteo",
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 1273294,
                name: "Delhi",
                latitude: 28.65,
                longitude: 77.23,
                country: "India",
                countryCode: "IN",
                admin1: "Delhi",
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              latitude: 28.65,
              longitude: 77.23,
              timezone: "Asia/Kolkata",
              updatedAt: "2026-11-28T19:00",
              usAqi: 210,
              europeanAqi: 112,
              category: {
                id: "very-unhealthy",
                label: "Very Unhealthy",
                rangeLabel: "201–300",
                description: "Health alert.",
                healthGuidance: "Avoid outdoor activity.",
              },
              pollutants: [],
              source: "Open-Meteo",
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            reply: "Delhi AQI is 210 (Very Unhealthy).",
            model: "gemini-3.8-flash",
            timestamp: new Date().toISOString(),
          }),
          { status: 200 }
        )
      );

    render(
      <AirQualityProvider>
        <AirQualityDashboard />
        <AssistantChat />
      </AirQualityProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("165");
    });

    const searchInput = screen.getByLabelText("Search city name");
    fireEvent.change(searchInput, { target: { value: "Delhi" } });
    fireEvent.submit(searchInput.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Delhi")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Delhi/i }));

    await waitFor(() => {
      expect(screen.getByTestId("us-aqi-value")).toHaveTextContent("210");
    });

    expect(
      screen.getByLabelText("Air quality context").textContent
    ).toContain("US AQI: 210 (Very Unhealthy)");

    const chatInput = screen.getByLabelText("Ask SmogShield AI Assistant");
    fireEvent.change(chatInput, { target: { value: "Is it safe outside?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => {
      expect(
        screen.getByText("Delhi AQI is 210 (Very Unhealthy).")
      ).toBeInTheDocument();
    });

    const assistantCall = fetchMock.mock.calls[3];
    const parsedBody = JSON.parse(String(assistantCall?.[1]?.body)) as {
      context?: {
        location?: { name?: string; country?: string };
        airQuality?: { usAqi?: number };
      };
    };
    expect(parsedBody.context?.location?.name).toBe("Delhi");
    expect(parsedBody.context?.location?.country).toBe("India");
    expect(parsedBody.context?.airQuality?.usAqi).toBe(210);
  });
});
