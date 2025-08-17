import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Building2, Plus, Eye, BarChart3, CreditCard, Users } from 'lucide-react';
import type { Brand, Campaign, SponsoredTask } from '@shared/schema';

interface CampaignFormData {
  name: string;
  description: string;
  budget: number;
  costPerCompletion: number;
  maxCompletions: number;
  maxCompletionsPerUser: number;
  startDate: string;
  endDate: string;
  targetAudience: {
    countries: string[];
    ageRange: string;
    interests: string[];
  };
}

export default function BrandPortal() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showCampaignForm, setShowCampaignForm] = useState(false);

  // Fetch brand data
  const { data: brand, isLoading: brandLoading } = useQuery({
    queryKey: ['/api/brands/profile'],
    retry: false,
  });

  const { data: campaigns = [], isLoading: campaignsLoading } = useQuery({
    queryKey: ['/api/brands/campaigns'],
    retry: false,
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/brands/analytics'],
    retry: false,
  });

  // Campaign creation
  const createCampaignMutation = useMutation({
    mutationFn: async (campaignData: CampaignFormData) => {
      const response = await apiRequest('POST', '/api/brands/campaigns', campaignData);
      if (!response.ok) throw new Error('Failed to create campaign');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Campaign Created",
        description: "Your campaign has been submitted for review.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/brands/campaigns'] });
      setShowCampaignForm(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const [campaignForm, setCampaignForm] = useState<CampaignFormData>({
    name: '',
    description: '',
    budget: 0,
    costPerCompletion: 0,
    maxCompletions: 1000,
    maxCompletionsPerUser: 1,
    startDate: '',
    endDate: '',
    targetAudience: {
      countries: ['IN'],
      ageRange: '18-65',
      interests: []
    }
  });

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    createCampaignMutation.mutate(campaignForm);
  };

  if (brandLoading) {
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
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-black dark:text-white">Brand Portal</h1>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {brand?.companyName || 'Sponsored Task Marketplace'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={brand?.isVerified ? "default" : "secondary"}>
                {brand?.isVerified ? "Verified" : "Pending Verification"}
              </Badge>
              <Badge variant="outline">{brand?.tier || 'Basic'}</Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="dashboard" data-testid="tab-dashboard">
              <BarChart3 className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="campaigns" data-testid="tab-campaigns">
              <Eye className="w-4 h-4 mr-2" />
              Campaigns
            </TabsTrigger>
            <TabsTrigger value="create" data-testid="tab-create">
              <Plus className="w-4 h-4 mr-2" />
              Create Campaign
            </TabsTrigger>
            <TabsTrigger value="billing" data-testid="tab-billing">
              <CreditCard className="w-4 h-4 mr-2" />
              Billing
            </TabsTrigger>
            <TabsTrigger value="audience" data-testid="tab-audience">
              <Users className="w-4 h-4 mr-2" />
              Audience
            </TabsTrigger>
          </TabsList>

          {/* Dashboard */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-black">Active Campaigns</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black">
                    {campaigns.filter((c: Campaign) => c.status === 'active').length}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-black">Total Spend</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black">
                    ₹{((analytics?.totalSpent || 0) / 100).toLocaleString()}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-black">Task Completions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black">
                    {analytics?.totalCompletions || 0}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Recent Campaign Performance</CardTitle>
                <CardDescription>Your latest campaign metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {campaigns.slice(0, 3).map((campaign: Campaign) => (
                    <div key={campaign.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h3 className="font-medium text-black">{campaign.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          Status: <Badge variant={campaign.status === 'active' ? 'default' : 'secondary'}>
                            {campaign.status}
                          </Badge>
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-semibold text-black">
                          {campaign.totalCompletions} completions
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-300">
                          ₹{((campaign.spentAmount || 0) / 100).toLocaleString()} spent
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Campaigns List */}
          <TabsContent value="campaigns" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-black">Your Campaigns</h2>
              <Button onClick={() => setActiveTab('create')} data-testid="button-create-campaign">
                <Plus className="w-4 h-4 mr-2" />
                New Campaign
              </Button>
            </div>

            <div className="grid gap-4">
              {campaigns.map((campaign: Campaign) => (
                <Card key={campaign.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-black">{campaign.name}</CardTitle>
                        <CardDescription>{campaign.description}</CardDescription>
                      </div>
                      <Badge variant={
                        campaign.status === 'active' ? 'default' :
                        campaign.status === 'draft' ? 'secondary' :
                        campaign.status === 'completed' ? 'outline' : 'destructive'
                      }>
                        {campaign.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Budget</p>
                        <p className="text-lg font-semibold text-black">
                          ₹{((campaign.budget || 0) / 100).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Spent</p>
                        <p className="text-lg font-semibold text-black">
                          ₹{((campaign.spentAmount || 0) / 100).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Completions</p>
                        <p className="text-lg font-semibold text-black">{campaign.totalCompletions}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Conversion Rate</p>
                        <p className="text-lg font-semibold text-black">{campaign.conversionRate}%</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Create Campaign */}
          <TabsContent value="create" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Create New Campaign</CardTitle>
                <CardDescription>Set up a sponsored task campaign to reach our engaged user base</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateCampaign} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="campaign-name" className="text-black">Campaign Name</Label>
                      <Input
                        id="campaign-name"
                        placeholder="Enter campaign name"
                        value={campaignForm.name}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, name: e.target.value }))}
                        data-testid="input-campaign-name"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="budget" className="text-black">Total Budget (₹)</Label>
                      <Input
                        id="budget"
                        type="number"
                        placeholder="10000"
                        value={campaignForm.budget || ''}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, budget: parseInt(e.target.value) * 100 }))}
                        data-testid="input-budget"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description" className="text-black">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Describe your campaign objectives and target audience"
                      value={campaignForm.description}
                      onChange={(e) => setCampaignForm(prev => ({ ...prev, description: e.target.value }))}
                      data-testid="textarea-description"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="cost-per-completion" className="text-black">Cost per Completion (₹)</Label>
                      <Input
                        id="cost-per-completion"
                        type="number"
                        placeholder="50"
                        value={campaignForm.costPerCompletion || ''}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, costPerCompletion: parseInt(e.target.value) * 100 }))}
                        data-testid="input-cost-per-completion"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="max-completions" className="text-black">Max Total Completions</Label>
                      <Input
                        id="max-completions"
                        type="number"
                        placeholder="1000"
                        value={campaignForm.maxCompletions || ''}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, maxCompletions: parseInt(e.target.value) }))}
                        data-testid="input-max-completions"
                      />
                    </div>
                    <div>
                      <Label htmlFor="max-per-user" className="text-black">Max per User</Label>
                      <Select 
                        value={campaignForm.maxCompletionsPerUser.toString()} 
                        onValueChange={(value) => setCampaignForm(prev => ({ ...prev, maxCompletionsPerUser: parseInt(value) }))}
                      >
                        <SelectTrigger data-testid="select-max-per-user">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 time</SelectItem>
                          <SelectItem value="3">3 times</SelectItem>
                          <SelectItem value="5">5 times</SelectItem>
                          <SelectItem value="10">10 times</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="start-date" className="text-black">Start Date</Label>
                      <Input
                        id="start-date"
                        type="datetime-local"
                        value={campaignForm.startDate}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, startDate: e.target.value }))}
                        data-testid="input-start-date"
                      />
                    </div>
                    <div>
                      <Label htmlFor="end-date" className="text-black">End Date</Label>
                      <Input
                        id="end-date"
                        type="datetime-local"
                        value={campaignForm.endDate}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, endDate: e.target.value }))}
                        data-testid="input-end-date"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setActiveTab('campaigns')}
                      data-testid="button-cancel"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createCampaignMutation.isPending}
                      data-testid="button-submit-campaign"
                    >
                      {createCampaignMutation.isPending ? 'Creating...' : 'Create Campaign'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Billing */}
          <TabsContent value="billing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Billing Overview</CardTitle>
                <CardDescription>Manage your account balance and payment methods</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-6 border rounded-lg">
                    <h3 className="text-lg font-semibold text-black">Account Balance</h3>
                    <p className="text-3xl font-bold text-green-600">
                      ₹{((brand?.accountBalance || 0) / 100).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <h3 className="text-lg font-semibold text-black">Total Spent</h3>
                    <p className="text-3xl font-bold text-black">
                      ₹{((brand?.totalSpent || 0) / 100).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <h3 className="text-lg font-semibold text-black">Credit Limit</h3>
                    <p className="text-3xl font-bold text-blue-600">
                      ₹{((brand?.creditLimit || 0) / 100).toLocaleString()}
                    </p>
                  </div>
                </div>
                
                <div className="mt-6 flex gap-4">
                  <Button data-testid="button-add-funds">Add Funds</Button>
                  <Button variant="outline" data-testid="button-payment-methods">Payment Methods</Button>
                  <Button variant="outline" data-testid="button-billing-history">Billing History</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Audience */}
          <TabsContent value="audience" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Audience Insights</CardTitle>
                <CardDescription>Understand our user base to optimize your targeting</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-black mb-4">Demographics</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-black">Age 18-25</span>
                        <span className="text-black">35%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-black">Age 26-35</span>
                        <span className="text-black">45%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-black">Age 36-50</span>
                        <span className="text-black">20%</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold text-black mb-4">Interests</h3>
                    <div className="flex flex-wrap gap-2">
                      {['Technology', 'Gaming', 'Finance', 'Shopping', 'Entertainment', 'Education'].map(interest => (
                        <Badge key={interest} variant="outline">{interest}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}