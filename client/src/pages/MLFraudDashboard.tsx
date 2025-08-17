import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Brain, TrendingUp, Users, Shield, Activity, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
// import { Progress } from "@/components/ui/progress"; // Component not available

interface MLFraudDashboardData {
  trends: Array<{
    date: string;
    totalAssessments: number;
    highRiskUsers: number;
    fraudPrevented: number;
    modelAccuracy: number;
    falsePositiveRate: number;
  }>;
  highRiskUsers: Array<{
    userId: string;
    username: string;
    telegramId: string;
    riskLevel: string;
    riskScore: number;
    lastAssessment: string;
  }>;
  modelMetrics: {
    modelStatus: string;
    trainingDataSize: number;
    weeklyAssessments: number;
    averageConfidence: number;
    highRiskDetected: number;
  };
}

interface RealtimeAlert {
  type: string;
  userId?: string;
  alertType?: string;
  severity?: string;
  message?: string;
  timestamp: string;
  requiresImmedateAction?: boolean;
}

export default function MLFraudDashboard() {
  const [alerts, setAlerts] = useState<RealtimeAlert[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const queryClient = useQueryClient();

  const { data: dashboardData, isLoading, error } = useQuery<MLFraudDashboardData>({
    queryKey: ['/api/ml-fraud/dashboard'],
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  const { data: analytics } = useQuery<{
    timeRange: string;
    totalAssessments: number;
    riskDistribution: {
      very_low: number;
      low: number;
      medium: number;
      high: number;
      critical: number;
    };
    actionsTaken: number;
    actionRate: number;
    detectionRate: number;
    averageConfidence: number;
  }>({
    queryKey: ['/api/ml-fraud/analytics'],
    refetchInterval: 60000 // Refresh every minute
  });

  // Setup real-time alerts
  useEffect(() => {
    const eventSource = new EventSource('/api/ml-fraud/alerts/stream');
    
    eventSource.onopen = () => {
      setIsConnected(true);
    };

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'alert') {
        setAlerts(prev => [data, ...prev.slice(0, 9)]); // Keep last 10 alerts
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const handleRetrainModel = async () => {
    try {
      const response = await fetch('/api/ml-fraud/retrain', { method: 'POST' });
      const result = await response.json();
      
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ['/api/ml-fraud/dashboard'] });
        alert('Model retraining initiated successfully');
      } else {
        alert('Model retraining failed: ' + result.message);
      }
    } catch (error) {
      alert('Failed to retrain model');
    }
  };

  const getRiskBadgeColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'default';
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading ML Fraud Dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Failed to load ML fraud dashboard. Please try again later.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="ml-fraud-dashboard">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">ML Fraud Detection</h1>
          <p className="text-muted-foreground">
            Advanced machine learning powered fraud prevention system
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm">{isConnected ? 'Live' : 'Disconnected'}</span>
          </div>
          <Button onClick={handleRetrainModel} data-testid="button-retrain-model">
            <Brain className="h-4 w-4 mr-2" />
            Retrain Model
          </Button>
        </div>
      </div>

      {/* Real-time Alerts */}
      {alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-orange-500" />
              Real-time Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alerts.slice(0, 3).map((alert, index) => (
                <Alert key={index} variant={getAlertColor(alert.severity || 'default')}>
                  <div className="flex justify-between items-start">
                    <div>
                      <AlertTitle className="text-sm">{alert.alertType}</AlertTitle>
                      <AlertDescription className="text-sm">
                        {alert.message}
                        {alert.userId && <span className="ml-2 font-mono">User: {alert.userId}</span>}
                      </AlertDescription>
                    </div>
                    <Badge variant={alert.requiresImmedateAction ? 'destructive' : 'secondary'}>
                      {alert.severity}
                    </Badge>
                  </div>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Model Status</CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardData?.modelMetrics.modelStatus === 'active' ? 'Active' : 'Training'}
            </div>
            <p className="text-xs text-muted-foreground">
              {dashboardData?.modelMetrics.trainingDataSize} training samples
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Assessments</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-weekly-assessments">
              {dashboardData?.modelMetrics.weeklyAssessments || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              {dashboardData?.modelMetrics.highRiskDetected || 0} high-risk detected
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Model Confidence</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round((dashboardData?.modelMetrics.averageConfidence || 0) * 100)}%
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className="bg-blue-600 h-2 rounded-full" 
                style={{ width: `${(dashboardData?.modelMetrics.averageConfidence || 0) * 100}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Detection Rate</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics?.detectionRate || 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              Past 7 days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="high-risk">High-Risk Users</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Model Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Model Performance</CardTitle>
                <CardDescription>Real-time ML model metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span>Training Data Size</span>
                  <Badge variant="outline">
                    {dashboardData?.modelMetrics.trainingDataSize || 0} samples
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span>Average Confidence</span>
                  <Badge variant="outline">
                    {Math.round((dashboardData?.modelMetrics.averageConfidence || 0) * 100)}%
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span>Weekly Assessments</span>
                  <Badge variant="outline">
                    {dashboardData?.modelMetrics.weeklyAssessments || 0}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Risk Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Risk Distribution</CardTitle>
                <CardDescription>Current risk level breakdown</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {analytics?.riskDistribution && Object.entries(analytics.riskDistribution).map(([level, count]) => (
                  <div key={level} className="flex justify-between items-center">
                    <span className="capitalize">{level.replace('_', ' ')}</span>
                    <Badge variant={getRiskBadgeColor(level) as any}>
                      {count as number}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="high-risk" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2" />
                High-Risk Users
              </CardTitle>
              <CardDescription>
                Users flagged as high or critical risk by the ML model
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardData?.highRiskUsers.map((user) => (
                  <div key={user.userId} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div>
                        <p className="font-medium">{user.username || 'Unknown'}</p>
                        <p className="text-sm text-muted-foreground">ID: {user.userId}</p>
                        <p className="text-sm text-muted-foreground">Telegram: {user.telegramId}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-medium">Risk Score: {user.riskScore}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(user.lastAssessment).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant={getRiskBadgeColor(user.riskLevel) as any}>
                        {user.riskLevel}
                      </Badge>
                    </div>
                  </div>
                ))}
                {(!dashboardData?.highRiskUsers || dashboardData.highRiskUsers.length === 0) && (
                  <p className="text-center text-muted-foreground py-8">
                    No high-risk users detected
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Fraud Detection Trends</CardTitle>
              <CardDescription>7-day trend analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardData?.trends.map((trend) => (
                  <div key={trend.date} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">{new Date(trend.date).toLocaleDateString()}</p>
                      <p className="text-sm text-muted-foreground">
                        {trend.totalAssessments} assessments
                      </p>
                    </div>
                    <div className="flex items-center space-x-4 text-sm">
                      <span>High Risk: {trend.highRiskUsers}</span>
                      <span>Prevented: {trend.fraudPrevented}</span>
                      <span>Accuracy: {Math.round(trend.modelAccuracy)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>System Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span>Total Assessments</span>
                  <Badge variant="outline">{analytics?.totalAssessments || 0}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Action Rate</span>
                  <Badge variant="outline">{analytics?.actionRate || 0}%</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Detection Rate</span>
                  <Badge variant="outline">{analytics?.detectionRate || 0}%</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Model Quality</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span>Average Confidence</span>
                  <Badge variant="outline">{analytics?.averageConfidence || 0}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Actions Taken</span>
                  <Badge variant="outline">{analytics?.actionsTaken || 0}</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}