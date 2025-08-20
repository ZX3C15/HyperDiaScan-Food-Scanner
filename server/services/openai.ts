import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default-key"
});

interface NutritionData {
  sodium?: number;
  sugar?: number;
  totalCarbs?: number;
  totalFat?: number;
  saturatedFat?: number;
  fiber?: number;
  protein?: number;
  calories?: number;
}

interface HealthAnalysis {
  overallRating: 'good' | 'caution' | 'warning';
  sodiumRisk: 'low' | 'moderate' | 'high';
  sugarRisk: 'low' | 'moderate' | 'high';
  carbRisk: 'low' | 'moderate' | 'high';
}

export async function generateNutritionSummary(
  productName: string, 
  nutritionData: NutritionData, 
  analysis: HealthAnalysis
): Promise<string> {
  try {
    const prompt = `
You are a nutrition expert providing health advice for individuals managing hypertension and diabetes. 

Product: ${productName}
Nutrition Data: ${JSON.stringify(nutritionData)}
Risk Analysis: ${JSON.stringify(analysis)}

Please provide a concise, informative summary (2-3 sentences) that:
1. Highlights the main health concerns for hypertension and diabetes
2. Mentions specific nutrient amounts that are problematic
3. Gives actionable advice

Focus on sodium (for hypertension) and sugar/carbs (for diabetes). Keep the tone professional but accessible.

Respond with only the summary text, no additional formatting.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a nutrition expert specializing in hypertension and diabetes management. Provide clear, actionable health advice."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 200,
      temperature: 0.3,
    });

    return response.choices[0].message.content || generateFallbackSummary(nutritionData, analysis);

  } catch (error) {
    console.error("OpenAI API Error:", error);
    return generateFallbackSummary(nutritionData, analysis);
  }
}

function generateFallbackSummary(nutritionData: NutritionData, analysis: HealthAnalysis): string {
  const concerns = [];
  const positives = [];
  
  // Analyze sodium for hypertension
  if (nutritionData.sodium) {
    if (analysis.sodiumRisk === 'high') {
      const dailyPercent = Math.round((nutritionData.sodium / 2300) * 100);
      concerns.push(`This product contains ${nutritionData.sodium}mg of sodium (${dailyPercent}% of daily value), which is concerning for individuals managing hypertension. High sodium intake can elevate blood pressure and increase cardiovascular risk.`);
    } else if (analysis.sodiumRisk === 'moderate') {
      concerns.push(`Moderate sodium content of ${nutritionData.sodium}mg - monitor portion sizes if managing blood pressure.`);
    } else {
      positives.push(`Low sodium content (${nutritionData.sodium}mg) is heart-healthy.`);
    }
  }
  
  // Analyze sugar for diabetes
  if (nutritionData.sugar) {
    if (analysis.sugarRisk === 'high') {
      concerns.push(`High sugar content of ${nutritionData.sugar}g per serving can cause rapid blood glucose spikes, making it challenging for diabetes management. Consider consuming smaller portions or pairing with protein/fiber.`);
    } else if (analysis.sugarRisk === 'moderate') {
      concerns.push(`Moderate sugar content (${nutritionData.sugar}g) - consume mindfully if monitoring blood glucose.`);
    } else {
      positives.push(`Low sugar content (${nutritionData.sugar}g) supports stable blood glucose.`);
    }
  }
  
  // Analyze carbohydrates for diabetes
  if (nutritionData.totalCarbs) {
    if (analysis.carbRisk === 'high') {
      concerns.push(`High carbohydrate content of ${nutritionData.totalCarbs}g requires careful portion control and blood glucose monitoring for diabetes management.`);
    } else if (analysis.carbRisk === 'moderate') {
      concerns.push(`Moderate carbohydrates (${nutritionData.totalCarbs}g) - consider timing with meals and medication.`);
    }
  }
  
  // Add fiber information if available
  if (nutritionData.fiber && nutritionData.fiber >= 3) {
    positives.push(`Good fiber content (${nutritionData.fiber}g) helps slow sugar absorption and supports digestive health.`);
  }
  
  // Add protein information if available
  if (nutritionData.protein && nutritionData.protein >= 5) {
    positives.push(`Adequate protein (${nutritionData.protein}g) can help maintain stable blood sugar levels.`);
  }

  // Build comprehensive summary
  let summary = "";
  
  if (concerns.length > 0) {
    summary += concerns.join(" ");
    if (positives.length > 0) {
      summary += " However, " + positives.join(" ");
    }
    summary += " Consult with your healthcare provider about incorporating this food into your diet plan.";
  } else if (positives.length > 0) {
    summary = positives.join(" ") + " This product appears suitable for individuals managing hypertension and diabetes when consumed as part of a balanced diet.";
  } else {
    summary = "This product appears to have reasonable nutritional values. Consider the overall context of your daily nutrition goals and consult with healthcare providers for personalized advice.";
  }

  return summary;
}
