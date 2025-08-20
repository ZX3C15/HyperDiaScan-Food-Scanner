import { type User, type InsertUser, type NutritionScan, type InsertNutritionScan } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createNutritionScan(scan: InsertNutritionScan): Promise<NutritionScan>;
  getNutritionScansByUser(userId: string): Promise<NutritionScan[]>;
  getNutritionScan(id: string): Promise<NutritionScan | undefined>;
  deleteNutritionScan(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private nutritionScans: Map<string, NutritionScan>;

  constructor() {
    this.users = new Map();
    this.nutritionScans = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      displayName: insertUser.displayName || null,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async createNutritionScan(insertScan: InsertNutritionScan): Promise<NutritionScan> {
    const id = randomUUID();
    const scan: NutritionScan = {
      ...insertScan,
      id,
      productName: insertScan.productName || null,
      ocrText: insertScan.ocrText || null,
      nutritionData: insertScan.nutritionData || null,
      healthAnalysis: insertScan.healthAnalysis || null,
      imageUrl: insertScan.imageUrl || null,
      scannedAt: new Date(),
    } as NutritionScan;
    this.nutritionScans.set(id, scan);
    return scan;
  }

  async getNutritionScansByUser(userId: string): Promise<NutritionScan[]> {
    return Array.from(this.nutritionScans.values())
      .filter((scan) => scan.userId === userId)
      .sort((a, b) => (b.scannedAt?.getTime() || 0) - (a.scannedAt?.getTime() || 0));
  }

  async getNutritionScan(id: string): Promise<NutritionScan | undefined> {
    return this.nutritionScans.get(id);
  }

  async deleteNutritionScan(id: string): Promise<boolean> {
    return this.nutritionScans.delete(id);
  }
}

export const storage = new MemStorage();
