/**
 * Safely parses a Fetch Response into a typed JSON object or null.
 * Protects against HTML error pages, truncated JSON, or malformed payloads.
 */
export async function safeParseJsonResponse<T = Record<string, unknown>>(
  response: Response
): Promise<T | null> {
  try {
    const text = await response.text();
    if (!text || text.trim() === "") {
      return null;
    }
    const parsed = JSON.parse(text) as unknown;
    if (typeof parsed === "object" && parsed !== null) {
      return parsed as T;
    }
    return null;
  } catch {
    return null;
  }
}
