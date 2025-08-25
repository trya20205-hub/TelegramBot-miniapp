import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface LeaderboardUser {
  id: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  coins: number;
  totalReferrals: number;
  rank: number;
}

interface LeaderboardProps {
  userId?: string;
}

export default function Leaderboard({ userId }: LeaderboardProps) {
  // Fetch leaderboard with better caching
  const { data: leaderboardData } = useQuery({
    queryKey: ['/api/leaderboard'],
    staleTime: 60000, // 1 minute stale time
    refetchInterval: false, // Disable auto-refetch
    refetchOnWindowFocus: false,
  });

  // Fetch user rank with better caching
  const { data: userRankData } = useQuery({
    queryKey: ['/api/user', userId, 'rank'],
    enabled: !!userId,
    staleTime: 60000, // 1 minute stale time
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });

  const leaderboard: LeaderboardUser[] = (leaderboardData as any)?.leaderboard || [];
  const userRank = (userRankData as any)?.rank || 0;

  const formatName = (user: LeaderboardUser) => {
    if (user.username) return `@${user.username}`;
    if (user.firstName) {
      const lastName = user.lastName ? ` ${user.lastName.charAt(0)}.` : '';
      return `${user.firstName}${lastName}`;
    }
    return 'Anonymous User';
  };

  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'text-yellow-400';
      case 2: return 'text-gray-300';
      case 3: return 'text-orange-400';
      default: return 'text-blue-300';
    }
  };

  return (
    <div className="space-y-4">
      {/* Monthly Referral Contest */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h3 className="font-semibold mb-3 text-center" data-testid="contest-title">🏆 Monthly Referral Contest</h3>
          <div className="text-center mb-3">
            <div className="text-xs text-blue-300">Eligibility: Minimum 20 successful referrals to qualify</div>
            <div className="text-sm text-blue-300 mt-1">Contest ends in:</div>
            <div className="text-xl font-bold text-gold" data-testid="contest-countdown">15d 8h 23m</div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-yellow-600/20 rounded-lg p-2" data-testid="prize-first">
              <div className="text-lg">🥇</div>
              <div className="font-semibold">1st Place</div>
              <div className="text-gold font-bold">50,000 RC</div>
            </div>
            <div className="bg-gray-600/20 rounded-lg p-2" data-testid="prize-second">
              <div className="text-lg">🥈</div>
              <div className="font-semibold">2nd Place</div>
              <div className="text-gray-200 font-bold">30,000 RC</div>
            </div>
            <div className="bg-orange-600/20 rounded-lg p-2" data-testid="prize-third">
              <div className="text-lg">🥉</div>
              <div className="font-semibold">3rd Place</div>
              <div className="text-orange-400 font-bold">15,000 RC</div>
            </div>
          </div>
          <div className="text-center text-xs text-blue-300 mt-3">
            Top 10 leaderboard shown • Only top 3 receive prizes
          </div>
        </CardContent>
      </Card>

      {/* Main Leaderboard */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h3 className="font-semibold mb-4 text-center" data-testid="leaderboard-title">🏆 Top 10 Monthly Leaderboard</h3>
          
          <div className="space-y-3">
            {leaderboard.slice(0, 10).map((user, index) => (
              <div 
                key={user.id} 
                className={`flex items-center justify-between p-3 rounded-lg ${
                  user.id === userId ? 'bg-telegram/30 border border-blue-400' : 'bg-white/5'
                } ${index < 3 ? 'ring-1 ring-yellow-400/30' : ''}`}
                data-testid={`leaderboard-user-${index + 1}`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`text-lg font-bold ${getRankColor(index + 1)}`}>
                    {getRankEmoji(index + 1)}
                  </div>
                  <div>
                    <div className="font-medium text-sm">{formatName(user)}</div>
                    {user.id === userId && (
                      <div className="text-xs text-blue-300">You</div>
                    )}
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="font-bold text-black">{user.totalReferrals || 0} Referrals</div>
                  {index < 3 && (
                    <Badge variant="secondary" className="text-xs mt-1">
                      Prize Winner
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>

          {userRank > 10 && (
            <div className="mt-4 pt-3 border-t border-white/10">
              <div className="text-center text-sm text-blue-300 mb-2">Your Position</div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-telegram/30 border border-blue-400">
                <div className="flex items-center space-x-3">
                  <div className="text-lg font-bold text-blue-300">#{userRank}</div>
                  <div>
                    <div className="font-medium text-sm">You</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}