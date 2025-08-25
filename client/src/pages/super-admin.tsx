import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { 
  Search, 
  Users, 
  Coins, 
  Gift,
  Ban,
  UserCheck,
  RotateCcw,
  Plus,
  Eye,
  Edit,
  Trash2,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  ArrowLeft
} from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { AdminGuard } from '@/components/AdminGuard';
import { Link } from 'wouter';

interface User {
  id: string;
  telegramId: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  coins: number;
  level: number;
  referralCode: string;
  totalReferrals: number;
  isActive: boolean;
  isBanned: boolean;
  banReason: string | null;
  createdAt: string;
}

interface SearchResult {
  users: User[];
}

interface PaginatedUsers {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// RC Operations Component
function RCOperationsTab({ selectedUsers, users, adjustCoinsMutation }: any) {
  const [operation, setOperation] = useState('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');

  const handleAdjustment = (userId: string) => {
    if (!amount || !reason) {
      alert('Please enter amount and reason');
      return;
    }

    adjustCoinsMutation.mutate({
      userId,
      amount: parseInt(amount),
      operation,
      reason
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-white">Manual RC Adjustment</CardTitle>
          <CardDescription className="text-blue-200">
            Add, deduct, or set RC balance for individual users
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-white">Operation</Label>
              <Select value={operation} onValueChange={setOperation}>
                <SelectTrigger className="bg-white/10 border-white/30 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="add">Add RC</SelectItem>
                  <SelectItem value="deduct">Deduct RC</SelectItem>
                  <SelectItem value="set">Set RC Balance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Amount</Label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="bg-white/10 border-white/30 text-white placeholder-white/50"
              />
            </div>
            <div>
              <Label className="text-white">Reason</Label>
              <Input
                placeholder="Reason for adjustment"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="bg-white/10 border-white/30 text-white placeholder-white/50"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual User RC Management */}
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-white">User RC Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {selectedUsers.length > 0 ? (
              selectedUsers.map((userId: string) => {
                const user = users.find((u: any) => u.id === userId);
                if (!user) return null;
                
                return (
                  <div key={userId} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div className="text-white">
                      <div className="font-medium">{user.firstName || user.username}</div>
                      <div className="text-sm text-blue-300">Current: {user.coins.toLocaleString()} RC</div>
                    </div>
                    <Button
                      onClick={() => handleAdjustment(userId)}
                      disabled={adjustCoinsMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {operation === 'add' && '+'}
                      {operation === 'deduct' && '-'}
                      {operation === 'set' && '='}
                      {amount} RC
                    </Button>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-blue-300">
                Select users from the User Management tab to perform RC operations
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Manual Redemptions Component
function ManualRedemptionsTab({ selectedUsers, users, createRedemptionMutation }: any) {
  const [redemptionType, setRedemptionType] = useState('gift_card');
  const [amount, setAmount] = useState('');
  const [details, setDetails] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const handleCreateRedemption = (userId: string) => {
    if (!amount || !details) {
      alert('Please enter amount and details');
      return;
    }

    createRedemptionMutation.mutate({
      userId,
      type: redemptionType,
      amount: parseFloat(amount),
      details,
      adminNotes
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-white">Create Manual Redemption</CardTitle>
          <CardDescription className="text-blue-200">
            Process redemptions manually without user action
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Redemption Type</Label>
              <Select value={redemptionType} onValueChange={setRedemptionType}>
                <SelectTrigger className="bg-white/10 border-white/30 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mobile">Mobile/DTH Recharge</SelectItem>
                  <SelectItem value="gift_card">Gift Cards</SelectItem>
                  <SelectItem value="game_codes">Game Codes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Amount (₹)</Label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="bg-white/10 border-white/30 text-white placeholder-white/50"
              />
            </div>
          </div>
          <div>
            <Label className="text-white">Redemption Details</Label>
            <Textarea
              placeholder="Enter redemption details (mobile number, gift card type, etc.)"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="bg-white/10 border-white/30 text-white placeholder-white/50"
            />
          </div>
          <div>
            <Label className="text-white">Admin Notes (Optional)</Label>
            <Textarea
              placeholder="Internal notes (not visible to user)"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="bg-white/10 border-white/30 text-white placeholder-white/50"
            />
          </div>
        </CardContent>
      </Card>

      {/* Individual User Redemption Management */}
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-white">User Redemption Processing</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {selectedUsers.length > 0 ? (
              selectedUsers.map((userId: string) => {
                const user = users.find((u: any) => u.id === userId);
                if (!user) return null;
                
                const rcCost = parseFloat(amount) * 100; // Assuming 1₹ = 100 RC
                const canAfford = user.coins >= rcCost;
                
                return (
                  <div key={userId} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div className="text-white">
                      <div className="font-medium">{user.firstName || user.username}</div>
                      <div className="text-sm text-blue-300">Current: {user.coins.toLocaleString()} RC</div>
                      {rcCost > 0 && (
                        <div className={`text-sm ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
                          Cost: {rcCost.toLocaleString()} RC
                        </div>
                      )}
                    </div>
                    <Button
                      onClick={() => handleCreateRedemption(userId)}
                      disabled={createRedemptionMutation.isPending || !canAfford || !amount || !details}
                      className={canAfford ? "bg-green-600 hover:bg-green-700" : "bg-red-600 cursor-not-allowed"}
                    >
                      {canAfford ? 'Create Redemption' : 'Insufficient RC'}
                    </Button>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-blue-300">
                Select users from the User Management tab to create redemptions
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Bulk Operations Component
function BulkOperationsTab({ selectedUsers, users, bulkActionMutation }: any) {
  const [bulkAction, setBulkAction] = useState('ban');
  const [bulkValue, setBulkValue] = useState('');
  const [bulkReason, setBulkReason] = useState('');

  const handleBulkAction = () => {
    if (!bulkReason) {
      alert('Please enter a reason for this action');
      return;
    }

    if (selectedUsers.length === 0) {
      alert('Please select users first');
      return;
    }

    const confirmMessage = `Are you sure you want to ${bulkAction} ${selectedUsers.length} users?`;
    if (!confirm(confirmMessage)) return;

    bulkActionMutation.mutate({
      userIds: selectedUsers,
      action: bulkAction,
      value: bulkValue ? parseInt(bulkValue) : undefined,
      reason: bulkReason
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-white">Bulk Operations</CardTitle>
          <CardDescription className="text-blue-200">
            Perform actions on multiple users simultaneously
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-white">Action</Label>
              <Select value={bulkAction} onValueChange={setBulkAction}>
                <SelectTrigger className="bg-white/10 border-white/30 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ban">Ban Users</SelectItem>
                  <SelectItem value="unban">Unban Users</SelectItem>
                  <SelectItem value="reset_balance">Reset RC Balance</SelectItem>
                  <SelectItem value="add_coins">Add RC to All</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {bulkAction === 'add_coins' && (
              <div>
                <Label className="text-white">RC Amount</Label>
                <Input
                  type="number"
                  placeholder="Enter RC amount"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="bg-white/10 border-white/30 text-white placeholder-white/50"
                />
              </div>
            )}
            <div>
              <Label className="text-white">Reason</Label>
              <Input
                placeholder="Reason for this action"
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                className="bg-white/10 border-white/30 text-white placeholder-white/50"
              />
            </div>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
            <div className="text-white">
              <div className="font-medium">Selected Users: {selectedUsers.length}</div>
              <div className="text-sm text-blue-300">
                Action: {bulkAction.replace('_', ' ').toUpperCase()}
                {bulkValue && ` (${bulkValue} RC)`}
              </div>
            </div>
            <Button
              onClick={handleBulkAction}
              disabled={bulkActionMutation.isPending || selectedUsers.length === 0}
              className="bg-orange-600 hover:bg-orange-700"
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Execute Bulk Action
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Selected Users Preview */}
      {selectedUsers.length > 0 && (
        <Card className="bg-white/10 backdrop-blur-sm border-white/20">
          <CardHeader>
            <CardTitle className="text-white">Selected Users Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {selectedUsers.map((userId: string) => {
                const user = users.find((u: any) => u.id === userId);
                if (!user) return null;
                
                return (
                  <div key={userId} className="flex items-center justify-between p-2 bg-white/5 rounded">
                    <div className="text-white text-sm">
                      {user.firstName || user.username} ({user.coins.toLocaleString()} RC)
                    </div>
                    <Badge variant={user.isBanned ? "destructive" : "secondary"}>
                      {user.isBanned ? 'Banned' : 'Active'}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function SuperAdminPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('username');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const { toast } = useToast();

  // User search
  const { data: searchResults, isLoading: searchLoading } = useQuery({
    queryKey: ['/api/admin/users/search', searchQuery, searchType],
    queryFn: async () => {
      if (!searchQuery || searchQuery.length < 2) return { users: [] };
      const response = await fetch(`/api/admin/users/search?query=${encodeURIComponent(searchQuery)}&type=${searchType}`);
      return response.json() as Promise<SearchResult>;
    },
    enabled: searchQuery.length >= 2
  });

  // All users with pagination
  const { data: allUsers, isLoading: usersLoading } = useQuery({
    queryKey: ['/api/admin/users', currentPage],
    queryFn: async () => {
      const response = await fetch(`/api/admin/users?page=${currentPage}&limit=20`);
      return response.json() as Promise<PaginatedUsers>;
    }
  });

  // Manual RC adjustment mutation
  const adjustCoinsMutation = useMutation({
    mutationFn: async (data: { userId: string; amount: number; operation: string; reason: string }) => {
      return apiRequest('POST', '/api/admin/users/adjust-coins', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({ title: 'RC adjustment completed successfully!' });
    },
    onError: () => {
      toast({ title: 'Failed to adjust RC', variant: 'destructive' });
    }
  });

  // Manual redemption creation mutation
  const createRedemptionMutation = useMutation({
    mutationFn: async (data: { userId: string; type: string; amount: number; details: string; adminNotes?: string }) => {
      return apiRequest('POST', '/api/admin/redemptions/create', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({ title: 'Redemption created successfully!' });
    },
    onError: () => {
      toast({ title: 'Failed to create redemption', variant: 'destructive' });
    }
  });

  // Bulk actions mutation
  const bulkActionMutation = useMutation({
    mutationFn: async (data: { userIds: string[]; action: string; value?: number; reason: string }) => {
      return apiRequest('POST', '/api/admin/users/bulk-action', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      setSelectedUsers([]);
      toast({ title: 'Bulk action completed successfully!' });
    },
    onError: () => {
      toast({ title: 'Failed to perform bulk action', variant: 'destructive' });
    }
  });

  const displayUsers = searchQuery.length >= 2 ? searchResults?.users || [] : allUsers?.users || [];

  const handleUserSelect = (userId: string, checked: boolean) => {
    if (checked) {
      setSelectedUsers([...selectedUsers, userId]);
    } else {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(displayUsers.map(user => user.id));
    } else {
      setSelectedUsers([]);
    }
  };

  const formatUserName = (user: User) => {
    return user.firstName || user.username || `User ${user.telegramId}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <AdminGuard pageName="Super Admin Dashboard">
      <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/admin">
                <Button variant="ghost" size="sm" className="text-white hover:bg-white/10">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Admin
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-white">Super Admin Dashboard</h1>
                <p className="text-blue-200">Complete control over users, RC, and redemptions</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="text-white border-white/30">
                Total Users: {allUsers?.pagination.total || 0}
              </Badge>
              <Badge variant="outline" className="text-white border-white/30">
                Selected: {selectedUsers.length}
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6">
        <Tabs defaultValue="user-management" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-white/10 backdrop-blur-sm">
            <TabsTrigger value="user-management" className="text-white data-[state=active]:bg-white/20">
              <Users className="h-4 w-4 mr-2" />
              User Management
            </TabsTrigger>
            <TabsTrigger value="rc-operations" className="text-white data-[state=active]:bg-white/20">
              <Coins className="h-4 w-4 mr-2" />
              RC Operations
            </TabsTrigger>
            <TabsTrigger value="redemptions" className="text-white data-[state=active]:bg-white/20">
              <Gift className="h-4 w-4 mr-2" />
              Manual Redemptions
            </TabsTrigger>
            <TabsTrigger value="bulk-actions" className="text-white data-[state=active]:bg-white/20">
              <DollarSign className="h-4 w-4 mr-2" />
              Bulk Operations
            </TabsTrigger>
          </TabsList>

          {/* User Management Tab */}
          <TabsContent value="user-management">
            <div className="space-y-6">
              {/* Search Section */}
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-white">Search Users</CardTitle>
                  <CardDescription className="text-blue-200">
                    Find users by username, Telegram ID, referral code, or user ID
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <Input
                        placeholder="Enter search query..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-white/10 border-white/30 text-white placeholder-white/50"
                        data-testid="input-user-search"
                      />
                    </div>
                    <Select value={searchType} onValueChange={setSearchType}>
                      <SelectTrigger className="w-48 bg-white/10 border-white/30 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="username">Username</SelectItem>
                        <SelectItem value="telegram_id">Telegram ID</SelectItem>
                        <SelectItem value="referral_code">Referral Code</SelectItem>
                        <SelectItem value="id">User ID</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="secondary" disabled={searchQuery.length < 2}>
                      <Search className="h-4 w-4 mr-2" />
                      Search
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Users Table */}
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">
                        {searchQuery.length >= 2 ? 'Search Results' : 'All Users'}
                      </CardTitle>
                      <CardDescription className="text-blue-200">
                        {searchQuery.length >= 2 
                          ? `Found ${searchResults?.users.length || 0} users`
                          : `Page ${currentPage} of ${allUsers?.pagination.pages || 1}`
                        }
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSelectAll(selectedUsers.length !== displayUsers.length)}
                        className="text-white border-white/30 hover:bg-white/10"
                      >
                        {selectedUsers.length === displayUsers.length ? 'Deselect All' : 'Select All'}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/20">
                          <TableHead className="text-white">
                            <Checkbox
                              checked={selectedUsers.length === displayUsers.length && displayUsers.length > 0}
                              onCheckedChange={handleSelectAll}
                            />
                          </TableHead>
                          <TableHead className="text-white">User</TableHead>
                          <TableHead className="text-white">RC Balance</TableHead>
                          <TableHead className="text-white">Referrals</TableHead>
                          <TableHead className="text-white">Status</TableHead>
                          <TableHead className="text-white">Joined</TableHead>
                          <TableHead className="text-white">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {displayUsers.map((user) => (
                          <TableRow key={user.id} className="border-white/10">
                            <TableCell>
                              <Checkbox
                                checked={selectedUsers.includes(user.id)}
                                onCheckedChange={(checked) => handleUserSelect(user.id, checked as boolean)}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="text-white">
                                <div className="font-medium">{formatUserName(user)}</div>
                                <div className="text-sm text-blue-300">@{user.username || 'N/A'}</div>
                                <div className="text-xs text-blue-400">ID: {user.telegramId}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-white font-mono">
                                {user.coins.toLocaleString()} RC
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-white">
                                {user.totalReferrals}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                {user.isBanned ? (
                                  <Badge variant="destructive">
                                    <Ban className="h-3 w-3 mr-1" />
                                    Banned
                                  </Badge>
                                ) : user.isActive ? (
                                  <Badge className="bg-green-600">
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Active
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary">Inactive</Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-blue-200 text-sm">
                              {formatDate(user.createdAt)}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-white border-white/30 hover:bg-white/10"
                                  data-testid={`button-view-${user.id}`}
                                >
                                  <Eye className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-white border-white/30 hover:bg-white/10"
                                  data-testid={`button-edit-${user.id}`}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  {searchQuery.length < 2 && allUsers?.pagination && (
                    <div className="flex items-center justify-between mt-4">
                      <div className="text-blue-200 text-sm">
                        Showing {((currentPage - 1) * 20) + 1} to {Math.min(currentPage * 20, allUsers.pagination.total)} of {allUsers.pagination.total} users
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="text-white border-white/30 hover:bg-white/10"
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => p + 1)}
                          disabled={currentPage >= (allUsers.pagination.pages || 1)}
                          className="text-white border-white/30 hover:bg-white/10"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* RC Operations Tab */}
          <TabsContent value="rc-operations">
            <RCOperationsTab 
              selectedUsers={selectedUsers}
              users={displayUsers}
              adjustCoinsMutation={adjustCoinsMutation}
            />
          </TabsContent>

          {/* Manual Redemptions Tab */}
          <TabsContent value="redemptions">
            <ManualRedemptionsTab 
              selectedUsers={selectedUsers}
              users={displayUsers}
              createRedemptionMutation={createRedemptionMutation}
            />
          </TabsContent>

          {/* Bulk Operations Tab */}
          <TabsContent value="bulk-actions">
            <BulkOperationsTab 
              selectedUsers={selectedUsers}
              users={displayUsers}
              bulkActionMutation={bulkActionMutation}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
    </AdminGuard>
  );
}

// RC Operations Component
