import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface LeaderboardUser {
  id: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  coins: number;
  rank: number;
}

interface LeaderboardProps {
  userId?: string;
}

export default function Leaderboard({ userId }: LeaderboardProps) {
  // Fetch leaderboard
  const { data: leaderboardData } = useQuery({
    queryKey: ['/api/leaderboard'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch user rank
  const { data: userRankData } = useQuery({
    queryKey: ['/api/user', userId, 'rank'],
    enabled: !!userId,
    refetchInterval: 30000,
  });

  const leaderboard: LeaderboardUser[] = leaderboardData?.leaderboard || [];
  const userRank = userRankData?.rank || 0;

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
          <h3 className="font-semibold mb-3 text-center" data-testid="contest-title">🏆 Milestone Rewards: Monthly Referral Leaderboard</h3>
          <div className="text-center mb-3">
            <div className="text-xs text-blue-300">Eligibility: Minimum 20 successful referrals to qualify</div>
            <div className="text-sm text-blue-300 mt-1">Contest ends in:</div>
            <div className="text-xl font-bold text-gold" data-testid="contest-countdown">15d 8h 23m</div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-yellow-600/20 rounded-lg p-2" data-testid="prize-first">
              <div className="text-lg">🥇</div>
              <div className="font-semibold">50,000 RC</div>
              <div className="text-gray-400">1st Place</div>
            </div>
            <div className="bg-gray-400/20 rounded-lg p-2" data-testid="prize-second">
              <div className="text-lg">🥈</div>
              <div className="font-semibold">30,000 RC</div>
              <div className="text-gray-400">2nd Place</div>
            </div>
            <div className="bg-orange-600/20 rounded-lg p-2" data-testid="prize-third">
              <div className="text-lg">🥉</div>
              <div className="font-semibold">15,000 RC</div>
              <div className="text-gray-400">3rd Place</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Leaderboard */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h4 className="font-semibold mb-3" data-testid="leaderboard-title">📊 Top Earners</h4>
          <div className="space-y-2">
            {leaderboard.map((user, index) => (
              <div 
                key={user.id}
                className={`flex items-center justify-between p-2 rounded-lg ${
                  user.id === userId ? 'bg-telegram/20 border border-telegram/50' : 'bg-white/5'
                }`}
                data-testid={`leaderboard-user-${index}`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    user.rank === 1 ? 'bg-yellow-400 text-black' :
                    user.rank === 2 ? 'bg-gray-400 text-black' :
                    user.rank === 3 ? 'bg-orange-600 text-white' :
                    'bg-blue-600 text-white'
                  }`}>
                    {user.rank <= 3 ? getRankEmoji(user.rank) : user.rank}
                  </div>
                  <div className="w-8 h-8 bg-gradient-to-r from-telegram to-telegram-light rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">
                      {formatName(user).charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="font-medium" data-testid={`user-name-${index}`}>
                    {formatName(user)}
                  </span>
                  {user.id === userId && (
                    <Badge variant="secondary" className="text-xs">You</Badge>
                  )}
                </div>
                <span className={`font-semibold ${getRankColor(user.rank)}`} data-testid={`user-coins-${index}`}>
                  {user.coins.toLocaleString()} RC
                </span>
              </div>
            ))}

            {leaderboard.length === 0 && (
              <div className="text-center py-4">
                <p className="text-gray-400" data-testid="no-leaderboard-data">
                  Leaderboard data will appear here once users start earning!
                </p>
              </div>
            )}

            {/* Current User Position (if not in top 10) */}
            {userId && userRank > 10 && (
              <>
                <div className="border-t border-white/20 pt-2 mt-3">
                  <div className="flex items-center justify-center text-gray-400 text-sm mb-2">
                    <span>...</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-2 bg-telegram/20 rounded-lg border border-telegram/50" data-testid="user-position">
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 bg-telegram rounded-full flex items-center justify-center text-xs font-bold text-white">
                      {userRank}
                    </div>
                    <span className="font-medium">You</span>
                  </div>
                  <span className="font-semibold text-telegram" data-testid="user-position-coins">
                    Loading...
                  </span>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Performance Tips */}
      <Card className="bg-purple-900/20 border-purple-600/50">
        <CardContent className="p-3">
          <h5 className="font-semibold text-sm mb-2 text-purple-300" data-testid="tips-title">
            💡 Boost Your Ranking
          </h5>
          <ul className="text-xs text-purple-200 space-y-1">
            <li data-testid="tip-1">• Complete daily check-ins for streak bonuses</li>
            <li data-testid="tip-2">• Refer friends for 500 RC each</li>
            <li data-testid="tip-3">• Join our Telegram channels for bonus tasks</li>
            <li data-testid="tip-4">• Spin the wheel twice daily for maximum rewards</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
