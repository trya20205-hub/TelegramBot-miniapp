import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trophy, 
  Medal, 
  Star, 
  Target, 
  Zap, 
  Users, 
  Calendar, 
  Coins,
  TrendingUp,
  CheckCircle,
  Lock
} from 'lucide-react';

interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'earning' | 'social' | 'streak' | 'special';
  difficulty: 'bronze' | 'silver' | 'gold' | 'platinum';
  requirement: number;
  progress: number;
  reward: number;
  isUnlocked: boolean;
  unlockedAt?: string;
  icon: string;
}

export default function Achievements() {
  const [activeTab, setActiveTab] = useState('all');

  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['/api/achievements/demo-user'],
    retry: false,
  });

  const { data: userStats } = useQuery({
    queryKey: ['/api/users/demo-user/stats'],
    retry: false,
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'bronze': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      case 'silver': return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
      case 'gold': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'platinum': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case 'bronze': return <Medal className="w-5 h-5 text-amber-600" />;
      case 'silver': return <Medal className="w-5 h-5 text-gray-500" />;
      case 'gold': return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 'platinum': return <Trophy className="w-5 h-5 text-purple-500" />;
      default: return <Target className="w-5 h-5 text-gray-500" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'earning': return <Coins className="w-5 h-5 text-green-500" />;
      case 'social': return <Users className="w-5 h-5 text-blue-500" />;
      case 'streak': return <Calendar className="w-5 h-5 text-orange-500" />;
      case 'special': return <Star className="w-5 h-5 text-purple-500" />;
      default: return <Target className="w-5 h-5 text-gray-500" />;
    }
  };

  const mockAchievements: Achievement[] = [
    {
      id: '1',
      title: 'First Steps',
      description: 'Complete your first task',
      category: 'earning',
      difficulty: 'bronze',
      requirement: 1,
      progress: 1,
      reward: 100,
      isUnlocked: true,
      unlockedAt: '2025-08-15T10:00:00Z',
      icon: '🎯'
    },
    {
      id: '2',
      title: 'Task Master',
      description: 'Complete 50 tasks',
      category: 'earning',
      difficulty: 'silver',
      requirement: 50,
      progress: 32,
      reward: 500,
      isUnlocked: false,
      icon: '🏆'
    },
    {
      id: '3',
      title: 'Spin Champion',
      description: 'Use the spin wheel 100 times',
      category: 'earning',
      difficulty: 'gold',
      requirement: 100,
      progress: 67,
      reward: 1000,
      isUnlocked: false,
      icon: '🎰'
    },
    {
      id: '4',
      title: 'Social Butterfly',
      description: 'Refer 10 friends successfully',
      category: 'social',
      difficulty: 'silver',
      requirement: 10,
      progress: 5,
      reward: 2000,
      isUnlocked: false,
      icon: '👥'
    },
    {
      id: '5',
      title: 'Streak Master',
      description: 'Maintain a 30-day login streak',
      category: 'streak',
      difficulty: 'gold',
      requirement: 30,
      progress: 12,
      reward: 1500,
      isUnlocked: false,
      icon: '🔥'
    },
    {
      id: '6',
      title: 'Coin Collector',
      description: 'Accumulate 100,000 RC',
      category: 'earning',
      difficulty: 'platinum',
      requirement: 100000,
      progress: 45000,
      reward: 5000,
      isUnlocked: false,
      icon: '💰'
    },
    {
      id: '7',
      title: 'Early Bird',
      description: 'Complete daily check-in before 8 AM for 7 days',
      category: 'special',
      difficulty: 'silver',
      requirement: 7,
      progress: 3,
      reward: 800,
      isUnlocked: false,
      icon: '🌅'
    },
    {
      id: '8',
      title: 'Community Leader',
      description: 'Create 20 helpful community posts',
      category: 'social',
      difficulty: 'gold',
      requirement: 20,
      progress: 8,
      reward: 1200,
      isUnlocked: false,
      icon: '💬'
    }
  ];

  const filteredAchievements = activeTab === 'all' 
    ? mockAchievements 
    : mockAchievements.filter(a => a.category === activeTab);

  const unlockedCount = mockAchievements.filter(a => a.isUnlocked).length;
  const totalRewards = mockAchievements.filter(a => a.isUnlocked).reduce((sum, a) => sum + a.reward, 0);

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
              <h1 className="text-3xl font-bold text-black dark:text-white">Achievements</h1>
              <p className="text-gray-600 dark:text-gray-300 mt-2">
                Complete challenges and earn rewards for your progress
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="w-8 h-8 text-yellow-500" />
              <Badge variant="outline" className="text-sm">
                {unlockedCount}/{mockAchievements.length} Unlocked
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Achievements</p>
                  <p className="text-2xl font-bold text-black">{unlockedCount}</p>
                </div>
                <Trophy className="w-8 h-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Total Rewards</p>
                  <p className="text-2xl font-bold text-black">{totalRewards.toLocaleString()} RC</p>
                </div>
                <Coins className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Progress</p>
                  <p className="text-2xl font-bold text-black">{Math.round((unlockedCount / mockAchievements.length) * 100)}%</p>
                </div>
                <TrendingUp className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Difficulty</p>
                  <p className="text-2xl font-bold text-black">Silver</p>
                </div>
                <Medal className="w-8 h-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all" data-testid="tab-all">
              <Star className="w-4 h-4 mr-2" />
              All
            </TabsTrigger>
            <TabsTrigger value="earning" data-testid="tab-earning">
              <Coins className="w-4 h-4 mr-2" />
              Earning
            </TabsTrigger>
            <TabsTrigger value="social" data-testid="tab-social">
              <Users className="w-4 h-4 mr-2" />
              Social
            </TabsTrigger>
            <TabsTrigger value="streak" data-testid="tab-streak">
              <Calendar className="w-4 h-4 mr-2" />
              Streaks
            </TabsTrigger>
            <TabsTrigger value="special" data-testid="tab-special">
              <Zap className="w-4 h-4 mr-2" />
              Special
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            <div className="grid gap-4">
              {filteredAchievements.map((achievement) => (
                <Card 
                  key={achievement.id} 
                  className={`transition-all hover:shadow-md ${
                    achievement.isUnlocked 
                      ? 'border-green-200 bg-green-50 dark:bg-green-900/20' 
                      : 'border-gray-200'
                  }`}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl ${
                          achievement.isUnlocked 
                            ? 'bg-green-100 dark:bg-green-900/30' 
                            : 'bg-gray-100 dark:bg-gray-800'
                        }`}>
                          {achievement.isUnlocked ? achievement.icon : '🔒'}
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className={`text-lg font-semibold ${
                              achievement.isUnlocked ? 'text-black' : 'text-gray-500'
                            }`}>
                              {achievement.title}
                            </h3>
                            <Badge className={getDifficultyColor(achievement.difficulty)}>
                              {achievement.difficulty}
                            </Badge>
                            {achievement.isUnlocked && (
                              <CheckCircle className="w-5 h-5 text-green-500" />
                            )}
                          </div>
                          
                          <p className={`text-sm mb-3 ${
                            achievement.isUnlocked ? 'text-gray-700 dark:text-gray-300' : 'text-gray-500'
                          }`}>
                            {achievement.description}
                          </p>
                          
                          {!achievement.isUnlocked && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600 dark:text-gray-300">
                                  Progress: {achievement.progress.toLocaleString()} / {achievement.requirement.toLocaleString()}
                                </span>
                                <span className="text-gray-600 dark:text-gray-300">
                                  {Math.round((achievement.progress / achievement.requirement) * 100)}%
                                </span>
                              </div>
                              <Progress 
                                value={(achievement.progress / achievement.requirement) * 100} 
                                className="h-2"
                              />
                            </div>
                          )}
                          
                          {achievement.isUnlocked && achievement.unlockedAt && (
                            <p className="text-xs text-green-600 dark:text-green-400">
                              Unlocked on {new Date(achievement.unlockedAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      <div className="text-right ml-4">
                        <div className="flex items-center gap-1 mb-1">
                          {getCategoryIcon(achievement.category)}
                          {getDifficultyIcon(achievement.difficulty)}
                        </div>
                        <div className={`text-lg font-bold ${
                          achievement.isUnlocked ? 'text-green-600' : 'text-gray-500'
                        }`}>
                          +{achievement.reward.toLocaleString()} RC
                        </div>
                        <div className="text-xs text-gray-500">
                          Reward
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Upcoming Achievements */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-black flex items-center gap-2">
              <Target className="w-6 h-6 text-blue-500" />
              Almost There!
            </CardTitle>
            <CardDescription>
              Achievements you're close to unlocking
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockAchievements
                .filter(a => !a.isUnlocked && (a.progress / a.requirement) > 0.5)
                .slice(0, 3)
                .map((achievement) => (
                  <div key={achievement.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{achievement.icon}</span>
                      <div>
                        <h4 className="font-medium text-black">{achievement.title}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          {achievement.progress} / {achievement.requirement} ({Math.round((achievement.progress / achievement.requirement) * 100)}%)
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline">
                      +{achievement.reward} RC
                    </Badge>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}