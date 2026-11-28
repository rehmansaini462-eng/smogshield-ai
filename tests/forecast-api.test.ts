import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getForecast } from "@/app/api/air-quality/forecast/route";

describe("GET /api/air-quality/forecast", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 400 INVALID_COORDINATES for missing, non-numeric, and out-of-range coordinates", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const invalidUrls = [
      "http://localhost/api/air-quality/forecast",
      "http://localhost/api/air-quality/forecast?latitude=abc&longitude=75.4",
      "http://localhost/api/air-quality/forecast?latitude=95&longitude=75.4",
      "http://localhost/api/air-quality/forecast?latitude=32.04&longitude=-181",
    ];

    for (const url of invalidUrls) {
      const res = await getForecast(new NextRequest(url));
      const body = (await res.json()) as {
        data?: unknown;
        error: { code: string };
      };

      expect(res.status).toBe(400);
      expect(body.data).toBeUndefined();
      expect(body.error.code).toBe("INVALID_COORDINATES");
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns 200 with 24-hour forecast data and preserves null values", async () => {
    const times = Array.from({ length: 24 }, (_, i) => {
      const hh = String(i).padStart(2, "0");
      return `2026-11-28T${hh}:00`;
    });
    const usAqi = times.map((_, i) => (i === 5 ? null : 60 + i));

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          latitude: 32.04,
          longitude: 75.4,
          timezone: "Asia/Kolkata",
          hourly: {
            time: times,
            us_aqi: usAqi,
            pm2_5: times.map(() => 24.5),
            pm10: times.map(() => null),
          },
        }),
        { status: 200 }
      )
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality/forecast?latitude=32.03933&longitude=75.40318"
    );
    const res = await getForecast(req);
    const body = (await res.json()) as {
      data: {
        timezone: string;
        source: string;
        hourly: Array<{
          time: string;
          usAqi: number | null;
          pm10: number | null;
          uvIndex: number | null;
        }>;
      };
    };

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe(
      "public, s-maxage=300, stale-while-revalidate=600"
    );
    expect(body.data.source).toBe("Open-Meteo");
    expect(body.data.timezone).toBe("Asia/Kolkata");
    expect(body.data.hourly).toHaveLength(24);
    expect(body.data.hourly[5]?.usAqi).toBeNull();
    expect(body.data.hourly[0]?.pm10).toBeNull();
    expect(body.data.hourly[0]?.uvIndex).toBeNull();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("forecast_hours=24"),
      expect.objectContaining({ method: "GET" })
    );
  });

  it("bypasses cache when fresh=1 is provided", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          latitude: 32.04,
          longitude: 75.4,
          hourly: {
            time: ["2026-11-28T10:00"],
            us_aqi: [72],
          },
        }),
        { status: 200 }
      )
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality/forecast?latitude=32.04&longitude=75.4&fresh=1"
    );
    const res = await getForecast(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ cache: "no-store" })
    );
  });

  it("returns 504 FORECAST_TIMEOUT on upstream TimeoutError", async () => {
    const timeoutErr = Object.assign(new Error("Timed out"), {
      name: "TimeoutError",
    });
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(timeoutErr);

    const req = new NextRequest(
      "http://localhost/api/air-quality/forecast?latitude=32.04&longitude=75.4"
    );
    const res = await getForecast(req);
    const body = (await res.json()) as {
      data?: unknown;
      error: { code: string };
    };

    expect(res.status).toBe(504);
    expect(body.data).toBeUndefined();
    expect(body.error.code).toBe("FORECAST_TIMEOUT");
  });

  it("returns 502 FORECAST_UNREACHABLE on network TypeError", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new TypeError("Failed to fetch")
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality/forecast?latitude=32.04&longitude=75.4"
    );
    const res = await getForecast(req);
    const body = (await res.json()) as {
      data?: unknown;
      error: { code: string };
    };

    expect(res.status).toBe(502);
    expect(body.data).toBeUndefined();
    expect(body.error.code).toBe("FORECAST_UNREACHABLE");
  });

  it("returns 502 FORECAST_UPSTREAM_ERROR on non-OK HTTP status without leaking upstream text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("SENSITIVE_UPSTREAM_STACK_TRACE", { status: 503 })
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality/forecast?latitude=32.04&longitude=75.4"
    );
    const res = await getForecast(req);
    const body = (await res.json()) as {
      data?: unknown;
      error: { code: string; message: string };
    };

    expect(res.status).toBe(502);
    expect(body.data).toBeUndefined();
    expect(body.error.code).toBe("FORECAST_UPSTREAM_ERROR");
    expect(body.error.message).not.toContain("SENSITIVE_UPSTREAM_STACK_TRACE");
  });

  it("returns 502 FORECAST_INVALID_JSON on malformed upstream JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("{invalid-json", { status: 200 })
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality/forecast?latitude=32.04&longitude=75.4"
    );
    const res = await getForecast(req);
    const body = (await res.json()) as {
      data?: unknown;
      error: { code: string };
    };

    expect(res.status).toBe(502);
    expect(body.data).toBeUndefined();
    expect(body.error.code).toBe("FORECAST_INVALID_JSON");
  });

  it("returns 502 FORECAST_MALFORMED_RESPONSE on schema validation failure", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          latitude: 32.04,
          longitude: 75.4,
          hourly: {
            time: ["2026-11-28T08:00", "2026-11-28T09:00"],
            us_aqi: [60],
          },
        }),
        { status: 200 }
      )
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality/forecast?latitude=32.04&longitude=75.4"
    );
    const res = await getForecast(req);
    const body = (await res.json()) as {
      data?: unknown;
      error: { code: string };
    };

    expect(res.status).toBe(502);
    expect(body.data).toBeUndefined();
    expect(body.error.code).toBe("FORECAST_MALFORMED_RESPONSE");
  });
});
