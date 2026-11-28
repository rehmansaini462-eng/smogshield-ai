import { describe, expect, it } from "vitest";
import { classifyUsAqi } from "@/lib/air-quality/aqi";

describe("classifyUsAqi", () => {
  it("classifies Good (0-50)", () => {
    expect(classifyUsAqi(0).id).toBe("good");
    expect(classifyUsAqi(50).id).toBe("good");
  });

  it("classifies Moderate (51-100)", () => {
    expect(classifyUsAqi(51).id).toBe("moderate");
    expect(classifyUsAqi(100).id).toBe("moderate");
  });

  it("classifies Unhealthy for Sensitive Groups (101-150)", () => {
    expect(classifyUsAqi(101).id).toBe("sensitive");
    expect(classifyUsAqi(150).id).toBe("sensitive");
  });

  it("classifies Unhealthy (151-200)", () => {
    expect(classifyUsAqi(151).id).toBe("unhealthy");
    expect(classifyUsAqi(200).id).toBe("unhealthy");
  });

  it("classifies Very Unhealthy (201-300)", () => {
    expect(classifyUsAqi(201).id).toBe("very-unhealthy");
    expect(classifyUsAqi(300).id).toBe("very-unhealthy");
  });

  it("classifies Hazardous (301-500)", () => {
    expect(classifyUsAqi(301).id).toBe("hazardous");
    expect(classifyUsAqi(500).id).toBe("hazardous");
  });

  it("returns unavailable for null, undefined, NaN, and out-of-range values", () => {
    expect(classifyUsAqi(null).id).toBe("unavailable");
    expect(classifyUsAqi(undefined).id).toBe("unavailable");
    expect(classifyUsAqi(Number.NaN).id).toBe("unavailable");
    expect(classifyUsAqi(-1).id).toBe("unavailable");
    expect(classifyUsAqi(501).id).toBe("unavailable");
  });
});
