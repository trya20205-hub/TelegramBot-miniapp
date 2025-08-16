import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  AlertTriangle, 
  Shield, 
  Users, 
  TrendingUp,
  Search,
  Ban,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface FraudDetection {
  id: string;
  userId: string;
  riskType: string;
  riskLevel: string;
  details: {
    riskScore: number;
    factors: string[];
    timestamp: string;
  };
  action: string | null;
  actionTaken: boolean;
  createdAt: string;
}

interface RiskAssessment {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number;
  riskFactors: string[];
  recommendations: string[];
}

export default function FraudAdminPage() {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [assessmentData, setAssessmentData] = useState({
    userId: '',
    ipAddress: '',
    deviceId: ''
  });

  // Fetch fraud detection logs
  const { data: fraudLogs, isLoading: fraudLogsLoading } = useQuery({
    queryKey: ['/api/admin/fraud-logs'],
    queryFn: async () => {
      const response = await fetch('/api/admin/fraud-logs');
      return response.json() as Promise<{ fraudHistory: FraudDetection[] }>;
    }
  });

  // Manual fraud assessment mutation
  const assessRiskMutation = useMutation({
    mutationFn: async (data: typeof assessmentData) => {
      const response = await fetch('/api/fraud/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return response.json() as Promise<RiskAssessment>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/fraud-logs'] });
    }
  });

  // Pattern detection mutation
  const detectPatternsMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/fraud/detect-patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/fraud-logs'] });
    }
  });

  // User fraud history query
  const { data: userFraudHistory } = useQuery({
    queryKey: ['/api/user', selectedUserId, 'fraud-history'],
    queryFn: async () => {
      const response = await fetch(`/api/user/${selectedUserId}/fraud-history`);
      return response.json() as Promise<{ fraudHistory: FraudDetection[] }>;
    },
    enabled: !!selectedUserId
  });

  const getRiskBadgeColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-black';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const handleAssessRisk = () => {
    if (!assessmentData.userId) return;
    assessRiskMutation.mutate(assessmentData);
  };

  return (
    <div className="container mx-auto py-6 space-y-6" data-testid="fraud-admin-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Fraud Detection Dashboard</h1>
          <p className="text-muted-foreground">Monitor and manage platform security</p>
        </div>
        <Button 
          onClick={() => detectPatternsMutation.mutate()}
          disabled={detectPatternsMutation.isPending}
          data-testid="button-detect-patterns"
        >
          <Shield className="w-4 h-4 mr-2" />
          {detectPatternsMutation.isPending ? 'Scanning...' : 'Detect Patterns'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {fraudLogs?.fraudHistory?.filter((log: FraudDetection) => log.riskLevel === 'critical').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Risk</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {fraudLogs?.fraudHistory?.filter((log: FraudDetection) => log.riskLevel === 'high').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Medium Risk</CardTitle>
            <Users className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {fraudLogs?.fraudHistory?.filter((log: FraudDetection) => log.riskLevel === 'medium').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Flags</CardTitle>
            <Shield className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {fraudLogs?.fraudHistory?.length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="assessment">Risk Assessment</TabsTrigger>
          <TabsTrigger value="user-lookup">User Lookup</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Fraud Detections</CardTitle>
              <CardDescription>Latest security alerts and risk assessments</CardDescription>
            </CardHeader>
            <CardContent>
              {fraudLogsLoading ? (
                <div className="text-center py-4">Loading fraud logs...</div>
              ) : (
                <div className="space-y-3">
                  {fraudLogs?.fraudHistory?.slice(0, 10).map((log: FraudDetection) => (
                    <div key={log.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={getRiskBadgeColor(log.riskLevel)}>
                            {log.riskLevel.toUpperCase()}
                          </Badge>
                          <span className="font-medium">User: {log.userId.slice(0, 8)}</span>
                          <span className="text-sm text-muted-foreground">
                            Score: {log.details?.riskScore || 0}/100
                          </span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {log.details?.factors?.slice(0, 2).join(', ') || 'No factors listed'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(log.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {log.actionTaken ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-8 text-muted-foreground">
                      No fraud detections found
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assessment" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Manual Risk Assessment</CardTitle>
              <CardDescription>Assess fraud risk for specific users</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="userId">User ID</Label>
                  <Input
                    id="userId"
                    placeholder="Enter user ID"
                    value={assessmentData.userId}
                    onChange={(e) => setAssessmentData(prev => ({ ...prev, userId: e.target.value }))}
                    data-testid="input-user-id"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ipAddress">IP Address (optional)</Label>
                  <Input
                    id="ipAddress"
                    placeholder="Enter IP address"
                    value={assessmentData.ipAddress}
                    onChange={(e) => setAssessmentData(prev => ({ ...prev, ipAddress: e.target.value }))}
                    data-testid="input-ip-address"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deviceId">Device ID (optional)</Label>
                  <Input
                    id="deviceId"
                    placeholder="Enter device ID"
                    value={assessmentData.deviceId}
                    onChange={(e) => setAssessmentData(prev => ({ ...prev, deviceId: e.target.value }))}
                    data-testid="input-device-id"
                  />
                </div>
              </div>
              
              <Button 
                onClick={handleAssessRisk}
                disabled={!assessmentData.userId || assessRiskMutation.isPending}
                data-testid="button-assess-risk"
              >
                <Shield className="w-4 h-4 mr-2" />
                {assessRiskMutation.isPending ? 'Assessing...' : 'Assess Risk'}
              </Button>

              {assessRiskMutation.data && (
                <Alert className="mt-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span>Risk Level:</span>
                        <Badge className={getRiskBadgeColor((assessRiskMutation.data as RiskAssessment).riskLevel)}>
                          {(assessRiskMutation.data as RiskAssessment).riskLevel.toUpperCase()}
                        </Badge>
                        <span>Score: {(assessRiskMutation.data as RiskAssessment).riskScore}/100</span>
                      </div>
                      {(assessRiskMutation.data as RiskAssessment).riskFactors.length > 0 && (
                        <div>
                          <strong>Risk Factors:</strong>
                          <ul className="list-disc list-inside mt-1">
                            {(assessRiskMutation.data as RiskAssessment).riskFactors.map((factor: string, index: number) => (
                              <li key={index} className="text-sm">{factor}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="user-lookup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Fraud History</CardTitle>
              <CardDescription>Look up fraud history for specific users</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter User ID"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  data-testid="input-search-user"
                />
                <Button variant="outline" data-testid="button-search-user">
                  <Search className="w-4 h-4" />
                </Button>
              </div>

              {userFraudHistory && (
                <div className="space-y-3">
                  <h3 className="font-semibold">Fraud History for User: {selectedUserId}</h3>
                  {userFraudHistory.fraudHistory?.length > 0 ? (
                    userFraudHistory.fraudHistory.map((log: FraudDetection) => (
                      <div key={log.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <Badge className={getRiskBadgeColor(log.riskLevel)}>
                            {log.riskLevel.toUpperCase()}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="text-sm">
                          <p><strong>Risk Type:</strong> {log.riskType}</p>
                          <p><strong>Score:</strong> {log.details?.riskScore || 0}/100</p>
                          {log.details?.factors && (
                            <div>
                              <strong>Factors:</strong>
                              <ul className="list-disc list-inside ml-2">
                                {log.details.factors.map((factor: string, index: number) => (
                                  <li key={index}>{factor}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      No fraud history found for this user
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}