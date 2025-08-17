import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  FunnelChart,
  Funnel,
  LabelList
} from 'recharts';
import { 
  Users, 
  Clock, 
  TrendingUp, 
  Target, 
  Eye,
  Activity,
  UserCheck,
  AlertTriangle
} from 'lucide-react';

interface UserBehaviorData {
  sessionDuration: { avg: number; median: number };
  pageViews: Array<{ page: string; views: number; uniqueUsers: number }>;
  userJourney: Array<{ step: string; users: number; dropoffRate: number }>;
  engagementPatterns: Array<{ hour: number; activity: number }>;
  cohortAnalysis: Array<{ cohort: string; retention: number[] }>;
  behaviorSegments: Array<{ segment: string; users: number; characteristics: string[] }>;
}

const SEGMENT_COLORS = {
  'High Engagement': '#22c55e',
  'Moderate Engagement': '#3b82f6', 
  'Low Engagement': '#f59e0b',
  'Inactive': '#ef4444'
};

export function UserBehaviorAnalytics() {
  const [dateRange, setDateRange] = useState('30d');

  const { data: behaviorData, isLoading, error } = useQuery<UserBehaviorData>({
    queryKey: ['/api/analytics/user-behavior', { 
      startDate: new Date(Date.now() - (parseInt(dateRange) * 24 * 60 * 60 * 1000)).toISOString(),
      endDate: new Date().toISOString() 
    }],
    refetchInterval: 300000 // Refresh every 5 minutes
  });

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-32 bg-gray-200 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !behaviorData) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4" />
            <p>Unable to load user behavior analytics</p>
            <p className="text-sm text-gray-500">Please try again later</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Date Range Selector */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">User Behavior Analytics</h2>
          <p className="text-gray-600">Deep insights into user engagement and journey patterns</p>
        </div>
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">7 days</SelectItem>
            <SelectItem value="30d">30 days</SelectItem>
            <SelectItem value="90d">90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Session Metrics Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Session</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatTime(behaviorData.sessionDuration.avg)}</div>
            <p className="text-xs text-muted-foreground">
              Median: {formatTime(behaviorData.sessionDuration.median)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Page Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {behaviorData.pageViews.reduce((sum, pv) => sum + pv.views, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {behaviorData.pageViews.reduce((sum, pv) => sum + pv.uniqueUsers, 0)} unique users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {behaviorData.behaviorSegments.reduce((sum, seg) => sum + seg.users, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Total segmented users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Engagement</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {((behaviorData.behaviorSegments.find(s => s.segment === 'High Engagement')?.users || 0) / 
                 behaviorData.behaviorSegments.reduce((sum, seg) => sum + seg.users, 0) * 100).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Highly engaged users
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Tabs */}
      <Tabs defaultValue="segments" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="segments">User Segments</TabsTrigger>
          <TabsTrigger value="journey">User Journey</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="cohorts">Cohorts</TabsTrigger>
          <TabsTrigger value="pages">Page Analytics</TabsTrigger>
        </TabsList>

        {/* User Segments Analysis */}
        <TabsContent value="segments" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>User Behavior Segments</CardTitle>
                <CardDescription>Distribution of users by engagement level</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={behaviorData.behaviorSegments}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ segment, percent }) => `${segment}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="users"
                      nameKey="segment"
                    >
                      {behaviorData.behaviorSegments.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={SEGMENT_COLORS[entry.segment as keyof typeof SEGMENT_COLORS]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Segment Characteristics</CardTitle>
                <CardDescription>Detailed behavior patterns by segment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {behaviorData.behaviorSegments.map((segment) => (
                  <div key={segment.segment} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge 
                        style={{ backgroundColor: SEGMENT_COLORS[segment.segment as keyof typeof SEGMENT_COLORS] }}
                        className="text-white"
                      >
                        {segment.segment}
                      </Badge>
                      <span className="text-sm font-medium">{segment.users} users</span>
                    </div>
                    <div className="text-xs text-gray-600 space-y-1">
                      {segment.characteristics.map((char, idx) => (
                        <div key={idx}>• {char}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* User Journey Funnel */}
        <TabsContent value="journey" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>User Journey Funnel</CardTitle>
              <CardDescription>User progression through key platform milestones</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {behaviorData.userJourney.map((step, index) => (
                  <div key={step.step} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center">
                          {index + 1}
                        </div>
                        <span className="font-medium">{step.step}</span>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-600">{step.users.toLocaleString()} users</span>
                        {index > 0 && (
                          <Badge variant={step.dropoffRate > 50 ? 'destructive' : step.dropoffRate > 25 ? 'secondary' : 'default'}>
                            {step.dropoffRate.toFixed(1)}% dropoff
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Progress 
                      value={step.users / (behaviorData.userJourney[0]?.users || 1) * 100} 
                      className="h-2"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Engagement Patterns */}
        <TabsContent value="engagement" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hourly Activity Patterns</CardTitle>
              <CardDescription>User activity distribution throughout the day</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={behaviorData.engagementPatterns}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="hour" 
                    tickFormatter={(hour) => `${hour}:00`}
                  />
                  <YAxis />
                  <Tooltip 
                    labelFormatter={(hour) => `${hour}:00`}
                    formatter={(value) => [value, 'Activity']}
                  />
                  <Bar dataKey="activity" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cohort Analysis */}
        <TabsContent value="cohorts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Retention Analysis</CardTitle>
              <CardDescription>User retention patterns by monthly cohorts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-7 gap-2 text-xs font-medium text-gray-600">
                  <div>Cohort</div>
                  <div>Month 0</div>
                  <div>Month 1</div>
                  <div>Month 2</div>
                  <div>Month 3</div>
                  <div>Month 4</div>
                  <div>Month 5</div>
                </div>
                {behaviorData.cohortAnalysis.map((cohort) => (
                  <div key={cohort.cohort} className="grid grid-cols-7 gap-2 text-xs">
                    <div className="font-medium">{cohort.cohort}</div>
                    {cohort.retention.map((rate, index) => (
                      <div 
                        key={index}
                        className={`p-1 rounded text-center ${
                          rate > 50 ? 'bg-green-100 text-green-800' :
                          rate > 25 ? 'bg-yellow-100 text-yellow-800' :
                          rate > 0 ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {rate > 0 ? `${rate}%` : '-'}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Page Analytics */}
        <TabsContent value="pages" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Page Performance</CardTitle>
              <CardDescription>Most visited pages and user engagement</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {behaviorData.pageViews.slice(0, 10).map((page, index) => (
                  <div key={page.page} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 rounded bg-blue-100 text-blue-600 text-xs flex items-center justify-center font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium">{page.page || 'Unknown Page'}</div>
                        <div className="text-sm text-gray-600">{page.uniqueUsers} unique users</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{page.views.toLocaleString()}</div>
                      <div className="text-xs text-gray-500">views</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}