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

    return response.choices[0].message.content || "Unable to generate nutrition summary at this time.";

  } catch (error) {
    console.error("OpenAI API Error:", error);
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

  return `This product has ${issues.join(', ')}. Consider alternatives or consume in moderation for better health management.`;
}
