import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { 
  MessageSquare, 
  Heart, 
  Share2, 
  TrendingUp, 
  Plus, 
  Users, 
  Trophy,
  Lightbulb,
  HelpCircle,
  Sparkles
} from 'lucide-react';

interface CommunityPost {
  id: string;
  userId: string;
  username: string;
  title: string;
  content: string;
  postType: 'tip' | 'achievement' | 'question' | 'celebration';
  likes: number;
  replies: number;
  createdAt: string;
  isLiked?: boolean;
}

interface PostReply {
  id: string;
  postId: string;
  userId: string;
  username: string;
  content: string;
  createdAt: string;
}

export default function Community() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('feed');
  const [showNewPostForm, setShowNewPostForm] = useState(false);
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const [newPost, setNewPost] = useState({
    title: '',
    content: '',
    postType: 'tip' as const
  });
  const [newReply, setNewReply] = useState('');

  // Fetch community posts
  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ['/api/community/posts'],
    retry: false,
  });

  // Fetch post replies when a post is selected
  const { data: replies = [] } = useQuery({
    queryKey: ['/api/community/posts', selectedPost, 'replies'],
    enabled: !!selectedPost,
    retry: false,
  });

  // Create new post mutation
  const createPostMutation = useMutation({
    mutationFn: async (postData: typeof newPost) => {
      const response = await apiRequest('POST', '/api/community/posts', {
        ...postData,
        userId: 'demo-user',
        username: 'DemoUser'
      });
      if (!response.ok) throw new Error('Failed to create post');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Post Created",
        description: "Your post has been shared with the community!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      setNewPost({ title: '', content: '', postType: 'tip' });
      setShowNewPostForm(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create post. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Like post mutation
  const likePostMutation = useMutation({
    mutationFn: async (postId: string) => {
      const response = await apiRequest('POST', `/api/community/posts/${postId}/like`, {
        userId: 'demo-user'
      });
      if (!response.ok) throw new Error('Failed to like post');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
    },
  });

  // Reply to post mutation
  const replyMutation = useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) => {
      const response = await apiRequest('POST', `/api/community/posts/${postId}/replies`, {
        content,
        userId: 'demo-user',
        username: 'DemoUser'
      });
      if (!response.ok) throw new Error('Failed to reply');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Reply Posted",
        description: "Your reply has been added!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts', selectedPost, 'replies'] });
      setNewReply('');
    },
  });

  const getPostTypeIcon = (type: string) => {
    switch (type) {
      case 'tip': return <Lightbulb className="w-5 h-5 text-yellow-500" />;
      case 'achievement': return <Trophy className="w-5 h-5 text-green-500" />;
      case 'question': return <HelpCircle className="w-5 h-5 text-blue-500" />;
      case 'celebration': return <Sparkles className="w-5 h-5 text-purple-500" />;
      default: return <MessageSquare className="w-5 h-5 text-gray-500" />;
    }
  };

  const getPostTypeBadge = (type: string) => {
    const colors = {
      tip: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      achievement: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      question: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      celebration: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.title.trim() || !newPost.content.trim()) return;
    createPostMutation.mutate(newPost);
  };

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReply.trim() || !selectedPost) return;
    replyMutation.mutate({ postId: selectedPost, content: newReply });
  };

  if (postsLoading) {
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
              <h1 className="text-3xl font-bold text-black dark:text-white">Community</h1>
              <p className="text-gray-600 dark:text-gray-300 mt-2">
                Share tips, celebrate achievements, and connect with other users
              </p>
            </div>
            <Button 
              onClick={() => setShowNewPostForm(!showNewPostForm)}
              data-testid="button-new-post"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Post
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="feed" data-testid="tab-feed">
              <MessageSquare className="w-4 h-4 mr-2" />
              Feed
            </TabsTrigger>
            <TabsTrigger value="trending" data-testid="tab-trending">
              <TrendingUp className="w-4 h-4 mr-2" />
              Trending
            </TabsTrigger>
            <TabsTrigger value="tips" data-testid="tab-tips">
              <Lightbulb className="w-4 h-4 mr-2" />
              Tips
            </TabsTrigger>
            <TabsTrigger value="achievements" data-testid="tab-achievements">
              <Trophy className="w-4 h-4 mr-2" />
              Achievements
            </TabsTrigger>
          </TabsList>

          {/* New Post Form */}
          {showNewPostForm && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-black">Create New Post</CardTitle>
                <CardDescription>Share something with the community</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreatePost} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-black">Post Type</label>
                      <select 
                        value={newPost.postType}
                        onChange={(e) => setNewPost(prev => ({ ...prev, postType: e.target.value as any }))}
                        className="w-full mt-1 p-2 border rounded-md"
                        data-testid="select-post-type"
                      >
                        <option value="tip">💡 Tip</option>
                        <option value="achievement">🏆 Achievement</option>
                        <option value="question">❓ Question</option>
                        <option value="celebration">🎉 Celebration</option>
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-black">Title</label>
                    <Input
                      value={newPost.title}
                      onChange={(e) => setNewPost(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="What's your post about?"
                      data-testid="input-post-title"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-black">Content</label>
                    <Textarea
                      value={newPost.content}
                      onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
                      placeholder="Share your thoughts..."
                      rows={4}
                      data-testid="textarea-post-content"
                      required
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      type="submit" 
                      disabled={createPostMutation.isPending}
                      data-testid="button-submit-post"
                    >
                      {createPostMutation.isPending ? 'Posting...' : 'Post'}
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowNewPostForm(false)}
                      data-testid="button-cancel-post"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Community Feed */}
          <TabsContent value="feed" className="space-y-4">
            {[
              {
                id: '1',
                username: 'TaskMaster',
                title: 'Best strategies for maximizing daily earnings',
                content: 'I\'ve found that completing tasks early in the morning gives better rewards. Also, make sure to check for new sponsored tasks throughout the day!',
                postType: 'tip',
                likes: 24,
                replies: 8,
                createdAt: '2025-08-17T10:30:00Z'
              },
              {
                id: '2',
                username: 'SpinWinner',
                title: 'Just hit 50,000 RC milestone! 🎉',
                content: 'Finally reached 50k RC after 3 months! Special thanks to everyone who used my referral code. The key is consistency and never missing daily check-ins.',
                postType: 'achievement',
                likes: 42,
                replies: 15,
                createdAt: '2025-08-17T08:15:00Z'
              },
              {
                id: '3',
                username: 'NewUser123',
                title: 'How does the referral system work?',
                content: 'I\'m new to SpinNRewards and want to understand how I can earn through referrals. Can someone explain the process?',
                postType: 'question',
                likes: 12,
                replies: 6,
                createdAt: '2025-08-17T07:45:00Z'
              }
            ].map((post) => (
              <Card key={post.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-sm">
                          {post.username.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-black">{post.username}</span>
                          <Badge className={getPostTypeBadge(post.postType)}>
                            {post.postType}
                          </Badge>
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    {getPostTypeIcon(post.postType)}
                  </div>
                  <CardTitle className="text-black">{post.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 dark:text-gray-300 mb-4">{post.content}</p>
                  
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex items-center gap-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => likePostMutation.mutate(post.id)}
                        data-testid={`button-like-${post.id}`}
                      >
                        <Heart className="w-4 h-4 mr-1" />
                        {post.likes}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedPost(selectedPost === post.id ? null : post.id)}
                        data-testid={`button-replies-${post.id}`}
                      >
                        <MessageSquare className="w-4 h-4 mr-1" />
                        {post.replies}
                      </Button>
                      <Button variant="ghost" size="sm" data-testid={`button-share-${post.id}`}>
                        <Share2 className="w-4 h-4 mr-1" />
                        Share
                      </Button>
                    </div>
                  </div>
                  
                  {/* Replies Section */}
                  {selectedPost === post.id && (
                    <div className="mt-4 pt-4 border-t">
                      <div className="space-y-3 mb-4">
                        {[
                          { id: '1', username: 'Helper1', content: 'Great tip! This really works.', createdAt: '2025-08-17T11:00:00Z' },
                          { id: '2', username: 'User456', content: 'Thanks for sharing this strategy!', createdAt: '2025-08-17T11:15:00Z' }
                        ].map((reply) => (
                          <div key={reply.id} className="flex gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-teal-600 rounded-full flex items-center justify-center">
                              <span className="text-white font-bold text-xs">
                                {reply.username.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-sm text-black">{reply.username}</span>
                                <span className="text-xs text-gray-500">
                                  {new Date(reply.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 dark:text-gray-300">{reply.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <form onSubmit={handleReply} className="flex gap-2">
                        <Input
                          value={newReply}
                          onChange={(e) => setNewReply(e.target.value)}
                          placeholder="Write a reply..."
                          data-testid="input-reply"
                        />
                        <Button 
                          type="submit" 
                          size="sm" 
                          disabled={replyMutation.isPending}
                          data-testid="button-submit-reply"
                        >
                          Reply
                        </Button>
                      </form>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Other tabs would show filtered content */}
          <TabsContent value="trending">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Trending Posts</CardTitle>
                <CardDescription>Most popular posts this week</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-gray-500 py-8">Trending posts will appear here</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tips">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">Community Tips</CardTitle>
                <CardDescription>Helpful advice from experienced users</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-gray-500 py-8">Tips and strategies will appear here</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="achievements">
            <Card>
              <CardHeader>
                <CardTitle className="text-black">User Achievements</CardTitle>
                <CardDescription>Celebrate community milestones</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-gray-500 py-8">Achievement posts will appear here</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}