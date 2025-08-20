import { useState, useRef } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { extractTextFromImage, parseNutritionText } from '@/lib/ocr';
import { analyzeNutrition, getAISummary } from '@/lib/nutrition-analysis';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import BottomNavigation from '@/components/BottomNavigation';
import { ArrowLeft, Camera } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Scan() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrText, setOcrText] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [showExtracted, setShowExtracted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => setPreviewImage(e.target?.result as string);
    reader.readAsDataURL(file);

    setIsProcessing(true);

    try {
      const text = await extractTextFromImage(file);
      setExtractedText(text);
      setShowExtracted(true);
      toast({ title: "Success", description: "Text extracted successfully" });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to extract text from image",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyzeNutrition = async () => {
    if (!extractedText || !user) return;

    setIsProcessing(true);

    try {
      const nutritionData = parseNutritionText(extractedText);
      const healthAnalysis = analyzeNutrition(nutritionData);
      
      // Get AI summary
      const productName = extractProductName(extractedText);
      const aiSummary = await getAISummary(productName, nutritionData, healthAnalysis);

      // Create scan data
      const scanData = {
        id: `scan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: user.id,
        productName,
        ocrText: extractedText,
        nutritionData,
        healthAnalysis: {
          ...healthAnalysis,
          aiSummary,
        },
        scannedAt: new Date().toISOString(),
      };

      // Try to save to Firestore, fallback to localStorage
      try {
        await addDoc(collection(db, 'nutritionScans'), scanData);
      } catch (firestoreError) {
        console.warn('Firestore unavailable, saving to localStorage:', firestoreError);
        
        // Save to localStorage as backup
        const existingScans = JSON.parse(localStorage.getItem('nutritionScans') || '[]');
        existingScans.unshift(scanData);
        // Keep only last 50 scans to prevent storage bloat
        if (existingScans.length > 50) {
          existingScans.splice(50);
        }
        localStorage.setItem('nutritionScans', JSON.stringify(existingScans));
        
        toast({ 
          title: "Scan Saved Locally", 
          description: "Scan saved to device storage (Firestore unavailable)"
        });
      }

      // Save data to sessionStorage as backup
      const analysisResults = {
        productName, 
        nutritionData, 
        healthAnalysis: { ...healthAnalysis, aiSummary }
      };
      sessionStorage.setItem('analysisResults', JSON.stringify(analysisResults));
      
      // Navigate to results with data
      setLocation('/results', { 
        state: analysisResults
      });
      
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to analyze nutrition data",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const extractProductName = (text: string): string => {
    // Simple product name extraction - look for common patterns
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    return lines[0]?.substring(0, 50) || 'Unknown Product';
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-6">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation('/dashboard')}
            className="mr-3 text-gray-500 hover:text-gray-700"
          >
            <ArrowLeft size={24} />
          </Button>
          <h1 className="text-xl font-bold text-gray-900">Scan Nutrition Label</h1>
        </div>
      </div>

      {/* Camera/Upload Section */}
      <div className="px-4 py-6">
        <Card className="shadow-lg">
          <CardContent className="pt-6 text-center">
            <div
              className="border-2 border-dashed border-gray-300 rounded-xl p-8 mb-4 hover:border-brand-500 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="mb-4">
                <Camera className="text-brand-500 mx-auto" size={48} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Take or Upload Photo</h3>
              <p className="text-gray-600 mb-4">Position the nutrition label clearly in frame</p>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                ref={fileInputRef}
                onChange={handleImageUpload}
              />
              <Button
                className="bg-brand-500 hover:bg-brand-600"
                disabled={isProcessing}
              >
                Choose Image
              </Button>
            </div>

            {/* Preview Area */}
            {previewImage && (
              <div className="mb-4">
                <img
                  src={previewImage}
                  alt="Nutrition label preview"
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
                {isProcessing && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500 mr-3"></div>
                      <p className="text-blue-700 font-medium">Processing image with OCR...</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Extracted Text Area */}
            {showExtracted && (
              <div>
                <h4 className="text-lg font-bold text-gray-900 mb-3">Extracted Nutrition Info</h4>
                <div className="bg-gray-50 rounded-lg p-4 text-left mb-4">
                  <Textarea
                    value={extractedText}
                    onChange={(e) => setExtractedText(e.target.value)}
                    rows={6}
                    className="border-none bg-transparent text-sm text-gray-700 resize-none"
                    placeholder="OCR extracted text will appear here..."
                  />
                </div>
                <Button
                  onClick={handleAnalyzeNutrition}
                  disabled={isProcessing}
                  className="bg-brand-500 hover:bg-brand-600"
                >
                  {isProcessing ? 'Analyzing...' : 'Analyze Nutrition'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <BottomNavigation />
    </div>
  );
}
