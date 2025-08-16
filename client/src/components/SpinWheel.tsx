import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useWheel } from "@/hooks/use-wheel";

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
  
  const { drawWheel, spinWheel } = useWheel(canvasRef);

  // Fetch spin status
  const { data: spinStatus, refetch: refetchSpinStatus } = useQuery<SpinStatus>({
    queryKey: ['/api/user', userId, 'spins'],
    enabled: !!userId,
    refetchInterval: 60000, // Refetch every minute for cooldown
  });

  // Spin mutation
  const spinMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/spin', { userId }),
    onSuccess: (response) => {
      const result = response.json() as Promise<SpinResult>;
      result.then((data) => {
        setLastResult(data);
        onCoinsUpdate?.();
        refetchSpinStatus();
        
        if (data.result.type === 'coins') {
          toast({
            title: "Congratulations! 🎉",
            description: `You won ${data.result.reward} RC!`,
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

  const handleSpin = () => {
    if (!userId || !spinStatus?.canSpin || isSpinning) return;
    
    setIsSpinning(true);
    spinWheel(() => {
      spinMutation.mutate();
    });
  };

  const formatTimeRemaining = (nextSpinTime: string | null): string => {
    if (!nextSpinTime) return "Ready now";
    
    const now = new Date().getTime();
    const spinTime = new Date(nextSpinTime).getTime();
    const diff = spinTime - now;
    
    if (diff <= 0) return "Ready now";
    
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
            <h3 className="font-semibold text-white" data-testid="spin-status-title">Daily Spins</h3>
            <div className="flex space-x-2">
              {Array.from({ length: spinStatus?.maxSpins || 2 }).map((_, index) => (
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

      {/* Reward Probability Legend */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h4 className="font-semibold text-white mb-3 text-center" data-testid="probability-title">
            Reward Chances
          </h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: '#90CAF9' }}></div>
                <span className="text-blue-300">100 RC</span>
              </div>
              <span className="text-gold font-bold">30%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: '#42A5F5' }}></div>
                <span className="text-blue-300">200 RC</span>
              </div>
              <span className="text-gold font-bold">25%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: '#1A73E8' }}></div>
                <span className="text-blue-300">500 RC</span>
              </div>
              <span className="text-gold font-bold">20%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: '#FF6B35' }}></div>
                <span className="text-blue-300">1000 RC</span>
              </div>
              <span className="text-gold font-bold">15%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: '#FFD700' }}></div>
                <span className="text-blue-300">1500 RC</span>
              </div>
              <span className="text-gold font-bold">5%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: '#E91E63' }}></div>
                <span className="text-blue-300">Bonus Spin</span>
              </div>
              <span className="text-gold font-bold">5%</span>
            </div>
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
                className="w-full h-full drop-shadow-2xl"
                data-testid="spin-wheel-canvas"
              />
              {/* Enhanced Wheel Pointer */}
              <div className="absolute top-2 left-1/2 transform -translate-x-1/2">
                <div className="relative">
                  <div className="w-0 h-0 border-l-6 border-r-6 border-b-12 border-l-transparent border-r-transparent border-b-gold drop-shadow-xl"></div>
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-gold rounded-full border-2 border-white"></div>
                </div>
              </div>
            </div>
            
            <Button
              className={`bg-gradient-to-r from-orange-red to-gold hover:from-gold hover:to-orange-red text-white font-bold py-4 px-8 rounded-full text-lg shadow-lg transform hover:scale-105 transition-all duration-200 neon-glow ${
                isSpinning ? 'animate-pulse' : 'animate-pulse-glow'
              }`}
              onClick={handleSpin}
              disabled={!spinStatus?.canSpin || isSpinning || !userId}
              data-testid="button-spin"
            >
              {isSpinning ? (
                <>
                  <span className="animate-spin mr-2">⭐</span>
                  SPINNING...
                </>
              ) : (
                <>
                  <span className="mr-2">▶️</span>
                  SPIN NOW!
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

      {/* Possible Rewards */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h3 className="font-semibold mb-3 text-center" data-testid="rewards-title">🎯 Possible Rewards</h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white/5 rounded-lg p-3 border border-white/10" data-testid="reward-tier-low">
              <div className="text-2xl mb-1">💰</div>
              <div className="text-xs text-blue-300">100-500 RC</div>
              <div className="text-xs text-gray-400">60% chance</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10" data-testid="reward-tier-medium">
              <div className="text-2xl mb-1">💎</div>
              <div className="text-xs text-blue-300">1000 RC</div>
              <div className="text-xs text-gray-400">25% chance</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10" data-testid="reward-tier-high">
              <div className="text-2xl mb-1">🎁</div>
              <div className="text-xs text-blue-300">Bonus Spin</div>
              <div className="text-xs text-gray-400">10% chance</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
