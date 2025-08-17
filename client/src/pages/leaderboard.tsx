import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy, Medal, Crown, TrendingUp, Users, Calendar } from 'lucide-react';

interface LeaderboardUser {
  id: string;
  username: string;
  coins: number;
  rank: number;
  weeklyEarnings: number;
  tasksCompleted: number;
  referrals: number;
  profileImage?: string;
  streak: number;
}

export default function Leaderboard() {
  const [activeTab, setActiveTab] = useState('all-time');

  const { data: leaderboardData = [], isLoading } = useQuery({
    queryKey: ['/api/leaderboard', activeTab],
    retry: false,
  });

  const { data: userRank } = useQuery({
    queryKey: ['/api/leaderboard/user/demo-user'],
    retry: false,
  });

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-6 h-6 text-yellow-500" />;
    if (rank === 2) return <Trophy className="w-6 h-6 text-gray-400" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-600" />;
    return <span className="w-6 h-6 flex items-center justify-center text-lg font-bold text-black">{rank}</span>;
  };

  const getRankBadge = (rank: number) => {
    if (rank <= 3) return "default";
    if (rank <= 10) return "secondary";
    return "outline";
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="border-b bg-white dark:bg-gray-800">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-black dark:text-white">Leaderboard</h1>
              <p className="text-gray-600 dark:text-gray-300 mt-2">
                Compete with other users and climb the rankings
              </p>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-8 h-8 text-green-500" />
              <Badge variant="outline" className="text-sm">
                Updated Live
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* User's Current Rank */}
        {userRank && (
          <Card className="mb-6 border-blue-200 bg-blue-50 dark:bg-blue-900/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-black">Your Current Rank</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {userRank.coins.toLocaleString()} RC • {userRank.tasksCompleted} tasks completed
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2">
                    {getRankIcon(userRank.rank)}
                    <Badge variant={getRankBadge(userRank.rank)}>
                      #{userRank.rank}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all-time" data-testid="tab-all-time">
              <Trophy className="w-4 h-4 mr-2" />
              All Time
            </TabsTrigger>
            <TabsTrigger value="weekly" data-testid="tab-weekly">
              <Calendar className="w-4 h-4 mr-2" />
              This Week
            </TabsTrigger>
            <TabsTrigger value="referrals" data-testid="tab-referrals">
              <Users className="w-4 h-4 mr-2" />
              Referrals
            </TabsTrigger>
            <TabsTrigger value="streaks" data-testid="tab-streaks">
              <TrendingUp className="w-4 h-4 mr-2" />
              Streaks
            </TabsTrigger>
          </TabsList>

          {/* All Time Leaderboard */}
          <TabsContent value="all-time" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Top Earners - All Time</CardTitle>
                <CardDescription>Users with the highest total RC earned</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { id: '1', username: 'CryptoKing', coins: 125000, rank: 1, tasksCompleted: 89, referrals: 25, streak: 45 },
                    { id: '2', username: 'TaskMaster', coins: 98500, rank: 2, tasksCompleted: 76, referrals: 18, streak: 32 },
                    { id: '3', username: 'SpinWinner', coins: 87300, rank: 3, tasksCompleted: 65, referrals: 22, streak: 28 },
                    { id: '4', username: 'RewardHunter', coins: 76800, rank: 4, tasksCompleted: 58, referrals: 15, streak: 21 },
                    { id: '5', username: 'CoinCollector', coins: 65200, rank: 5, tasksCompleted: 52, referrals: 12, streak: 18 }
                  ].map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <div className="flex items-center gap-4">
                        {getRankIcon(user.rank)}
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-sm">
                            {user.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-black">{user.username}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            {user.tasksCompleted} tasks • {user.referrals} referrals
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-black">
                          {user.coins.toLocaleString()} RC
                        </div>
                        <Badge variant={getRankBadge(user.rank)}>
                          #{user.rank}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Weekly Leaderboard */}
          <TabsContent value="weekly" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Top Earners - This Week</CardTitle>
                <CardDescription>Users with the highest RC earned this week</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { id: '1', username: 'WeeklyChamp', coins: 8500, rank: 1, tasksCompleted: 24, weeklyEarnings: 8500 },
                    { id: '2', username: 'FastEarner', coins: 7200, rank: 2, tasksCompleted: 19, weeklyEarnings: 7200 },
                    { id: '3', username: 'SpeedRunner', coins: 6800, rank: 3, tasksCompleted: 18, weeklyEarnings: 6800 }
                  ].map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        {getRankIcon(user.rank)}
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-teal-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-sm">
                            {user.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-black">{user.username}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            {user.tasksCompleted} tasks this week
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">
                          +{user.weeklyEarnings.toLocaleString()} RC
                        </div>
                        <Badge variant={getRankBadge(user.rank)}>
                          #{user.rank}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Referral Leaderboard */}
          <TabsContent value="referrals" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Top Referrers</CardTitle>
                <CardDescription>Users who brought the most friends to SpinNRewards</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { id: '1', username: 'NetworkKing', referrals: 45, rank: 1, coins: 22500 },
                    { id: '2', username: 'SocialGuru', referrals: 38, rank: 2, coins: 19000 },
                    { id: '3', username: 'FriendMagnet', referrals: 32, rank: 3, coins: 16000 }
                  ].map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        {getRankIcon(user.rank)}
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-sm">
                            {user.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-black">{user.username}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            Earned {user.coins.toLocaleString()} RC from referrals
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-purple-600">
                          {user.referrals} friends
                        </div>
                        <Badge variant={getRankBadge(user.rank)}>
                          #{user.rank}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Streaks Leaderboard */}
          <TabsContent value="streaks" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Longest Streaks</CardTitle>
                <CardDescription>Users with the longest daily check-in streaks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { id: '1', username: 'StreakMaster', streak: 67, rank: 1, coins: 15000 },
                    { id: '2', username: 'DailyGrinder', streak: 54, rank: 2, coins: 12500 },
                    { id: '3', username: 'ConsistentWin', streak: 48, rank: 3, coins: 11200 }
                  ].map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        {getRankIcon(user.rank)}
                        <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-sm">
                            {user.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-black">{user.username}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            Earned {user.coins.toLocaleString()} RC from streaks
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-orange-600">
                          {user.streak} days
                        </div>
                        <Badge variant={getRankBadge(user.rank)}>
                          #{user.rank}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Monthly Contest */}
        <Card className="mt-6 border-golden bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
          <CardHeader>
            <CardTitle className="text-black flex items-center gap-2">
              <Crown className="w-6 h-6 text-yellow-500" />
              Monthly Referral Contest
            </CardTitle>
            <CardDescription>
              Top referrers this month win amazing prizes! Minimum 20 successful referrals to qualify.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 border-2 border-yellow-300 rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
                <Trophy className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-black">50,000 RC</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">1st Place</div>
              </div>
              <div className="text-center p-4 border-2 border-gray-300 rounded-lg bg-gray-100 dark:bg-gray-800">
                <Medal className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-black">30,000 RC</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">2nd Place</div>
              </div>
              <div className="text-center p-4 border-2 border-amber-300 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <Medal className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-black">15,000 RC</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">3rd Place</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}