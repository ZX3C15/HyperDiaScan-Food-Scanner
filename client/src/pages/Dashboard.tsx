import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, orderBy, limit, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import BottomNavigation from '@/components/BottomNavigation';
import { Camera, LogOut, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface NutritionScan {
  id: string;
  productName: string;
  nutritionData: any;
  healthAnalysis: {
    overallRating: 'good' | 'caution' | 'warning';
  };
  scannedAt: string;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: recentScans, refetch } = useQuery({
    queryKey: ['recentScans', user?.id],
    queryFn: async () => {
      console.log('🔍 [Dashboard] Fetching recent scans for user:', user?.id);
      if (!user) {
        console.log('⚠️ [Dashboard] No user found, returning empty array');
        return [];
      }
      
      try {
        // Try Firestore first
        console.log('📊 [Dashboard] Attempting Firestore query for user:', user.id);
        const scansQuery = query(
          collection(db, 'nutritionScans'),
          where('userId', '==', user.id),
          orderBy('scannedAt', 'desc'),
          limit(3)
        );
        
        const snapshot = await getDocs(scansQuery);
        console.log('✅ [Dashboard] Firestore query successful, found', snapshot.docs.length, 'scans');
        const firestoreScans = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as NutritionScan[];
        console.log('📋 [Dashboard] Returning Firestore scans:', firestoreScans);
        return firestoreScans;
      } catch (firestoreError: any) {
        console.error('❌ [Dashboard] Firestore error details:', {
          message: firestoreError.message,
          code: firestoreError.code,
          name: firestoreError.name,
          stack: firestoreError.stack
        });
        console.warn('⚠️ [Dashboard] Firestore unavailable, using localStorage:', firestoreError);
        
        // Fallback to localStorage
        const localScans = JSON.parse(localStorage.getItem('nutritionScans') || '[]');
        const filteredScans = localScans
          .filter((scan: any) => scan.userId === user.id)
          .slice(0, 3) as NutritionScan[];
        console.log('💾 [Dashboard] Returning localStorage scans:', filteredScans.length, 'scans');
        return filteredScans;
      }
    },
    enabled: !!user,
  });

  const handleDeleteScan = async (scanId: string) => {
    try {
      // Try to delete from Firestore first
      try {
        await deleteDoc(doc(db, 'nutritionScans', scanId));
      } catch (firestoreError) {
        // Fallback to localStorage deletion
        const localScans = JSON.parse(localStorage.getItem('nutritionScans') || '[]');
        const updatedScans = localScans.filter((scan: any) => scan.id !== scanId);
        localStorage.setItem('nutritionScans', JSON.stringify(updatedScans));
      }
      
      refetch();
      toast({ title: "Success", description: "Scan deleted successfully" });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to delete scan",
        variant: "destructive"
      });
    }
  };

  const getRatingIcon = (rating: string) => {
    switch (rating) {
      case 'good': return '✅';
      case 'caution': return '⚠️';
      case 'warning': return '❌';
      default: return '⚠️';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    if (diffInHours < 48) return '1 day ago';
    return `${Math.floor(diffInHours / 24)} days ago`;
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome! {user?.displayName || 'User'}
            </h1>
            <p className="text-gray-600">Track your nutrition and health goals</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            className="text-gray-500 hover:text-gray-700"
          >
            <LogOut size={24} />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 py-6">
        {/* Quick Scan Card */}
        <Card className="shadow-lg mb-6">
          <CardContent className="pt-6 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-brand-500 rounded-full mb-4">
              <Camera className="text-white" size={32} />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Scan Nutrition Label</h2>
            <p className="text-gray-600 mb-4">Take a photo to analyze nutrition content</p>
            <Button
              onClick={() => setLocation('/scan')}
              className="bg-brand-500 hover:bg-brand-600"
            >
              Start Scanning
            </Button>
          </CardContent>
        </Card>

        {/* Recent Scans */}
        <Card className="shadow-lg">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Recent Scans</h3>
              <Button
                variant="link"
                onClick={() => setLocation('/history')}
                className="text-brand-500 hover:text-brand-600 p-0 h-auto text-sm font-medium"
              >
                View All
              </Button>
            </div>

            <div className="space-y-3">
              {recentScans && recentScans.length > 0 ? (
                recentScans.map((scan) => (
                  <div key={scan.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                        <span className="text-gray-500 text-xs">IMG</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {scan.productName || 'Unknown Product'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {formatDate(scan.scannedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">
                        {getRatingIcon(scan.healthAnalysis?.overallRating)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteScan(scan.id)}
                        className="text-gray-400 hover:text-red-500 h-8 w-8"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">No scans yet. Start by scanning your first nutrition label!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <BottomNavigation />
    </div>
  );
}
