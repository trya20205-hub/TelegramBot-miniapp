import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserBehaviorAnalytics } from '@/components/ui/user-behavior-analytics';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts';
import { 
  Users, 
  TrendingUp, 
  Coins, 
  Gift,
  Activity,
  Eye,
  Target,
  DollarSign,
  Calendar,
  Zap,
  Award,
  Globe
} from 'lucide-react';

interface DashboardMetrics {
  overview: {
    totalUsers: number;
    activeUsersToday: number;
    totalCoinsIssued: number;
    totalRedemptions: number;
    revenue: number;
  };
  growth: {
    userGrowth: Array<{ date: string; users: number; newUsers: number }>;
    engagement: Array<{ date: string; spins: number; tasks: number; checkins: number }>;
  };
  retention: {
    day1: number;
    day3: number;
    day7: number;
    day30: number;
  };
  tasks: Array<{ taskId: string; title: string; completions: number; successRate: number }>;
  redemptions: {
    byType: Array<{ type: string; count: number; value: number }>;
    trends: Array<{ date: string; count: number; value: number }>;
  };
}

interface RealTimeMetrics {
  today: any;
  yesterday: any;
  recentActivity: Array<{
    event: any;
    user: any;
  }>;
  trends: {
    userGrowth: number;
    engagement: number;
  };
}

export default function AnalyticsDashboardPage() {
  const [dateRange, setDateRange] = useState('30d');
  const [activeTab, setActiveTab] = useState('overview');

  // Calculate date range
  const getDateRange = () => {
    const end = new Date().toISOString().split('T')[0];
    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
    const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    return { start, end };
  };

  // Fetch dashboard metrics
  const { data: metricsData, isLoading: metricsLoading } = useQuery({
    queryKey: ['/api/analytics/dashboard', dateRange],
    queryFn: async () => {
      const { start, end } = getDateRange();
      const response = await fetch(`/api/analytics/dashboard?start=${start}&end=${end}`);
      return response.json() as Promise<DashboardMetrics>;
    }
  });

  // Fetch real-time metrics
  const { data: realtimeData } = useQuery({
    queryKey: ['/api/analytics/realtime'],
    queryFn: async () => {
      const response = await fetch('/api/analytics/realtime');
      return response.json() as Promise<RealTimeMetrics>;
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  // Fetch insights
  const { data: insightsData } = useQuery({
    queryKey: ['/api/analytics/insights', dateRange],
    queryFn: async () => {
      const { start, end } = getDateRange();
      const response = await fetch(`/api/analytics/insights?start=${start}&end=${end}`);
      return response.json() as Promise<{ insights: string[] }>;
    }
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatCurrency = (num: number) => {
    return `₹${num.toLocaleString()}`;
  };

  const getTrendColor = (value: number) => {
    if (value > 0) return 'text-green-600';
    if (value < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getTrendIcon = (value: number) => {
    return value > 0 ? '↗' : value < 0 ? '↘' : '→';
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  if (metricsLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6" data-testid="analytics-dashboard">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Platform insights and performance metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Key Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metricsData?.overview.totalUsers || 0)}
            </div>
            {realtimeData?.trends.userGrowth !== undefined && (
              <p className={`text-xs ${getTrendColor(realtimeData.trends.userGrowth)}`}>
                {getTrendIcon(realtimeData.trends.userGrowth)} {Math.abs(realtimeData.trends.userGrowth).toFixed(1)}% from yesterday
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Today</CardTitle>
            <Activity className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metricsData?.overview.activeUsersToday || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Users active in last 24h
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Coins Issued</CardTitle>
            <Coins className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metricsData?.overview.totalCoinsIssued || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total RC distributed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Redemptions</CardTitle>
            <Gift className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metricsData?.overview.totalRedemptions || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total payouts processed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(metricsData?.overview.revenue || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Platform revenue
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      {insightsData?.insights && insightsData.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Key Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insightsData.insights.map((insight, index) => (
                <div key={index} className="flex items-start gap-2">
                  <Badge variant="outline" className="mt-0.5">AI</Badge>
                  <p className="text-sm">{insight}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="behavior">Behavior</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
                <CardDescription>Daily new user registrations</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={metricsData?.growth.userGrowth || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="newUsers" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>User Retention</CardTitle>
                <CardDescription>Percentage of users returning</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Day 1</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full" 
                          style={{ width: `${metricsData?.retention.day1 || 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{(metricsData?.retention.day1 || 0).toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Day 3</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full" 
                          style={{ width: `${metricsData?.retention.day3 || 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{(metricsData?.retention.day3 || 0).toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Day 7</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-yellow-500 h-2 rounded-full" 
                          style={{ width: `${metricsData?.retention.day7 || 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{(metricsData?.retention.day7 || 0).toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Day 30</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-purple-500 h-2 rounded-full" 
                          style={{ width: `${metricsData?.retention.day30 || 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{(metricsData?.retention.day30 || 0).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Activity Trends</CardTitle>
              <CardDescription>Daily active users and engagement</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={metricsData?.growth.userGrowth || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="users" stroke="#8884d8" strokeWidth={2} />
                  <Line type="monotone" dataKey="newUsers" stroke="#82ca9d" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="engagement" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Daily Engagement</CardTitle>
              <CardDescription>Spins, tasks, and check-ins over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={metricsData?.growth.engagement || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="spins" fill="#8884d8" />
                  <Bar dataKey="tasks" fill="#82ca9d" />
                  <Bar dataKey="checkins" fill="#ffc658" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="behavior" className="space-y-4">
          <UserBehaviorAnalytics />
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Task Performance</CardTitle>
              <CardDescription>Most popular tasks and completion rates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {metricsData?.tasks?.slice(0, 10).map((task, index) => (
                  <div key={task.taskId} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">#{index + 1}</Badge>
                      <div>
                        <div className="font-medium">{task.title}</div>
                        <div className="text-sm text-muted-foreground">
                          {task.completions} completions • {task.successRate.toFixed(1)}% success rate
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{task.completions}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Redemptions by Type</CardTitle>
                <CardDescription>Distribution of redemption methods</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={metricsData?.redemptions.byType || []}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ type, percentage }) => `${type} ${percentage}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {(metricsData?.redemptions.byType || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Redemption Trends</CardTitle>
                <CardDescription>Daily redemption volume and value</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={metricsData?.redemptions.trends || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#8884d8" strokeWidth={2} />
                    <Line type="monotone" dataKey="value" stroke="#82ca9d" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Real-time Activity */}
      {realtimeData?.recentActivity && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>Live user actions in the last hour</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {realtimeData.recentActivity.slice(0, 20).map((activity, index) => (
                <div key={index} className="flex items-center justify-between text-sm p-2 hover:bg-muted rounded">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="capitalize">
                      {activity.event.eventType}
                    </Badge>
                    <span>
                      {activity.user?.firstName || activity.user?.username || 'Anonymous'} 
                      {activity.event.eventType === 'spin' && ` earned ${activity.event.coinValue} RC`}
                      {activity.event.eventType === 'task_complete' && ` completed a task`}
                      {activity.event.eventType === 'redemption' && ` redeemed ${Math.abs(activity.event.coinValue)} RC`}
                    </span>
                  </div>
                  <span className="text-muted-foreground">
                    {new Date(activity.event.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}