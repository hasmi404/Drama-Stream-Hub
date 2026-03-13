import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "crypto";
import { db, settingsTable, adminSessionsTable, apiKeysTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { encrypt, decrypt } from "../lib/crypto";

const router: IRouter = Router();

function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error(
      "ADMIN_PASSWORD environment variable is required. Set it in Replit Secrets."
    );
  }
  return password;
}

async function isAuthenticated(req: Request): Promise<boolean> {
  const token = req.cookies?.admin_token;
  if (!token) return false;

  const sessions = await db
    .select()
    .from(adminSessionsTable)
    .where(eq(adminSessionsTable.token, token))
    .limit(1);

  if (sessions.length === 0) return false;
  if (new Date(sessions[0].expiresAt) < new Date()) {
    await db.delete(adminSessionsTable).where(eq(adminSessionsTable.token, token));
    return false;
  }
  return true;
}

router.post("/admin/login", async (req: Request, res: Response) => {
  try {
    const { password } = req.body;
    if (!password || password !== getAdminPassword()) {
      res.status(401).json({ success: false, message: "Invalid password" });
      return;
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await db.insert(adminSessionsTable).values({ token, expiresAt });

    res.cookie("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
      path: "/",
    });

    res.json({ success: true, message: "Login successful" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    res.status(500).json({ success: false, message });
  }
});

router.post("/admin/logout", async (req: Request, res: Response) => {
  const token = req.cookies?.admin_token;
  if (token) {
    await db.delete(adminSessionsTable).where(eq(adminSessionsTable.token, token));
  }
  res.clearCookie("admin_token", { path: "/" });
  res.json({ success: true, message: "Logged out" });
});

router.get("/admin/session", async (req: Request, res: Response) => {
  const authenticated = await isAuthenticated(req);
  res.json({ authenticated });
});

router.get("/admin/settings", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const result = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "sdrama_api_key"))
    .limit(1);

  if (result.length === 0 || !result[0].value) {
    res.json({ hasApiKey: false, apiKeyPreview: "" });
    return;
  }

  try {
    const decrypted = decrypt(result[0].value);
    const preview = decrypted.substring(0, 8) + "..." + decrypted.substring(decrypted.length - 4);
    res.json({ hasApiKey: true, apiKeyPreview: preview });
  } catch {
    res.json({ hasApiKey: false, apiKeyPreview: "" });
  }
});

router.put("/admin/settings", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { apiKey } = req.body;
  if (!apiKey || typeof apiKey !== "string" || apiKey.trim().length === 0) {
    res.status(400).json({ success: false, message: "API key is required" });
    return;
  }

  const encrypted = encrypt(apiKey.trim());

  const existing = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "sdrama_api_key"))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(settingsTable)
      .set({ value: encrypted, updatedAt: new Date() })
      .where(eq(settingsTable.key, "sdrama_api_key"));
  } else {
    await db.insert(settingsTable).values({
      key: "sdrama_api_key",
      value: encrypted,
    });
  }

  res.json({ success: true, message: "API key updated successfully" });
});

function maskKey(plainKey: string): string {
  if (plainKey.length <= 12) return "***";
  return plainKey.substring(0, 8) + "..." + plainKey.substring(plainKey.length - 4);
}

router.get("/admin/api-keys", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const keys = await db.select().from(apiKeysTable).orderBy(apiKeysTable.id);

  const data = keys.map((k: typeof apiKeysTable.$inferSelect) => {
    let keyPreview = "***";
    try {
      const plain = decrypt(k.encryptedKey);
      keyPreview = maskKey(plain);
    } catch {
    }
    return {
      id: k.id,
      name: k.name,
      keyPreview,
      isActive: k.isActive,
      dailyRequestCount: k.dailyRequestCount,
      minuteRequestCount: k.minuteRequestCount,
      createdAt: k.createdAt.toISOString(),
    };
  });

  res.json({
    data,
    totalKeys: keys.length,
    activeKeys: keys.filter((k: typeof apiKeysTable.$inferSelect) => k.isActive).length,
  });
});

router.post("/admin/api-keys", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, apiKey } = req.body;
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ success: false, message: "Name is required" });
    return;
  }
  if (!apiKey || typeof apiKey !== "string" || apiKey.trim().length === 0) {
    res.status(400).json({ success: false, message: "API key is required" });
    return;
  }

  const encrypted = encrypt(apiKey.trim());
  await db.insert(apiKeysTable).values({
    name: name.trim(),
    encryptedKey: encrypted,
    isActive: true,
  });

  res.json({ success: true, message: "API key added successfully" });
});

router.patch("/admin/api-keys/:id", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) {
    res.status(400).json({ success: false, message: "Invalid key ID" });
    return;
  }

  const existing = await db.select().from(apiKeysTable).where(eq(apiKeysTable.id, id)).limit(1);
  if (existing.length === 0) {
    res.status(404).json({ success: false, message: "API key not found" });
    return;
  }

  const { name, apiKey, isActive } = req.body;
  const updates: Partial<typeof apiKeysTable.$inferInsert> = {};

  if (name !== undefined && typeof name === "string" && name.trim().length > 0) {
    updates.name = name.trim();
  }
  if (apiKey !== undefined && typeof apiKey === "string" && apiKey.trim().length > 0) {
    updates.encryptedKey = encrypt(apiKey.trim());
  }
  if (isActive !== undefined && typeof isActive === "boolean") {
    updates.isActive = isActive;
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ success: false, message: "No valid fields to update" });
    return;
  }

  await db.update(apiKeysTable).set(updates).where(eq(apiKeysTable.id, id));
  res.json({ success: true, message: "API key updated" });
});

router.delete("/admin/api-keys/:id", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) {
    res.status(400).json({ success: false, message: "Invalid key ID" });
    return;
  }

  const existing = await db.select().from(apiKeysTable).where(eq(apiKeysTable.id, id)).limit(1);
  if (existing.length === 0) {
    res.status(404).json({ success: false, message: "API key not found" });
    return;
  }

  await db.delete(apiKeysTable).where(eq(apiKeysTable.id, id));
  res.json({ success: true, message: "API key deleted" });
});

// ── Affiliate settings ──────────────────────────────────────────────────────

async function getSetting(key: string): Promise<string | null> {
  const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, key)).limit(1);
  return rows.length > 0 ? rows[0].value : null;
}

async function setSetting(key: string, value: string): Promise<void> {
  const existing = await db.select().from(settingsTable).where(eq(settingsTable.key, key)).limit(1);
  if (existing.length > 0) {
    await db.update(settingsTable).set({ value, updatedAt: new Date() }).where(eq(settingsTable.key, key));
  } else {
    await db.insert(settingsTable).values({ key, value });
  }
}

router.get("/admin/affiliate", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const url = await getSetting("affiliate_url") ?? "";
  const intervalMinutes = parseInt(await getSetting("affiliate_interval_minutes") ?? "10", 10);
  const enabled = (await getSetting("affiliate_enabled")) === "true";
  res.json({ url, intervalMinutes, enabled });
});

router.post("/admin/affiliate", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { url, intervalMinutes, enabled } = req.body;
  if (typeof url !== "string") {
    res.status(400).json({ success: false, message: "url is required" });
    return;
  }
  const mins = parseInt(String(intervalMinutes), 10);
  if (isNaN(mins) || mins < 1) {
    res.status(400).json({ success: false, message: "intervalMinutes must be a positive integer" });
    return;
  }
  await setSetting("affiliate_url", url.trim());
  await setSetting("affiliate_interval_minutes", String(mins));
  await setSetting("affiliate_enabled", enabled === true ? "true" : "false");
  res.json({ success: true, message: "Affiliate settings saved" });
});

// Public endpoint — frontend reads this without auth
router.get("/public/affiliate-config", async (_req: Request, res: Response) => {
  const url = await getSetting("affiliate_url") ?? "";
  const intervalMinutes = parseInt(await getSetting("affiliate_interval_minutes") ?? "10", 10);
  const enabled = (await getSetting("affiliate_enabled")) === "true";
  res.json({ url, intervalMinutes, enabled });
});

// ── Blocked providers ───────────────────────────────────────────────────────

router.get("/admin/blocked-providers", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const raw = await getSetting("blocked_providers");
  const blocked: string[] = raw ? JSON.parse(raw) : [];
  res.json({ blocked });
});

router.post("/admin/blocked-providers", async (req: Request, res: Response) => {
  if (!(await isAuthenticated(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { blocked } = req.body;
  if (!Array.isArray(blocked)) {
    res.status(400).json({ success: false, message: "blocked must be an array of provider slugs" });
    return;
  }
  const filtered = blocked.filter((b): b is string => typeof b === "string" && b.trim().length > 0);
  await setSetting("blocked_providers", JSON.stringify(filtered));
  res.json({ success: true, message: "Blocked providers saved", blocked: filtered });
});

// Public endpoint — SDrama proxy + frontend can read this
router.get("/public/blocked-providers", async (_req: Request, res: Response) => {
  const raw = await getSetting("blocked_providers");
  const blocked: string[] = raw ? JSON.parse(raw) : [];
  res.json({ blocked });
});

export default router;
