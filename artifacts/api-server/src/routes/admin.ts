import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "crypto";
import { db, settingsTable, adminSessionsTable } from "@workspace/db";
import { eq, gt } from "drizzle-orm";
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

export default router;
