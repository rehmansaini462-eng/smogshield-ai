import { describe, it, expect } from "vitest";
import { safeParseJsonResponse } from "@/lib/air-quality/client-parse";

describe("safeParseJsonResponse helper", () => {
  it("safely parses valid JSON object response", async () => {
    const mockResponse = new Response(JSON.stringify({ data: { aqi: 42 } }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    const result = await safeParseJsonResponse<{ data: { aqi: number } }>(mockResponse);
    expect(result).not.toBeNull();
    expect(result?.data.aqi).toBe(42);
  });

  it("returns null for malformed JSON without throwing", async () => {
    const mockResponse = new Response("<html><head><title>502 Bad Gateway</title></head><body>Bad Gateway</body></html>", {
      status: 502,
      headers: { "Content-Type": "text/html" },
    });
    const result = await safeParseJsonResponse(mockResponse);
    expect(result).toBeNull();
  });

  it("returns null for empty response body without throwing", async () => {
    const mockResponse = new Response("", { status: 200 });
    const result = await safeParseJsonResponse(mockResponse);
    expect(result).toBeNull();
  });

  it("returns null for non-object JSON values like primitives", async () => {
    const mockResponse = new Response("12345", {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    const result = await safeParseJsonResponse(mockResponse);
    expect(result).toBeNull();
  });
});
