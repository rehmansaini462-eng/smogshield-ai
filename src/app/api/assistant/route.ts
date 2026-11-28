import { NextRequest, NextResponse } from "next/server";
import { assistantRequestSchema } from "@/lib/validation/assistant";
import { generateAssistantReply } from "@/lib/ai/gemini";
import { AirQualityServiceError } from "@/lib/air-quality/errors";

export const MAX_BODY_BYTES = 32 * 1024; // 32 KiB (32,768 bytes)

type ReadBodyResult =
  | { success: true; data: unknown }
  | { success: false; response: NextResponse };

async function readAndParseBoundedJson(
  request: NextRequest,
  maxBytes: number = MAX_BODY_BYTES
): Promise<ReadBodyResult> {
  // 1. Check Content-Length when supplied
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        success: false,
        response: NextResponse.json(
          {
            error: {
              code: "PAYLOAD_TOO_LARGE",
              message: `Request body exceeds the maximum permitted size of ${maxBytes} bytes.`,
            },
          },
          { status: 413 }
        ),
      };
    }
  }

  // 2. Check signal before attempting stream read
  if (request.signal.aborted) {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: {
            code: "REQUEST_ABORTED",
            message: "Request was cancelled by the client.",
          },
        },
        { status: 499 }
      ),
    };
  }

  // 3. Handle absent or unusable body stream
  if (!request.body || request.body.locked) {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: {
            code: "INVALID_JSON",
            message: "Request body must be valid JSON.",
          },
        },
        { status: 400 }
      ),
    };
  }

  // 4. Read request body stream incrementally and enforce actual byte limit
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      if (request.signal.aborted) {
        await reader.cancel("Request aborted");
        return {
          success: false,
          response: NextResponse.json(
            {
              error: {
                code: "REQUEST_ABORTED",
                message: "Request was cancelled by the client.",
              },
            },
            { status: 499 }
          ),
        };
      }

      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel("Payload too large");
          return {
            success: false,
            response: NextResponse.json(
              {
                error: {
                  code: "PAYLOAD_TOO_LARGE",
                  message: `Request body exceeds the maximum permitted size of ${maxBytes} bytes.`,
                },
              },
              { status: 413 }
            ),
          };
        }
        chunks.push(value);
      }
    }
  } catch (err) {
    if (
      request.signal.aborted ||
      (typeof err === "object" &&
        err !== null &&
        "name" in err &&
        (err as { name?: unknown }).name === "AbortError")
    ) {
      return {
        success: false,
        response: NextResponse.json(
          {
            error: {
              code: "REQUEST_ABORTED",
              message: "Request was cancelled by the client.",
            },
          },
          { status: 499 }
        ),
      };
    }
    return {
      success: false,
      response: NextResponse.json(
        {
          error: {
            code: "INVALID_JSON",
            message: "Request body must be valid JSON.",
          },
        },
        { status: 400 }
      ),
    };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Reader lock already released if cancelled or closed
    }
  }

  // 5. Decode UTF-8 safely
  let text: string;
  try {
    const fullBuffer = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      fullBuffer.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const decoder = new TextDecoder("utf-8", { fatal: true });
    text = decoder.decode(fullBuffer);
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: {
            code: "INVALID_JSON",
            message: "Request body must be valid JSON.",
          },
        },
        { status: 400 }
      ),
    };
  }

  // 6. Parse JSON safely
  try {
    const parsed = JSON.parse(text);
    return { success: true, data: parsed };
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: {
            code: "INVALID_JSON",
            message: "Request body must be valid JSON.",
          },
        },
        { status: 400 }
      ),
    };
  }
}

export async function POST(request: NextRequest) {
  const bodyResult = await readAndParseBoundedJson(request, MAX_BODY_BYTES);
  if (!bodyResult.success) {
    return bodyResult.response;
  }

  const rawBody = bodyResult.data;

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
