import { useAuth } from '@/hooks/use-auth';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, orderBy, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import BottomNavigation from '@/components/BottomNavigation';
import { useToast } from '@/hooks/use-toast';

interface NutritionScan {
  id: string;
  productName: string;
  nutritionData: {
    sodium?: number;
    sugar?: number;
    totalFat?: number;
    fiber?: number;
  };
  healthAnalysis: {
    overallRating: 'good' | 'caution' | 'warning';
  };
  scannedAt: string;
}

export default function History() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: scanHistory, refetch } = useQuery({
    queryKey: ['scanHistory', user?.id],
    queryFn: async () => {
      console.log('🔍 [History] Fetching scan history for user:', user?.id);
      if (!user) {
        console.log('⚠️ [History] No user found, returning empty array');
        return [];
      }
      
      try {
        // Try Firestore first
        console.log('📊 [History] Attempting Firestore query for user:', user.id);
        const scansQuery = query(
          collection(db, 'nutritionScans'),
          where('userId', '==', user.id),
          orderBy('scannedAt', 'desc')
        );
        
        const snapshot = await getDocs(scansQuery);
        console.log('✅ [History] Firestore query successful, found', snapshot.docs.length, 'scans');
        const firestoreScans = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as NutritionScan[];
        console.log('📋 [History] Returning Firestore scans:', firestoreScans);
        return firestoreScans;
      } catch (firestoreError: any) {
        console.error('❌ [History] Firestore error details:', {
          message: firestoreError.message,
          code: firestoreError.code,
          name: firestoreError.name,
          stack: firestoreError.stack
        });
        console.warn('⚠️ [History] Firestore unavailable, using localStorage:', firestoreError);
        
        // Fallback to localStorage
        const localScans = JSON.parse(localStorage.getItem('nutritionScans') || '[]');
        const filteredScans = localScans
          .filter((scan: any) => scan.userId === user.id)
          .sort((a: any, b: any) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()) as NutritionScan[];
        console.log('💾 [History] Returning localStorage scans:', filteredScans.length, 'scans');
        return filteredScans;
      }
    },
    enabled: !!user,
  });

  const handleClearHistory = async () => {
    if (!user || !scanHistory) return;
    
    try {
      try {
        // Try to delete from Firestore first
        const deletePromises = scanHistory.map(scan => 
          deleteDoc(doc(db, 'nutritionScans', scan.id))
        );
        await Promise.all(deletePromises);
      } catch (firestoreError) {
        // Fallback to localStorage clearing
        const localScans = JSON.parse(localStorage.getItem('nutritionScans') || '[]');
        const otherUserScans = localScans.filter((scan: any) => scan.userId !== user.id);
        localStorage.setItem('nutritionScans', JSON.stringify(otherUserScans));
      }
      
      refetch();
      toast({ title: "Success", description: "History cleared successfully" });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to clear history",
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
    if (diffInHours < 24) return `Today, ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    if (diffInHours < 48) return `Yesterday, ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    return `${Math.floor(diffInHours / 24)} days ago, ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Scan History</h1>
          {scanHistory && scanHistory.length > 0 && (
            <Button
              variant="link"
              onClick={handleClearHistory}
              className="text-red-500 hover:text-red-600 p-0 h-auto text-sm font-medium"
            >
              Clear All
            </Button>
          )}
        </div>
      </div>

      {/* History List */}
      <div className="px-4 py-6">
        <div className="space-y-4">
          {scanHistory && scanHistory.length > 0 ? (
            scanHistory.map((scan) => (
              <Card key={scan.id} className="shadow-lg">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                        <span className="text-gray-500 text-xs">IMG</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">
                          {scan.productName || 'Unknown Product'}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {formatDate(scan.scannedAt)}
                        </p>
                      </div>
                    </div>
                    <span className="text-2xl">
                      {getRatingIcon(scan.healthAnalysis?.overallRating)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs mb-3">
                    <div className="text-center">
                      <p className="text-gray-500">Sodium</p>
                      <p className={`font-bold ${
                        (scan.nutritionData?.sodium || 0) > 480 ? 'text-red-600' : 
                        (scan.nutritionData?.sodium || 0) > 140 ? 'text-amber-600' : 
                        'text-green-600'
                      }`}>
                        {scan.nutritionData?.sodium || 0}mg
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-gray-500">Sugar</p>
                      <p className={`font-bold ${
                        (scan.nutritionData?.sugar || 0) > 12 ? 'text-red-600' : 
                        (scan.nutritionData?.sugar || 0) > 6 ? 'text-amber-600' : 
                        'text-green-600'
                      }`}>
                        {scan.nutritionData?.sugar || 0}g
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-gray-500">Fat</p>
                      <p className="font-bold text-green-600">
                        {scan.nutritionData?.totalFat || 0}g
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      // In a real app, this would navigate to full details
                      toast({ title: "Feature", description: "Full analysis view coming soon!" });
                    }}
                  >
                    View Full Analysis
                  </Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12">
              <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-gray-400 text-2xl">📊</span>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">No Scans Yet</h3>
              <p className="text-gray-500 mb-6">Start scanning nutrition labels to see your history here!</p>
            </div>
          )}
        </div>
      </div>

      <BottomNavigation />
    </div>
  );
}
