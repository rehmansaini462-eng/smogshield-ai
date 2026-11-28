import { NextRequest, NextResponse } from "next/server";
import { coordinatesQuerySchema } from "@/lib/validation/air-quality";
import { fetchCurrentAirQuality } from "@/lib/air-quality/open-meteo";
import { AirQualityServiceError } from "@/lib/air-quality/errors";

export async function GET(request: NextRequest) {
  const rawLatitude = request.nextUrl.searchParams.get("latitude") ?? "";
  const rawLongitude = request.nextUrl.searchParams.get("longitude") ?? "";
  const freshParam = request.nextUrl.searchParams.get("fresh");
  const bypassCache = freshParam === "1" || freshParam === "true";

  const validation = coordinatesQuerySchema.safeParse({
    latitude: rawLatitude,
    longitude: rawLongitude,
  });

  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    return NextResponse.json(
      {
        error: {
          code: "INVALID_COORDINATES",
          message: firstIssue?.message ?? "Invalid latitude or longitude.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const data = await fetchCurrentAirQuality(
      validation.data.latitude,
      validation.data.longitude,
      {
        signal: request.signal,
        bypassCache,
      }
    );
    return NextResponse.json(
      { data },
      {
        status: 200,
        headers: {
          "Cache-Control": bypassCache
            ? "no-store"
            : "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    if (error instanceof AirQualityServiceError) {
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message: error.message,
          },
        },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Unable to retrieve air quality data right now.",
        },
      },
      { status: 500 }
    );
  }
}
