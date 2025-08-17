import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { 
  CheckCircle, 
  XCircle,
  Clock,
  Eye,
  Settings,
  Plus,
  Minus,
  Users,
  Target,
  Brain,
  Share2,
  FileText
} from 'lucide-react';
import { queryClient } from '@/lib/queryClient';

interface TaskSubmission {
  submission: {
    id: string;
    userId: string;
    taskId: string;
    submissionType: string;
    submissionData: any;
    verificationStatus: string;
    verificationNotes: string | null;
    verifiedBy: string | null;
    submittedAt: string;
    verifiedAt: string | null;
  };
  task: {
    id: string;
    title: string;
    description: string;
    rewardCoins: number;
  };
  user: {
    id: string;
    username: string | null;
    firstName: string | null;
    telegramId: string;
  };
}

interface VerificationRule {
  id: string;
  taskId: string;
  verificationType: string;
  verificationConfig: any;
  isRequired: boolean;
  weight: number;
}

interface QuizQuestion {
  id: string;
  taskId: string;
  question: string;
  questionType: string;
  options: any;
  correctAnswer: string;
  points: number;
  orderIndex: number;
  isActive: boolean;
}

export default function TaskVerificationAdminPage() {
  const [selectedSubmission, setSelectedSubmission] = useState<TaskSubmission | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [reviewData, setReviewData] = useState({
    status: '',
    notes: ''
  });

  // New verification rule state
  const [newRule, setNewRule] = useState({
    verificationType: '',
    verificationConfig: {},
    isRequired: true,
    weight: 100
  });

  // New quiz question state
  const [newQuestion, setNewQuestion] = useState({
    question: '',
    questionType: 'multiple_choice',
    options: ['', '', '', ''],
    correctAnswer: '',
    points: 10,
    orderIndex: 0
  });

  // Fetch pending submissions
  const { data: submissionsData, isLoading: submissionsLoading } = useQuery({
    queryKey: ['/api/admin/tasks/pending-submissions'],
    queryFn: async () => {
      const response = await fetch('/api/admin/tasks/pending-submissions');
      return response.json() as Promise<{ submissions: TaskSubmission[] }>;
    }
  });

  // Fetch all tasks for rule management
  const { data: tasksData } = useQuery({
    queryKey: ['/api/admin/tasks'],
    queryFn: async () => {
      const response = await fetch('/api/admin/tasks');
      return response.json() as Promise<{ tasks: any[] }>;
    }
  });

  // Fetch verification rules for selected task
  const { data: rulesData } = useQuery({
    queryKey: ['/api/admin/tasks', selectedTaskId, 'verification-rules'],
    queryFn: async () => {
      const response = await fetch(`/api/admin/tasks/${selectedTaskId}/verification-rules`);
      return response.json() as Promise<{ rules: VerificationRule[] }>;
    },
    enabled: !!selectedTaskId
  });

  // Fetch quiz questions for selected task
  const { data: questionsData } = useQuery({
    queryKey: ['/api/admin/tasks', selectedTaskId, 'quiz-questions'],
    queryFn: async () => {
      const response = await fetch(`/api/admin/tasks/${selectedTaskId}/quiz-questions`);
      return response.json() as Promise<{ questions: QuizQuestion[] }>;
    },
    enabled: !!selectedTaskId
  });

  // Review submission mutation
  const reviewMutation = useMutation({
    mutationFn: async (data: { submissionId: string; status: string; notes: string; reviewedBy: string }) => {
      const response = await fetch('/api/admin/tasks/review-submission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tasks/pending-submissions'] });
      setSelectedSubmission(null);
      setReviewData({ status: '', notes: '' });
    }
  });

  // Update verification rules mutation
  const updateRulesMutation = useMutation({
    mutationFn: async (data: { taskId: string; rules: any[] }) => {
      const response = await fetch(`/api/admin/tasks/${data.taskId}/verification-rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rules: data.rules })
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tasks', selectedTaskId, 'verification-rules'] });
    }
  });

  // Update quiz questions mutation
  const updateQuestionsMutation = useMutation({
    mutationFn: async (data: { taskId: string; questions: any[] }) => {
      const response = await fetch(`/api/admin/tasks/${data.taskId}/quiz-questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: data.questions })
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tasks', selectedTaskId, 'quiz-questions'] });
    }
  });

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'verified': return 'bg-green-500 text-white';
      case 'rejected': return 'bg-red-500 text-white';
      case 'requires_review': return 'bg-yellow-500 text-black';
      case 'pending': return 'bg-blue-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      case 'requires_review': return <Eye className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const handleReviewSubmission = () => {
    if (!selectedSubmission || !reviewData.status) return;
    
    reviewMutation.mutate({
      submissionId: selectedSubmission.submission.id,
      status: reviewData.status as 'verified' | 'rejected',
      notes: reviewData.notes,
      reviewedBy: 'admin'
    });
  };

  const addVerificationRule = () => {
    if (!selectedTaskId || !newRule.verificationType) return;
    
    const currentRules = rulesData?.rules || [];
    const updatedRules = [...currentRules, newRule];
    
    updateRulesMutation.mutate({
      taskId: selectedTaskId,
      rules: updatedRules
    });
    
    setNewRule({
      verificationType: '',
      verificationConfig: {},
      isRequired: true,
      weight: 100
    });
  };

  const removeVerificationRule = (ruleIndex: number) => {
    if (!selectedTaskId) return;
    
    const currentRules = rulesData?.rules || [];
    const updatedRules = currentRules.filter((_, index) => index !== ruleIndex);
    
    updateRulesMutation.mutate({
      taskId: selectedTaskId,
      rules: updatedRules
    });
  };

  const addQuizQuestion = () => {
    if (!selectedTaskId || !newQuestion.question) return;
    
    const currentQuestions = questionsData?.questions || [];
    const updatedQuestions = [...currentQuestions, {
      ...newQuestion,
      orderIndex: currentQuestions.length
    }];
    
    updateQuestionsMutation.mutate({
      taskId: selectedTaskId,
      questions: updatedQuestions
    });
    
    setNewQuestion({
      question: '',
      questionType: 'multiple_choice',
      options: ['', '', '', ''],
      correctAnswer: '',
      points: 10,
      orderIndex: 0
    });
  };

  const removeQuizQuestion = (questionIndex: number) => {
    if (!selectedTaskId) return;
    
    const currentQuestions = questionsData?.questions || [];
    const updatedQuestions = currentQuestions.filter((_, index) => index !== questionIndex);
    
    updateQuestionsMutation.mutate({
      taskId: selectedTaskId,
      questions: updatedQuestions
    });
  };

  return (
    <div className="container mx-auto py-6 space-y-6" data-testid="task-verification-admin-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Advanced Task Verification</h1>
          <p className="text-muted-foreground">Manage task verification rules and review submissions</p>
        </div>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">Pending Reviews</TabsTrigger>
          <TabsTrigger value="rules">Verification Rules</TabsTrigger>
          <TabsTrigger value="quiz">Quiz Management</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Pending Submissions
              </CardTitle>
              <CardDescription>Review task submissions that require manual verification</CardDescription>
            </CardHeader>
            <CardContent>
              {submissionsLoading ? (
                <div className="text-center py-4">Loading submissions...</div>
              ) : (
                <div className="space-y-3">
                  {submissionsData?.submissions?.map((item) => (
                    <div key={item.submission.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className={getStatusBadgeColor(item.submission.verificationStatus)}>
                            {getStatusIcon(item.submission.verificationStatus)}
                            <span className="ml-1">{item.submission.verificationStatus.toUpperCase()}</span>
                          </Badge>
                          <div className="font-medium">{item.task.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {item.task.rewardCoins} RC
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                          <div>
                            <span className="font-medium">User:</span> {item.user.firstName || item.user.username}
                          </div>
                          <div>
                            <span className="font-medium">Type:</span> {item.submission.submissionType}
                          </div>
                          <div>
                            <span className="font-medium">Submitted:</span> {new Date(item.submission.submittedAt).toLocaleDateString()}
                          </div>
                          <div>
                            <span className="font-medium">ID:</span> {item.submission.id.slice(0, 8)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedSubmission(item)}
                              data-testid={`button-review-${item.submission.id}`}
                            >
                              Review
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-3xl">
                            <DialogHeader>
                              <DialogTitle>Review Task Submission</DialogTitle>
                              <DialogDescription>
                                Review and approve/reject submission for {item.task.title}
                              </DialogDescription>
                            </DialogHeader>
                            
                            <div className="space-y-4">
                              {/* Submission Details */}
                              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                                <div>
                                  <Label className="text-sm font-medium">Task</Label>
                                  <p>{item.task.title}</p>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Reward</Label>
                                  <p>{item.task.rewardCoins} RC</p>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">User</Label>
                                  <p>{item.user.firstName || item.user.username} ({item.user.telegramId})</p>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Submission Type</Label>
                                  <p className="capitalize">{item.submission.submissionType}</p>
                                </div>
                              </div>

                              {/* Submission Data */}
                              <div className="space-y-3">
                                <Label>Submission Data</Label>
                                <div className="p-3 bg-muted rounded text-sm">
                                  <pre>{JSON.stringify(item.submission.submissionData, null, 2)}</pre>
                                </div>
                              </div>

                              {/* Review Form */}
                              <div className="space-y-3">
                                <div>
                                  <Label>Decision</Label>
                                  <Select value={reviewData.status} onValueChange={(value) => setReviewData(prev => ({ ...prev, status: value }))}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select decision" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="verified">Approve & Award Coins</SelectItem>
                                      <SelectItem value="rejected">Reject</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div>
                                  <Label>Review Notes</Label>
                                  <Textarea
                                    placeholder="Add notes about your decision..."
                                    value={reviewData.notes}
                                    onChange={(e) => setReviewData(prev => ({ ...prev, notes: e.target.value }))}
                                  />
                                </div>
                              </div>

                              <div className="flex justify-end gap-2">
                                <Button 
                                  onClick={handleReviewSubmission}
                                  disabled={!reviewData.status || reviewMutation.isPending}
                                >
                                  {reviewMutation.isPending ? 'Processing...' : 'Submit Review'}
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-8 text-muted-foreground">
                      No pending submissions found
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Task Verification Rules
              </CardTitle>
              <CardDescription>Configure advanced verification requirements for tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Select Task</Label>
                <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a task to configure" />
                  </SelectTrigger>
                  <SelectContent>
                    {tasksData?.tasks?.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTaskId && (
                <div className="space-y-4">
                  <div className="border rounded-lg p-4">
                    <h3 className="font-medium mb-3">Current Verification Rules</h3>
                    {rulesData?.rules?.length ? (
                      <div className="space-y-2">
                        {rulesData.rules.map((rule, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                            <div>
                              <span className="font-medium capitalize">{rule.verificationType.replace('_', ' ')}</span>
                              <span className="ml-2 text-sm text-muted-foreground">
                                Weight: {rule.weight}% {rule.isRequired && '(Required)'}
                              </span>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => removeVerificationRule(index)}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No verification rules configured</p>
                    )}
                  </div>

                  <div className="border rounded-lg p-4">
                    <h3 className="font-medium mb-3">Add New Rule</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Verification Type</Label>
                        <Select value={newRule.verificationType} onValueChange={(value) => setNewRule(prev => ({ ...prev, verificationType: value }))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="telegram_join">Telegram Join</SelectItem>
                            <SelectItem value="social_follow">Social Follow</SelectItem>
                            <SelectItem value="website_visit">Website Visit</SelectItem>
                            <SelectItem value="proof_upload">Proof Upload</SelectItem>
                            <SelectItem value="quiz">Quiz</SelectItem>
                            <SelectItem value="time_based">Time Based</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Weight (%)</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={newRule.weight}
                          onChange={(e) => setNewRule(prev => ({ ...prev, weight: parseInt(e.target.value) }))}
                        />
                      </div>
                    </div>
                    <div className="mt-3">
                      <Button onClick={addVerificationRule} disabled={!newRule.verificationType}>
                        <Plus className="w-4 h-4 mr-1" />
                        Add Rule
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quiz" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5" />
                Quiz Management
              </CardTitle>
              <CardDescription>Create and manage quiz questions for task verification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Select Task</Label>
                <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a task to configure" />
                  </SelectTrigger>
                  <SelectContent>
                    {tasksData?.tasks?.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTaskId && (
                <div className="space-y-4">
                  <div className="border rounded-lg p-4">
                    <h3 className="font-medium mb-3">Current Questions</h3>
                    {questionsData?.questions?.length ? (
                      <div className="space-y-2">
                        {questionsData.questions.map((question, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-muted rounded">
                            <div className="flex-1">
                              <div className="font-medium">{question.question}</div>
                              <div className="text-sm text-muted-foreground">
                                Type: {question.questionType} | Points: {question.points}
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => removeQuizQuestion(index)}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No quiz questions configured</p>
                    )}
                  </div>

                  <div className="border rounded-lg p-4">
                    <h3 className="font-medium mb-3">Add New Question</h3>
                    <div className="space-y-3">
                      <div>
                        <Label>Question</Label>
                        <Textarea
                          placeholder="Enter your question..."
                          value={newQuestion.question}
                          onChange={(e) => setNewQuestion(prev => ({ ...prev, question: e.target.value }))}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Question Type</Label>
                          <Select value={newQuestion.questionType} onValueChange={(value) => setNewQuestion(prev => ({ ...prev, questionType: value }))}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                              <SelectItem value="true_false">True/False</SelectItem>
                              <SelectItem value="text">Text Answer</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Points</Label>
                          <Input
                            type="number"
                            min="1"
                            value={newQuestion.points}
                            onChange={(e) => setNewQuestion(prev => ({ ...prev, points: parseInt(e.target.value) }))}
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Correct Answer</Label>
                        <Input
                          placeholder="Enter the correct answer..."
                          value={newQuestion.correctAnswer}
                          onChange={(e) => setNewQuestion(prev => ({ ...prev, correctAnswer: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="mt-3">
                      <Button onClick={addQuizQuestion} disabled={!newQuestion.question || !newQuestion.correctAnswer}>
                        <Plus className="w-4 h-4 mr-1" />
                        Add Question
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}