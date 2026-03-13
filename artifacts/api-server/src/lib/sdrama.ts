import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { decrypt } from "./crypto";

const SDRAMA_BASE = "https://api-short.stor.co.id";

export async function getSdramaApiKey(): Promise<string | null> {
  const result = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "sdrama_api_key"))
    .limit(1);

  if (result.length === 0 || !result[0].value) return null;

  try {
    return decrypt(result[0].value);
  } catch {
    return null;
  }
}

export async function sdramaFetch(
  path: string,
  queryParams?: Record<string, string | undefined>
): Promise<{ status: number; data: unknown }> {
  const apiKey = await getSdramaApiKey();
  if (!apiKey) {
    return { status: 503, data: { error: "API key not configured. Please set it in admin panel." } };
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
