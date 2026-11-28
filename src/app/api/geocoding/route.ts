import { NextRequest, NextResponse } from "next/server";
import { geocodingQuerySchema } from "@/lib/validation/air-quality";
import { searchCities } from "@/lib/air-quality/geocoding";
import { AirQualityServiceError } from "@/lib/air-quality/errors";

export async function GET(request: NextRequest) {
  const rawName = request.nextUrl.searchParams.get("name") ?? "";
  const validation = geocodingQuerySchema.safeParse({ name: rawName });

  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    return NextResponse.json(
      {
        error: {
          code: "INVALID_QUERY",
          message: firstIssue?.message ?? "Invalid city search query.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const results = await searchCities(validation.data.name, request.signal);
    return NextResponse.json(
      { results },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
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
          message: "Unable to complete city search right now.",
        },
      },
      { status: 500 }
    );
  }
}
