import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateNutritionSummary } from "./services/openai";

export async function registerRoutes(app: Express): Promise<Server> {
  // Nutrition analysis endpoint
  app.post("/api/analyze-nutrition", async (req, res) => {
    try {
      const { productName, nutritionData, analysis } = req.body;
      
      if (!productName || !nutritionData || !analysis) {
        return res.status(400).json({ 
          message: "Missing required fields: productName, nutritionData, analysis" 
        });
      }

      const summary = await generateNutritionSummary(productName, nutritionData, analysis);
      
      res.json({ summary });
    } catch (error) {
      console.error("Nutrition analysis error:", error);
      res.status(500).json({ message: "Failed to analyze nutrition data" });
    }
  });

  // Health endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "HyperDiaScan API" });
  });

  const httpServer = createServer(app);
  return httpServer;
}
