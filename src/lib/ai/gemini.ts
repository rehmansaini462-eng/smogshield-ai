import { GoogleGenAI } from "@google/genai";
import { buildAssistantSystemInstruction } from "./system-instruction";
import { AirQualityServiceError, isAbortOrTimeoutError } from "@/lib/air-quality/errors";
import type {
  AssistantAirQualityContext,
  AssistantResponsePayload,
  ChatRole,
} from "@/types/assistant";

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = 25000;
const PRIMARY_RETRY_BACKOFF_MS = 400;

export interface GenerateAssistantReplyInput {
  message: string;
  history: Array<{ role: ChatRole; content: string }>;
  context?: AssistantAirQualityContext;
  signal?: AbortSignal;
}

interface UpstreamErrorInfo {
  status?: number;
  name: string;
}

function extractUpstreamErrorInfo(error: unknown): UpstreamErrorInfo {
  if (typeof error !== "object" || error === null) {
    return { name: "UnknownError" };
  }

  const record = error as { status?: unknown; name?: unknown };
  const status =
    typeof record.status === "number" && Number.isFinite(record.status)
      ? record.status
      : undefined;
  const name =
    typeof record.name === "string" && record.name.length > 0
      ? record.name
      : "Error";

  return { status, name };
}

function isServiceUnavailable503(error: unknown): boolean {
  return extractUpstreamErrorInfo(error).status === 503;
}

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function mapGeminiError(
  error: unknown,
  model: string
): AirQualityServiceError {
  if (error instanceof AirQualityServiceError) {
    return error;
  }

  if (isAbortOrTimeoutError(error)) {
    console.error("[SmogShield AI] Gemini request timed out", {
      category: "AI_TIMEOUT",
      model,
    });
    return new AirQualityServiceError(
      "AI_TIMEOUT",
      "The AI assistant took too long to respond. Please try again.",
      504
    );
  }

  const info = extractUpstreamErrorInfo(error);

  if (info.status === 401 || info.status === 403) {
    console.error("[SmogShield AI] Gemini authentication/permission error", {
      category: "AI_AUTH_ERROR",
      upstreamStatus: info.status,
      errorName: info.name,
      model,
    });
    return new AirQualityServiceError(
      "AI_AUTH_ERROR",
      "AI service authentication failed. Please verify the server GEMINI_API_KEY configuration.",
      502
    );
  }

  if (info.status === 404) {
    console.error("[SmogShield AI] Gemini model not found or unavailable", {
      category: "AI_MODEL_UNAVAILABLE",
      upstreamStatus: info.status,
      errorName: info.name,
      model,
    });
    return new AirQualityServiceError(
      "AI_MODEL_UNAVAILABLE",
      "The configured AI model is unavailable. Please update GEMINI_MODEL to a supported model such as gemini-3.8-flash.",
      502
    );
  }

  if (info.status === 429) {
    console.error("[SmogShield AI] Gemini rate limit or quota exceeded", {
      category: "AI_RATE_LIMITED",
      upstreamStatus: info.status,
      errorName: info.name,
      model,
    });
    return new AirQualityServiceError(
      "AI_RATE_LIMITED",
      "The AI assistant is temporarily rate-limited. Please wait a moment and try again.",
      429
    );
  }

  if (info.status === 503) {
    console.error("[SmogShield AI] Gemini service temporarily unavailable", {
      category: "AI_TEMPORARILY_UNAVAILABLE",
      upstreamStatus: info.status,
      errorName: info.name,
      model,
    });
    return new AirQualityServiceError(
      "AI_TEMPORARILY_UNAVAILABLE",
      "The AI service is experiencing temporary high demand. Please try again in a moment.",
      503
    );
  }

  if (info.status === 400) {
    console.error("[SmogShield AI] Gemini rejected request formatting", {
      category: "AI_BAD_REQUEST",
      upstreamStatus: info.status,
      errorName: info.name,
      model,
    });
    return new AirQualityServiceError(
      "AI_BAD_REQUEST",
      "The AI request could not be processed. Please rephrase and try again.",
      400
    );
  }

  console.error("[SmogShield AI] Gemini upstream failure", {
    category: "AI_UPSTREAM_ERROR",
    upstreamStatus: info.status ?? null,
    errorName: info.name,
    model,
  });

  return new AirQualityServiceError(
    "AI_UPSTREAM_ERROR",
    "Unable to get a response from the AI assistant right now.",
    502
  );
}

async function invokeModel(
  ai: GoogleGenAI,
  model: string,
  contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>,
  systemInstruction: string,
  abortSignal: AbortSignal
): Promise<AssistantResponsePayload> {
  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      abortSignal,
    },
  });

  const reply = response.text?.trim();
  if (!reply) {
    console.error("[SmogShield AI] Gemini returned an empty response", {
      category: "AI_EMPTY_RESPONSE",
      model,
    });
    throw new AirQualityServiceError(
      "AI_EMPTY_RESPONSE",
      "The AI assistant returned an empty response. Please try again.",
      502
    );
  }

  return {
    reply,
    model,
    timestamp: new Date().toISOString(),
  };
}

export async function generateAssistantReply(
  input: GenerateAssistantReplyInput
): Promise<AssistantResponsePayload> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.error("[SmogShield AI] Missing or placeholder GEMINI_API_KEY", {
      category: "AI_NOT_CONFIGURED",
    });
    throw new AirQualityServiceError(
      "AI_NOT_CONFIGURED",
      "The AI assistant is not configured on this server. Please set GEMINI_API_KEY.",
      503
    );
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const fallbackModel =
    process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL;
  const systemInstruction = buildAssistantSystemInstruction(input.context);

  const contents = [
    ...input.history.map((item) => ({
      role: item.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: item.content }],
    })),
    {
      role: "user" as const,
      parts: [{ text: input.message }],
    },
  ];

  const timeoutSignal = AbortSignal.timeout(GEMINI_TIMEOUT_MS);
  const combinedSignal = input.signal
    ? AbortSignal.any([input.signal, timeoutSignal])
    : timeoutSignal;

  const ai = new GoogleGenAI({ apiKey });

  // 1. Primary model attempt
  try {
    return await invokeModel(
      ai,
      primaryModel,
      contents,
      systemInstruction,
      combinedSignal
    );
  } catch (primaryError) {
    if (!isServiceUnavailable503(primaryError)) {
      throw mapGeminiError(primaryError, primaryModel);
    }

    console.warn("[SmogShield AI] Primary model 503; retrying once", {
      category: "AI_PRIMARY_RETRY",
      model: primaryModel,
      backoffMs: PRIMARY_RETRY_BACKOFF_MS,
    });
  }

  // 2. Single short-backoff retry on primary model
  try {
    await waitWithSignal(PRIMARY_RETRY_BACKOFF_MS, combinedSignal);
    return await invokeModel(
      ai,
      primaryModel,
      contents,
      systemInstruction,
      combinedSignal
    );
  } catch (retryError) {
    if (
      !isServiceUnavailable503(retryError) ||
      !fallbackModel ||
      fallbackModel === primaryModel
    ) {
      throw mapGeminiError(retryError, primaryModel);
    }

    console.warn("[SmogShield AI] Primary retry 503; trying fallback model", {
      category: "AI_FALLBACK_ATTEMPT",
      primaryModel,
      fallbackModel,
    });
  }

  // 3. Single fallback model attempt
  try {
    return await invokeModel(
      ai,
      fallbackModel,
      contents,
      systemInstruction,
      combinedSignal
    );
  } catch (fallbackError) {
    throw mapGeminiError(fallbackError, fallbackModel);
  }
}
