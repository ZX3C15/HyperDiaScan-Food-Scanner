import { apiRequest } from "./queryClient";

export interface NutritionData {
  sodium?: number;
  sugar?: number;
  totalCarbs?: number;
  totalFat?: number;
  saturatedFat?: number;
  fiber?: number;
  protein?: number;
  calories?: number;
}

export interface HealthAnalysis {
  overallRating: 'good' | 'caution' | 'warning';
  sodiumRisk: 'low' | 'moderate' | 'high';
  sugarRisk: 'low' | 'moderate' | 'high';
  carbRisk: 'low' | 'moderate' | 'high';
  aiSummary?: string;
}

// Rule-based analysis thresholds
const THRESHOLDS = {
  sodium: {
    low: 140,      // mg per serving
    moderate: 480, // mg per serving
  },
  sugar: {
    low: 6,        // g per serving
    moderate: 12,  // g per serving
  },
  carbs: {
    low: 15,       // g per serving
    moderate: 30,  // g per serving
  },
};

export function analyzeNutrition(nutritionData: NutritionData): HealthAnalysis {
  const sodiumRisk = getSodiumRisk(nutritionData.sodium);
  const sugarRisk = getSugarRisk(nutritionData.sugar);
  const carbRisk = getCarbRisk(nutritionData.totalCarbs);

  // Determine overall rating based on worst individual risk
  let overallRating: 'good' | 'caution' | 'warning' = 'good';
  
  if (sodiumRisk === 'high' || sugarRisk === 'high' || carbRisk === 'high') {
    overallRating = 'warning';
  } else if (sodiumRisk === 'moderate' || sugarRisk === 'moderate' || carbRisk === 'moderate') {
    overallRating = 'caution';
  }

  return {
    overallRating,
    sodiumRisk,
    sugarRisk,
    carbRisk,
  };
}

function getSodiumRisk(sodium?: number): 'low' | 'moderate' | 'high' {
  if (!sodium) return 'low';
  if (sodium <= THRESHOLDS.sodium.low) return 'low';
  if (sodium <= THRESHOLDS.sodium.moderate) return 'moderate';
  return 'high';
}

function getSugarRisk(sugar?: number): 'low' | 'moderate' | 'high' {
  if (!sugar) return 'low';
  if (sugar <= THRESHOLDS.sugar.low) return 'low';
  if (sugar <= THRESHOLDS.sugar.moderate) return 'moderate';
  return 'high';
}

function getCarbRisk(carbs?: number): 'low' | 'moderate' | 'high' {
  if (!carbs) return 'low';
  if (carbs <= THRESHOLDS.carbs.low) return 'low';
  if (carbs <= THRESHOLDS.carbs.moderate) return 'moderate';
  return 'high';
}

export async function getAISummary(productName: string, nutritionData: NutritionData, analysis: HealthAnalysis): Promise<string> {
  try {
    const response = await apiRequest('POST', '/api/analyze-nutrition', {
      productName,
      nutritionData,
      analysis,
    });
    
    const data = await response.json();
    return data.summary;
  } catch (error) {
    console.error('AI Summary Error:', error);
    return generateFallbackSummary(nutritionData, analysis);
  }
}

function generateFallbackSummary(nutritionData: NutritionData, analysis: HealthAnalysis): string {
  const issues = [];
  
  if (analysis.sodiumRisk === 'high') {
    issues.push(`high sodium content (${nutritionData.sodium}mg) which may increase blood pressure`);
  }
  
  if (analysis.sugarRisk === 'high') {
    issues.push(`high sugar content (${nutritionData.sugar}g) which can affect blood glucose levels`);
  }
  
  if (analysis.carbRisk === 'high') {
    issues.push(`high carbohydrate content (${nutritionData.totalCarbs}g) requiring careful portion management`);
  }

  if (issues.length === 0) {
    return "This product appears to have reasonable nutritional values for most dietary needs.";
  }

  return `This product has ${issues.join(', ')}. Consider alternatives or consume in moderation.`;
}
