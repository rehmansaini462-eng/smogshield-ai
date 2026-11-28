import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { parseGeocodingResponse } from "@/lib/air-quality/geocoding";
import { parseAirQualityResponse } from "@/lib/air-quality/open-meteo";
import { GET as getGeocoding } from "@/app/api/geocoding/route";
import { GET as getAirQuality } from "@/app/api/air-quality/route";

describe("Open-Meteo response parsers", () => {
  it("parses valid geocoding results and handles empty results", () => {
    const parsed = parseGeocodingResponse({
      results: [
        {
          id: 1172451,
          name: "Lahore",
          latitude: 31.5497,
          longitude: 74.3436,
          country: "Pakistan",
          country_code: "PK",
          admin1: "Punjab",
        },
      ],
    });

    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      id: 1172451,
      name: "Lahore",
      country: "Pakistan",
      admin1: "Punjab",
    });

    expect(parseGeocodingResponse({})).toEqual([]);
  });

  it("parses air quality response and marks missing pollutants as null", () => {
    const parsed = parseAirQualityResponse({
      latitude: 31.55,
      longitude: 74.35,
      timezone: "Asia/Karachi",
      current_units: {
        pm2_5: "μg/m³",
        uv_index: "",
      },
      current: {
        time: "2026-11-28T17:00",
        us_aqi: 178,
        european_aqi: 92,
        pm2_5: 94.2,
        pm10: null,
        carbon_monoxide: 620,
      },
    });

    expect(parsed.usAqi).toBe(178);
    expect(parsed.category.id).toBe("unhealthy");
    expect(parsed.pollutants.find((p) => p.key === "pm2_5")?.value).toBe(94.2);
    expect(parsed.pollutants.find((p) => p.key === "pm10")?.value).toBeNull();
    expect(
      parsed.pollutants.find((p) => p.key === "sulphur_dioxide")?.value
    ).toBeNull();
    expect(parsed.pollutants.find((p) => p.key === "uv_index")?.unit).toBe(
      "Index"
    );
  });

  it("throws when current air quality block is missing", () => {
    expect(() =>
      parseAirQualityResponse({
        latitude: 31.55,
        longitude: 74.35,
      })
    ).toThrow("Current air quality measurements are unavailable");
  });
});

describe("API routes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("GET /api/geocoding returns 400 on invalid query", async () => {
    const req = new NextRequest("http://localhost/api/geocoding?name=a");
    const res = await getGeocoding(req);
    expect(res.status).toBe(400);
  });

  it("GET /api/geocoding returns 200 with mocked upstream results", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 2643743,
              name: "London",
              latitude: 51.50853,
              longitude: -0.12574,
              country: "United Kingdom",
              country_code: "GB",
              admin1: "England",
            },
          ],
        }),
        { status: 200 }
      )
    );

    const req = new NextRequest("http://localhost/api/geocoding?name=London");
    const res = await getGeocoding(req);
    const body = (await res.json()) as { results: Array<{ name: string }> };

    expect(res.status).toBe(200);
    expect(body.results[0]?.name).toBe("London");
  });

  it("GET /api/air-quality returns 400 on invalid coordinates", async () => {
    const req = new NextRequest(
      "http://localhost/api/air-quality?latitude=95&longitude=74"
    );
    const res = await getAirQuality(req);
    expect(res.status).toBe(400);
  });

  it("GET /api/air-quality returns 502 on upstream failure without leaking details", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("upstream crash", { status: 503 })
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality?latitude=31.55&longitude=74.34"
    );
    const res = await getAirQuality(req);
    const body = (await res.json()) as { error: { code: string } };

    expect(res.status).toBe(502);
    expect(body.error.code).toBe("AIR_QUALITY_UPSTREAM_ERROR");
  });

  it("GET /api/air-quality bypasses cache when fresh=1 is provided", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          latitude: 31.55,
          longitude: 74.34,
          timezone: "Asia/Karachi",
          current: {
            time: "2026-11-28T18:00",
            us_aqi: 142,
            european_aqi: 75,
            pm2_5: 55.1,
          },
        }),
        { status: 200 }
      )
    );

    const req = new NextRequest(
      "http://localhost/api/air-quality?latitude=31.55&longitude=74.34&fresh=1"
    );
    const res = await getAirQuality(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ cache: "no-store" })
    );
  });
});
