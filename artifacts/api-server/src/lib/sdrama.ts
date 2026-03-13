import { getNextApiKey } from "./key-rotator";

const SDRAMA_BASE = "https://api-short.stor.co.id";

export async function sdramaFetch(
  path: string,
  queryParams?: Record<string, string | undefined>
): Promise<{ status: number; data: unknown }> {
  const apiKey = await getNextApiKey();
  if (!apiKey) {
    return {
      status: 503,
      data: {
        error: "No active API keys available. Please add at least one API key in the admin panel.",
      },
    };
  }

  const url = new URL(path, SDRAMA_BASE);
  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, value);
      }
    }
  }

  try {
    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });

    const data = await response.json();
    return { status: response.status, data };
  } catch (error) {
    console.error("SDrama API error:", error);
    return { status: 502, data: { error: "Failed to fetch from SDrama API" } };
  }
}
