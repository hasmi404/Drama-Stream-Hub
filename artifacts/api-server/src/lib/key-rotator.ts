import { db, apiKeysTable } from "@workspace/db";
import { eq, and, gt, asc } from "drizzle-orm";
import { decrypt } from "./crypto";

const DAILY_LIMIT = 86400;
const MINUTE_LIMIT = 60;

function isNewDay(lastResetAt: Date): boolean {
  const now = new Date();
  return (
    now.getUTCFullYear() !== lastResetAt.getUTCFullYear() ||
    now.getUTCMonth() !== lastResetAt.getUTCMonth() ||
    now.getUTCDate() !== lastResetAt.getUTCDate()
  );
}

function isNewMinute(lastMinuteAt: Date): boolean {
  const now = Date.now();
  return now - lastMinuteAt.getTime() >= 60_000;
}

export async function getNextApiKey(): Promise<string | null> {
  const allActive = await db
    .select()
    .from(apiKeysTable)
    .where(eq(apiKeysTable.isActive, true))
    .orderBy(asc(apiKeysTable.dailyRequestCount));

  if (allActive.length === 0) return null;

  for (const key of allActive) {
    const needsDailyReset = isNewDay(key.lastResetAt);
    const effectiveDailyCount = needsDailyReset ? 0 : key.dailyRequestCount;

    if (effectiveDailyCount >= DAILY_LIMIT) continue;

    const needsMinuteReset = isNewMinute(key.lastMinuteAt);
    const effectiveMinuteCount = needsMinuteReset ? 0 : key.minuteRequestCount;

    if (effectiveMinuteCount >= MINUTE_LIMIT) continue;

    const now = new Date();

    const newDailyCount = effectiveDailyCount + 1;
    const newMinuteCount = effectiveMinuteCount + 1;

    await db
      .update(apiKeysTable)
      .set({
        dailyRequestCount: newDailyCount,
        minuteRequestCount: newMinuteCount,
        lastMinuteAt: needsMinuteReset ? now : key.lastMinuteAt,
        lastResetAt: needsDailyReset ? now : key.lastResetAt,
      })
      .where(eq(apiKeysTable.id, key.id));

    try {
      return decrypt(key.encryptedKey);
    } catch {
      continue;
    }
  }

  return null;
}

export async function resetDailyCountsIfNeeded(): Promise<void> {
  const keys = await db.select().from(apiKeysTable);
  const now = new Date();
  for (const key of keys) {
    if (isNewDay(key.lastResetAt)) {
      await db
        .update(apiKeysTable)
        .set({ dailyRequestCount: 0, lastResetAt: now })
        .where(eq(apiKeysTable.id, key.id));
    }
  }
}
