import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Wallet, 
  Clock, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  FileText,
  DollarSign,
  Users,
  History
} from 'lucide-react';
import { queryClient } from '@/lib/queryClient';

interface Redemption {
  id: string;
  userId: string;
  type: 'mobile' | 'gift_card' | 'crypto';
  amount: string;
  coinsCost: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'rejected';
  details: any;
  createdAt: string;
  processedAt: string | null;
}

interface RedemptionWithUser {
  redemption: Redemption;
  user: {
    id: string;
    username: string | null;
    firstName: string | null;
    telegramId: string;
  };
}

interface RedemptionAudit {
  id: string;
  redemptionId: string;
  previousStatus: string;
  newStatus: string;
  adminNotes: string | null;
  updatedBy: string | null;
  paymentReference: string | null;
  failureReason: string | null;
  createdAt: string;
}

interface RedemptionStats {
  statusBreakdown: Array<{
    status: string;
    count: number;
    totalAmount: number;
    totalCoins: number;
  }>;
  overall: {
    totalRedemptions: number;
    totalValue: number;
    totalCoinsRedeemed: number;
  };
}

export default function RedemptionAdminPage() {
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedRedemption, setSelectedRedemption] = useState<RedemptionWithUser | null>(null);
  const [updateData, setUpdateData] = useState({
    newStatus: '',
    adminNotes: '',
    paymentReference: '',
    failureReason: ''
  });

  // Fetch redemptions
  const { data: redemptionsData, isLoading: redemptionsLoading } = useQuery({
    queryKey: ['/api/admin/redemptions', selectedStatus],
    queryFn: async () => {
      const url = selectedStatus === 'all' 
        ? '/api/admin/redemptions' 
        : `/api/admin/redemptions?status=${selectedStatus}`;
      const response = await fetch(url);
      return response.json() as Promise<{ redemptions: RedemptionWithUser[] }>;
    }
  });

  // Fetch redemption statistics
  const { data: statsData } = useQuery({
    queryKey: ['/api/admin/redemptions/stats'],
    queryFn: async () => {
      const response = await fetch('/api/admin/redemptions/stats');
      return response.json() as Promise<RedemptionStats>;
    }
  });

  // Update redemption status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (data: { redemptionId: string } & typeof updateData) => {
      const response = await fetch('/api/admin/redemptions/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/redemptions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/redemptions/stats'] });
      setSelectedRedemption(null);
      setUpdateData({ newStatus: '', adminNotes: '', paymentReference: '', failureReason: '' });
    }
  });

  // Fetch audit trail for selected redemption
  const { data: auditData } = useQuery({
    queryKey: ['/api/admin/redemptions', selectedRedemption?.redemption.id, 'audit'],
    queryFn: async () => {
      const response = await fetch(`/api/admin/redemptions/${selectedRedemption?.redemption.id}/audit`);
      return response.json() as Promise<{ auditTrail: RedemptionAudit[] }>;
    },
    enabled: !!selectedRedemption
  });

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500 text-white';
      case 'processing': return 'bg-blue-500 text-white';
      case 'pending': return 'bg-yellow-500 text-black';
      case 'failed': return 'bg-red-500 text-white';
      case 'rejected': return 'bg-gray-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'processing': return <Clock className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'failed': return <XCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const handleStatusUpdate = () => {
    if (!selectedRedemption || !updateData.newStatus) return;
    
    updateStatusMutation.mutate({
      redemptionId: selectedRedemption.redemption.id,
      ...updateData,
      updatedBy: 'admin'
    });
  };

  const formatCurrency = (amount: string, type: string) => {
    const value = parseFloat(amount);
    switch (type) {
      case 'mobile': return `₹${value}`;
      case 'gift_card': return `₹${value}`;
      case 'crypto': return `$${value}`;
      default: return `₹${value}`;
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6" data-testid="redemption-admin-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Redemption Management</h1>
          <p className="text-muted-foreground">Process user redemptions and track audit trails</p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Redemptions</CardTitle>
            <Wallet className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statsData?.overall.totalRedemptions || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹{statsData?.overall.totalValue?.toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Coins Redeemed</CardTitle>
            <Users className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statsData?.overall.totalCoinsRedeemed?.toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {statsData?.statusBreakdown.find(s => s.status === 'pending')?.count || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="redemptions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="redemptions">Redemptions</TabsTrigger>
          <TabsTrigger value="statistics">Statistics</TabsTrigger>
        </TabsList>

        <TabsContent value="redemptions" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Redemption Requests</CardTitle>
                  <CardDescription>Manage and process user redemption requests</CardDescription>
                </div>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {redemptionsLoading ? (
                <div className="text-center py-4">Loading redemptions...</div>
              ) : (
                <div className="space-y-3">
                  {redemptionsData?.redemptions?.map((item) => (
                    <div key={item.redemption.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className={getStatusBadgeColor(item.redemption.status)}>
                            {getStatusIcon(item.redemption.status)}
                            <span className="ml-1">{item.redemption.status.toUpperCase()}</span>
                          </Badge>
                          <div className="font-medium">
                            {formatCurrency(item.redemption.amount, item.redemption.type)}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            ({item.redemption.coinsCost.toLocaleString()} RC)
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                          <div>
                            <span className="font-medium">User:</span> {item.user.firstName || item.user.username || 'Unknown'}
                          </div>
                          <div>
                            <span className="font-medium">Type:</span> {item.redemption.type.replace('_', ' ')}
                          </div>
                          <div>
                            <span className="font-medium">Date:</span> {new Date(item.redemption.createdAt).toLocaleDateString()}
                          </div>
                          <div>
                            <span className="font-medium">ID:</span> {item.redemption.id.slice(0, 8)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedRedemption(item)}
                              data-testid={`button-manage-${item.redemption.id}`}
                            >
                              Manage
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Manage Redemption</DialogTitle>
                              <DialogDescription>
                                Update status and add notes for redemption {item.redemption.id.slice(0, 8)}
                              </DialogDescription>
                            </DialogHeader>
                            
                            <div className="space-y-4">
                              {/* Redemption Details */}
                              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                                <div>
                                  <Label className="text-sm font-medium">Amount</Label>
                                  <p>{formatCurrency(item.redemption.amount, item.redemption.type)}</p>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Coins Cost</Label>
                                  <p>{item.redemption.coinsCost.toLocaleString()} RC</p>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">User</Label>
                                  <p>{item.user.firstName || item.user.username} ({item.user.telegramId})</p>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Type</Label>
                                  <p className="capitalize">{item.redemption.type.replace('_', ' ')}</p>
                                </div>
                              </div>

                              {/* Update Form */}
                              <div className="space-y-3">
                                <div>
                                  <Label>New Status</Label>
                                  <Select value={updateData.newStatus} onValueChange={(value) => setUpdateData(prev => ({ ...prev, newStatus: value }))}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select new status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="processing">Processing</SelectItem>
                                      <SelectItem value="completed">Completed</SelectItem>
                                      <SelectItem value="failed">Failed</SelectItem>
                                      <SelectItem value="rejected">Rejected</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div>
                                  <Label>Admin Notes</Label>
                                  <Textarea
                                    placeholder="Add notes about this status update..."
                                    value={updateData.adminNotes}
                                    onChange={(e) => setUpdateData(prev => ({ ...prev, adminNotes: e.target.value }))}
                                  />
                                </div>

                                <div>
                                  <Label>Payment Reference (for completed)</Label>
                                  <Input
                                    placeholder="Transaction ID, UPI reference, etc."
                                    value={updateData.paymentReference}
                                    onChange={(e) => setUpdateData(prev => ({ ...prev, paymentReference: e.target.value }))}
                                  />
                                </div>

                                <div>
                                  <Label>Failure Reason (for failed/rejected)</Label>
                                  <Input
                                    placeholder="Why did this redemption fail?"
                                    value={updateData.failureReason}
                                    onChange={(e) => setUpdateData(prev => ({ ...prev, failureReason: e.target.value }))}
                                  />
                                </div>
                              </div>

                              {/* Audit Trail */}
                              {auditData?.auditTrail && auditData.auditTrail.length > 0 && (
                                <div className="space-y-2">
                                  <Label className="flex items-center gap-2">
                                    <History className="w-4 h-4" />
                                    Audit Trail
                                  </Label>
                                  <div className="max-h-40 overflow-y-auto space-y-2">
                                    {auditData.auditTrail.map((audit) => (
                                      <div key={audit.id} className="text-sm p-2 bg-muted rounded">
                                        <div className="flex items-center justify-between">
                                          <span className="font-medium">
                                            {audit.previousStatus} → {audit.newStatus}
                                          </span>
                                          <span className="text-muted-foreground">
                                            {new Date(audit.createdAt).toLocaleString()}
                                          </span>
                                        </div>
                                        {audit.adminNotes && (
                                          <p className="text-muted-foreground mt-1">{audit.adminNotes}</p>
                                        )}
                                        {audit.paymentReference && (
                                          <p className="text-green-600 mt-1">Ref: {audit.paymentReference}</p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div className="flex justify-end gap-2">
                                <Button 
                                  onClick={handleStatusUpdate}
                                  disabled={!updateData.newStatus || updateStatusMutation.isPending}
                                >
                                  {updateStatusMutation.isPending ? 'Updating...' : 'Update Status'}
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-8 text-muted-foreground">
                      No redemptions found
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="statistics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Redemption Statistics</CardTitle>
              <CardDescription>Breakdown by status and overall metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {statsData?.statusBreakdown.map((stat) => (
                  <div key={stat.status} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <Badge className={getStatusBadgeColor(stat.status)}>
                        {stat.status.toUpperCase()}
                      </Badge>
                      <span className="font-medium">{stat.count} requests</span>
                    </div>
                    <div className="text-right text-sm">
                      <div>₹{stat.totalAmount?.toLocaleString() || 0}</div>
                      <div className="text-muted-foreground">{stat.totalCoins?.toLocaleString() || 0} RC</div>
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