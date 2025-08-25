import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useWheel } from "@/hooks/use-wheel";
import { RCAnimation } from "@/components/ui/rc-animation";

interface SpinWheelProps {
  userId?: string;
  onCoinsUpdate?: () => void;
}

interface SpinStatus {
  spinsToday: number;
  maxSpins: number;
  nextSpinTime: string | null;
  canSpin: boolean;
}

interface SpinResult {
  spin: {
    id: string;
    reward: number;
    rewardType: 'coins' | 'bonus_spin';
  };
  result: {
    reward: number;
    type: 'coins' | 'bonus_spin';
  };
  newBalance: number;
}

export default function SpinWheel({ userId, onCoinsUpdate }: SpinWheelProps) {
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<SpinResult | null>(null);
  const [showAnimation, setShowAnimation] = useState(false);
  const [animationAmount, setAnimationAmount] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const { drawWheel, spinWheel } = useWheel(canvasRef);

  // Fetch spin status with live timer updates
  const { data: spinStatus, refetch: refetchSpinStatus } = useQuery<SpinStatus>({
    queryKey: ['/api/user', userId, 'spins'],
    enabled: !!userId,
    staleTime: 1000, // 1 second stale time for real-time updates
    refetchInterval: 10000, // Refresh every 10 seconds to sync with server
    refetchOnWindowFocus: true,
    refetchOnMount: true, // Always refetch when component mounts
  });

  // Spin mutation
  const spinMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/spin', { userId }),
    onSuccess: (response) => {
      const result = response.json() as Promise<SpinResult>;
      result.then((data) => {
        setLastResult(data);
        
        // IMMEDIATE BALANCE UPDATE - Invalidate all user-related queries
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
        queryClient.invalidateQueries({ queryKey: ['/api/user', userId] });
        queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/balance`] });
        
        // Force immediate refresh of user data
        onCoinsUpdate?.();
        refetchSpinStatus();
        
        // Additional cache clearing for instant updates
        queryClient.resetQueries({ queryKey: ['/api/user'] });
        
        // Trigger animation for any reward > 0
        if (data.result.reward > 0) {
          setAnimationAmount(data.result.reward);
          setShowAnimation(true);
        }
        
        if (data.result.type === 'coins') {
          toast({
            title: "Congratulations! 🎉",
            description: `You won ${data.result.reward} RC! New balance: ${data.newBalance.toLocaleString()} RC`,
          });
        } else {
          toast({
            title: "Bonus Spin! 🎁",
            description: "You earned an extra spin!",
          });
        }
      });
    },
    onError: (error: any) => {
      toast({
        title: "Spin Failed",
        description: error.message || "Please try again later",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSpinning(false);
    }
  });

  // Initialize wheel
  useEffect(() => {
    if (canvasRef.current) {
      drawWheel();
    }
  }, [drawWheel]);

  // Real-time timer update
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleSpin = () => {
    if (!userId || !spinStatus?.canSpin || isSpinning) return;
    
    setIsSpinning(true);
    spinWheel(() => {
      spinMutation.mutate();
    });
  };

  const formatTimeRemaining = (nextSpinTime: string | null): string => {
    if (!nextSpinTime) return "Ready now";
    
    const now = currentTime.getTime();
    const spinTime = new Date(nextSpinTime).getTime();
    const diff = spinTime - now;
    
    if (diff <= 0) {
      // If time has passed, refetch spin status to check if user can spin again
      setTimeout(() => refetchSpinStatus(), 100);
      return "Ready now";
    }
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const cooldownProgress = spinStatus ? (spinStatus.spinsToday / spinStatus.maxSpins) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Spin Status */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-black" data-testid="spin-status-title">Daily Spins</h3>
            <div className="flex space-x-2">
              {Array.from({ length: spinStatus?.maxSpins || 1 }).map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full ${
                    index < (spinStatus?.spinsToday || 0) 
                      ? 'bg-telegram' 
                      : 'bg-gray-600'
                  }`}
                  data-testid={`spin-indicator-${index}`}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-blue-300 text-sm">Next spin in:</span>
            <span className="font-mono font-bold text-gold" data-testid="spin-cooldown">
              {formatTimeRemaining(spinStatus?.nextSpinTime || null)}
            </span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
            <div 
              className="bg-gradient-to-r from-telegram to-gold h-2 rounded-full transition-all"
              style={{ width: `${cooldownProgress}%` }}
              data-testid="spin-progress"
            />
          </div>
        </CardContent>
      </Card>

      {/* Spin Wheel */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-6 text-center">
          <div className="relative">
            <div className="w-72 h-72 mx-auto mb-6 relative">
              <canvas
                ref={canvasRef}
                width={288}
                height={288}
                className="w-full h-full drop-shadow-2xl wheel-glow"
                data-testid="spin-wheel-canvas"
              />
              {/* Ultra-Enhanced Wheel Pointer */}
              <div className="absolute top-1 left-1/2 transform -translate-x-1/2 z-10">
                <div className="relative">
                  {/* Glowing base */}
                  <div className="absolute inset-0 w-0 h-0 border-l-8 border-r-8 border-b-16 border-l-transparent border-r-transparent border-b-yellow-300 blur-sm animate-pulse"></div>
                  {/* Main pointer */}
                  <div className="w-0 h-0 border-l-8 border-r-8 border-b-16 border-l-transparent border-r-transparent border-b-yellow-400 drop-shadow-2xl relative z-10"></div>
                  {/* Diamond tip */}
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-gradient-to-br from-yellow-200 via-yellow-300 to-orange-400 rounded-full border-2 border-white shadow-lg animate-pulse"></div>
                  {/* Inner sparkle */}
                  <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-white rounded-full animate-ping"></div>
                </div>
              </div>
            </div>
            
            <Button
              className={`bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 hover:from-orange-400 hover:via-pink-500 hover:to-purple-600 text-white font-black py-5 px-10 rounded-full text-xl shadow-2xl transform hover:scale-110 transition-all duration-300 border-2 border-white/30 ${
                isSpinning ? 'animate-pulse scale-105' : 'animate-pulse-glow hover:shadow-[0_0_30px_rgba(255,105,180,0.8)]'
              }`}
              onClick={handleSpin}
              disabled={!spinStatus?.canSpin || isSpinning || !userId}
              data-testid="button-spin"
              style={{
                backgroundSize: '200% 200%',
                animation: isSpinning ? 'pulse 2s infinite' : 'gradient-shift 3s ease-in-out infinite'
              }}
            >
              {isSpinning ? (
                <>
                  <span className="animate-spin mr-3 text-2xl">🎯</span>
                  <span className="tracking-wider">SPINNING...</span>
                </>
              ) : (
                <>
                  <span className="mr-3 text-2xl animate-bounce">🚀</span>
                  <span className="tracking-wider font-black">SPIN TO WIN!</span>
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Last Result */}
      {lastResult && (
        <Card className="glass-card border-white/10 bg-green-900/20">
          <CardContent className="p-4 text-center">
            <h4 className="font-semibold mb-2 text-green-400" data-testid="last-result-title">
              🎉 Last Spin Result
            </h4>
            <div className="text-2xl font-bold text-gold" data-testid="last-result-reward">
              {lastResult.result.type === 'coins' 
                ? `+${lastResult.result.reward} RC` 
                : 'Bonus Spin!'
              }
            </div>
          </CardContent>
        </Card>
      )}

      {/* RC Animation */}
      <RCAnimation 
        amount={animationAmount}
        trigger={showAnimation}
        source="Spin Wheel"
        onComplete={() => setShowAnimation(false)}
      />
    </div>
  );
}
