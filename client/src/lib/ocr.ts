import Tesseract from 'tesseract.js';

export async function extractTextFromImage(imageFile: File): Promise<string> {
  try {
    const { data: { text } } = await Tesseract.recognize(
      imageFile,
      'eng',
      {
        logger: m => console.log(m)
      }
    );
    return text;
  } catch (error) {
    console.error('OCR Error:', error);
    throw new Error('Failed to extract text from image');
  }
}

export function parseNutritionText(ocrText: string) {
  const nutritionData: any = {};
  
  // Extract common nutrition values using regex patterns
  const patterns = {
    sodium: /sodium[:\s]*(\d+)\s*mg/i,
    sugar: /(?:total\s+sugars?|sugars?)[:\s]*(\d+)\s*g/i,
    totalCarbs: /(?:total\s+carbohydrate|carbohydrate)[:\s]*(\d+)\s*g/i,
    totalFat: /(?:total\s+fat|fat)[:\s]*(\d+)\s*g/i,
    saturatedFat: /saturated\s+fat[:\s]*(\d+)\s*g/i,
    fiber: /dietary\s+fiber[:\s]*(\d+)\s*g/i,
    protein: /protein[:\s]*(\d+)\s*g/i,
    calories: /calories[:\s]*(\d+)/i,
  };

  Object.entries(patterns).forEach(([key, pattern]) => {
    const match = ocrText.match(pattern);
    if (match) {
      nutritionData[key] = parseInt(match[1]);
    }
  });

  return nutritionData;
}
