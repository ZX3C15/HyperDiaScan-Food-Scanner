import { useLocation } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import BottomNavigation from '@/components/BottomNavigation';
import { ArrowLeft, AlertTriangle, Clock, Droplets } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AnalysisData {
  productName: string;
  nutritionData: {
    sodium?: number;
    sugar?: number;
    totalCarbs?: number;
    totalFat?: number;
  };
  healthAnalysis: {
    overallRating: 'good' | 'caution' | 'warning';
    sodiumRisk: 'low' | 'moderate' | 'high';
    sugarRisk: 'low' | 'moderate' | 'high';
    carbRisk: 'low' | 'moderate' | 'high';
    aiSummary?: string;
  };
}

export default function Results() {
  const [, setLocation] = useLocation();
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);

  useEffect(() => {
    // Try to get data from navigation state or sessionStorage
    const navState = (window.history.state as any)?.state;
    if (navState && navState.productName) {
      setAnalysisData(navState);
    } else {
      // Fallback to sessionStorage or redirect to scan
      const savedData = sessionStorage.getItem('analysisResults');
      if (savedData) {
        setAnalysisData(JSON.parse(savedData));
      } else {
        // No data available, redirect to scan
        setLocation('/scan');
        return;
      }
    }
  }, [setLocation]);

  if (!analysisData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Loading analysis results...</p>
        </div>
      </div>
    );
  }

  const getRatingIcon = (rating: string) => {
    switch (rating) {
      case 'good': return '✅';
      case 'caution': return '⚠️';
      case 'warning': return '❌';
      default: return '⚠️';
    }
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'good': return 'text-green-600';
      case 'caution': return 'text-amber-600';
      case 'warning': return 'text-red-600';
      default: return 'text-amber-600';
    }
  };

  const getRatingBg = (rating: string) => {
    switch (rating) {
      case 'good': return 'bg-green-50 border-green-200';
      case 'caution': return 'bg-amber-50 border-amber-200';
      case 'warning': return 'bg-red-50 border-red-200';
      default: return 'bg-amber-50 border-amber-200';
    }
  };

  const getRiskAnalysis = (risk: string, nutrient: string, amount: number | undefined) => {
    const riskConfig = {
      low: { icon: '✅', bg: 'bg-green-50 border-green-200', text: 'text-green-800', label: 'text-green-600' },
      moderate: { icon: '⚠️', bg: 'bg-amber-50 border-amber-200', text: 'text-amber-800', label: 'text-amber-600' },
      high: { icon: '❌', bg: 'bg-red-50 border-red-200', text: 'text-red-800', label: 'text-red-600' },
    };

    const config = riskConfig[risk as keyof typeof riskConfig] || riskConfig.moderate;

    return (
      <div className={`border rounded-lg p-4 ${config.bg}`}>
        <div className="flex items-center justify-between mb-2">
          <h4 className={`font-bold ${config.text}`}>
            {nutrient} {nutrient.includes('Sodium') ? '(Hypertension Risk)' : nutrient.includes('Sugar') ? '(Diabetes Risk)' : ''}
          </h4>
          <span className="text-xl">{config.icon}</span>
        </div>
        <div className={`flex justify-between text-sm ${config.text}`}>
          <span>Content: {amount}{nutrient.includes('Sodium') ? 'mg' : 'g'}</span>
          {nutrient.includes('Sodium') && <span>Daily Value: 33%</span>}
        </div>
        <p className={`text-xs mt-2 ${config.label}`}>
          {risk === 'high' ? 'High content may pose health risks' : 
           risk === 'moderate' ? 'Moderate content - monitor portion size' : 
           'Healthy levels'}
        </p>
      </div>
    );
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
          <h1 className="text-xl font-bold text-gray-900">Analysis Results</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Overall Health Score */}
        <Card className="shadow-lg">
          <CardContent className="pt-6">
            <div className="text-center mb-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-100 rounded-full mb-3">
                <span className="text-3xl">{getRatingIcon(analysisData.healthAnalysis.overallRating)}</span>
              </div>
              <h2 className="text-xl font-bold text-gray-900">{analysisData.productName}</h2>
              <p className={`font-medium ${getRatingColor(analysisData.healthAnalysis.overallRating)}`}>
                {analysisData.healthAnalysis.overallRating === 'good' ? 'Good Choice' :
                 analysisData.healthAnalysis.overallRating === 'caution' ? 'Moderate Risk - Use with Caution' :
                 'High Risk - Not Recommended'}
              </p>
            </div>
            
            {/* AI Summary */}
            <div className={`border rounded-lg p-4 ${getRatingBg(analysisData.healthAnalysis.overallRating)}`}>
              <h3 className={`font-bold mb-2 ${getRatingColor(analysisData.healthAnalysis.overallRating).replace('text-', 'text-').replace('-600', '-800')}`}>
                AI Analysis Summary
              </h3>
              <p className={`text-sm leading-relaxed ${getRatingColor(analysisData.healthAnalysis.overallRating).replace('-600', '-700')}`}>
                {analysisData.healthAnalysis.aiSummary || 'AI analysis temporarily unavailable. Manual nutrition analysis shows the breakdown above.'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Analysis */}
        <Card className="shadow-lg">
          <CardContent className="pt-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Nutrition Breakdown</h3>
            
            <div className="space-y-4">
              {/* Sodium Analysis */}
              {getRiskAnalysis(analysisData.healthAnalysis.sodiumRisk, 'Sodium', analysisData.nutritionData.sodium)}
              
              {/* Sugar Analysis */}
              {getRiskAnalysis(analysisData.healthAnalysis.sugarRisk, 'Sugar', analysisData.nutritionData.sugar)}
              
              {/* Carbohydrates Analysis */}
              {getRiskAnalysis(analysisData.healthAnalysis.carbRisk, 'Total Carbohydrates', analysisData.nutritionData.totalCarbs)}
              
              {/* Fat Analysis - assuming good for this example */}
              {getRiskAnalysis('low', 'Total Fat', analysisData.nutritionData.totalFat)}
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="shadow-lg">
          <CardContent className="pt-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Health Recommendations</h3>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="text-amber-500 mt-1" size={20} />
                <p className="text-gray-700 text-sm">Consider low-sodium alternatives for better heart health</p>
              </div>
              <div className="flex items-start space-x-3">
                <Clock className="text-blue-500 mt-1" size={20} />
                <p className="text-gray-700 text-sm">Consume as post-workout snack to better utilize carbohydrates</p>
              </div>
              <div className="flex items-start space-x-3">
                <Droplets className="text-brand-500 mt-1" size={20} />
                <p className="text-gray-700 text-sm">Drink extra water due to high sodium content</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="text-center">
          <Button
            onClick={() => setLocation('/dashboard')}
            className="bg-brand-500 hover:bg-brand-600 px-8 py-3"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>

      <BottomNavigation />
    </div>
  );
}
