/** Picks the readable reason out of an API error body (FastAPI `detail` or our `message`). */
export function apiErrorText(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const body = data as { detail?: unknown; message?: unknown };
    if (typeof body.detail === "string" && body.detail.trim()) return body.detail;
    if (typeof body.message === "string" && body.message.trim()) return body.message;
  }
  return fallback;
}
