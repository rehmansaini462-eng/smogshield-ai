import { describe, expect, it } from "vitest";
import {
  coordinatesQuerySchema,
  geocodingQuerySchema,
} from "@/lib/validation/air-quality";

describe("coordinatesQuerySchema", () => {
  it("accepts valid coordinates including boundaries", () => {
    expect(
      coordinatesQuerySchema.safeParse({
        latitude: "31.5497",
        longitude: "74.3436",
      }).success
    ).toBe(true);

    expect(
      coordinatesQuerySchema.safeParse({
        latitude: "-90",
        longitude: "180",
      }).success
    ).toBe(true);

    expect(
      coordinatesQuerySchema.safeParse({
        latitude: "0",
        longitude: "0",
      }).success
    ).toBe(true);
  });

  it("rejects empty, non-numeric, and out-of-range coordinates", () => {
    expect(
      coordinatesQuerySchema.safeParse({ latitude: "", longitude: "74" }).success
    ).toBe(false);
    expect(
      coordinatesQuerySchema.safeParse({ latitude: "abc", longitude: "74" })
        .success
    ).toBe(false);
    expect(
      coordinatesQuerySchema.safeParse({ latitude: "90.1", longitude: "74" })
        .success
    ).toBe(false);
    expect(
      coordinatesQuerySchema.safeParse({ latitude: "-91", longitude: "74" })
        .success
    ).toBe(false);
    expect(
      coordinatesQuerySchema.safeParse({ latitude: "31", longitude: "181" })
        .success
    ).toBe(false);
    expect(
      coordinatesQuerySchema.safeParse({ latitude: "31", longitude: "-180.5" })
        .success
    ).toBe(false);
    expect(
      coordinatesQuerySchema.safeParse({
        latitude: "Infinity",
        longitude: "74",
      }).success
    ).toBe(false);
  });
});

describe("geocodingQuerySchema", () => {
  it("accepts valid city names and rejects short or empty queries", () => {
    expect(geocodingQuerySchema.safeParse({ name: "Lahore" }).success).toBe(
      true
    );
    expect(geocodingQuerySchema.safeParse({ name: "  " }).success).toBe(false);
    expect(geocodingQuerySchema.safeParse({ name: "a" }).success).toBe(false);
  });
});
