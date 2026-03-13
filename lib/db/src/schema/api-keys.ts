import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const apiKeysTable = pgTable("api_keys", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  encryptedKey: text("encrypted_key").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  dailyRequestCount: integer("daily_request_count").default(0).notNull(),
  minuteRequestCount: integer("minute_request_count").default(0).notNull(),
  lastMinuteAt: timestamp("last_minute_at").defaultNow().notNull(),
  lastResetAt: timestamp("last_reset_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertApiKeySchema = createInsertSchema(apiKeysTable).omit({
  id: true,
  dailyRequestCount: true,
  minuteRequestCount: true,
  lastMinuteAt: true,
  lastResetAt: true,
  createdAt: true,
});
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;
export type ApiKey = typeof apiKeysTable.$inferSelect;
