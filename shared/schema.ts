import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const nutritionScans = pgTable("nutrition_scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  productName: text("product_name"),
  ocrText: text("ocr_text"),
  nutritionData: jsonb("nutrition_data").$type<{
    sodium?: number;
    sugar?: number;
    totalCarbs?: number;
    totalFat?: number;
    saturatedFat?: number;
    fiber?: number;
    protein?: number;
    calories?: number;
  }>(),
  healthAnalysis: jsonb("health_analysis").$type<{
    overallRating: 'good' | 'caution' | 'warning';
    sodiumRisk: 'low' | 'moderate' | 'high';
    sugarRisk: 'low' | 'moderate' | 'high';
    carbRisk: 'low' | 'moderate' | 'high';
    aiSummary?: string;
  }>(),
  imageUrl: text("image_url"),
  scannedAt: timestamp("scanned_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertNutritionScanSchema = createInsertSchema(nutritionScans).omit({
  id: true,
  scannedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertNutritionScan = z.infer<typeof insertNutritionScanSchema>;
export type NutritionScan = typeof nutritionScans.$inferSelect;
