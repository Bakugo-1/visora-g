export function getApiUrl() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (apiUrl) return apiUrl.replace(/\/+$/, "");

  if (process.env.NODE_ENV === "production") {
    throw new Error("Production API URL is not configured. Set NEXT_PUBLIC_API_URL in the student Vercel project and redeploy.");
  }

  return "http://localhost:3001";
}

export async function readApiError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null) as { message?: string | string[] } | null;
  if (Array.isArray(body?.message)) return body.message.join(" ");
  if (body?.message) return body.message;
  return `${fallback} (HTTP ${response.status}).`;
}
