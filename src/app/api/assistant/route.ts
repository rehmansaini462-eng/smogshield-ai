import { NextRequest, NextResponse } from "next/server";
import { assistantRequestSchema } from "@/lib/validation/assistant";
import { generateAssistantReply } from "@/lib/ai/gemini";
import { AirQualityServiceError } from "@/lib/air-quality/errors";

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 }
    );
  }

  const validation = assistantRequestSchema.safeParse(rawBody);
  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    return NextResponse.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: firstIssue?.message ?? "Invalid assistant request.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const result = await generateAssistantReply({
      message: validation.data.message,
      history: validation.data.history,
      context: validation.data.context,
      signal: request.signal,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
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
          message: "Unable to process your request right now.",
        },
      },
      { status: 500 }
    );
  }
}
