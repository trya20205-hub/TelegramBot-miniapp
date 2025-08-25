import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { RCAnimation } from "@/components/ui/rc-animation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Edit, Trash2, ExternalLink, Users, Calendar } from "lucide-react";

interface Task {
  id: string;
  title: string;
  description?: string;
  taskType: string;
  category: 'internal' | 'external';
  reward: number;
  bonusSpins: number;
  channelUsername?: string;
  externalUrl?: string;
  provider?: string;
  isActive: boolean;
}

const taskFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  taskType: z.string().min(1, "Task type is required"),
  category: z.enum(['internal', 'external']),
  reward: z.number().min(0, "Reward must be positive"),
  bonusSpins: z.number().min(0, "Bonus spins must be positive"),
  channelUsername: z.string().optional(),
  externalUrl: z.string().url().optional().or(z.literal("")),
  provider: z.string().optional(),
  isActive: z.boolean().default(true)
});

interface UserTask {
  id: string;
  userId: string;
  taskId: string;
  completedAt: string;
  verified: boolean;
  verifiedAt?: string;
}

interface TaskListProps {
  userId?: string;
  onCoinsUpdate?: () => void;
}

export default function TaskList({ userId, onCoinsUpdate }: TaskListProps) {
  const { toast } = useToast();
  const [verifyingTask, setVerifyingTask] = useState<string | null>(null);
  const [showAnimation, setShowAnimation] = useState(false);
  const [animationAmount, setAnimationAmount] = useState(0);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [activeTab, setActiveTab] = useState<'internal' | 'external'>('internal');

  // Form setup
  const form = useForm<z.infer<typeof taskFormSchema>>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      taskType: "",
      category: "internal",
      reward: 0,
      bonusSpins: 0,
      channelUsername: "",
      externalUrl: "",
      provider: "",
      isActive: true
    }
  });

  // Fetch tasks
  const { data: tasksData, refetch: refetchTasks } = useQuery({
    queryKey: ['/api/tasks'],
  });

  // Fetch user completed tasks
  const { data: userTasksData, refetch: refetchUserTasks } = useQuery({
    queryKey: ['/api/user', userId, 'tasks'],
    enabled: !!userId,
  });

  // Daily checkin mutation
  const checkinMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/checkin', { userId }),
    onSuccess: (response) => {
      response.json().then((data) => {
        setAnimationAmount(data.reward);
        setShowAnimation(true);
        toast({
          title: "Daily Check-in Complete! ✅",
          description: `+${data.reward} RC earned. Streak: ${data.streak} days`,
        });
        onCoinsUpdate?.();
        refetchUserTasks();
      });
    },
    onError: (error: any) => {
      toast({
        title: "Check-in Failed",
        description: error.message || "Already checked in today",
        variant: "destructive",
      });
    }
  });

  // Task verification mutation
  const verifyMutation = useMutation({
    mutationFn: ({ taskId, channelUsername }: { taskId: string; channelUsername?: string }) =>
      apiRequest('POST', '/api/tasks/verify', { userId, taskId, channelUsername }),
    onSuccess: (response) => {
      response.json().then((data) => {
        if (data.verified) {
          setAnimationAmount(data.reward);
          setShowAnimation(true);
          toast({
            title: "Task Completed! ✅",
            description: `+${data.reward} RC earned`,
          });
          onCoinsUpdate?.();
        } else {
          toast({
            title: "Verification Pending",
            description: "Please make sure you've completed the task requirements",
            variant: "destructive",
          });
        }
        refetchUserTasks();
      });
    },
    onError: (error: any) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setVerifyingTask(null);
    }
  });

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: (data: z.infer<typeof taskFormSchema>) =>
      apiRequest('POST', '/api/admin/tasks', data),
    onSuccess: () => {
      toast({
        title: "Task Created! ✅",
        description: "New task has been added successfully",
      });
      setIsCreateDialogOpen(false);
      form.reset();
      refetchTasks();
    },
    onError: (error: any) => {
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create task",
        variant: "destructive",
      });
    }
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string } & z.infer<typeof taskFormSchema>) =>
      apiRequest('PUT', `/api/admin/tasks/${id}`, data),
    onSuccess: () => {
      toast({
        title: "Task Updated! ✅",
        description: "Task has been updated successfully",
      });
      setIsEditDialogOpen(false);
      setEditingTask(null);
      form.reset();
      refetchTasks();
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update task",
        variant: "destructive",
      });
    }
  });

  // Delete task mutation
  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) =>
      apiRequest('DELETE', `/api/admin/tasks/${taskId}`),
    onSuccess: () => {
      toast({
        title: "Task Deleted! 🗑️",
        description: "Task has been removed successfully",
      });
      refetchTasks();
    },
    onError: (error: any) => {
      toast({
        title: "Deletion Failed",
        description: error.message || "Failed to delete task",
        variant: "destructive",
      });
    }
  });

  const tasks = (tasksData as any)?.tasks || [];
  const userTasks = (userTasksData as any)?.userTasks || [];

  const isTaskCompleted = (taskId: string) => {
    return userTasks.some((ut: UserTask) => ut.taskId === taskId);
  };

  const getTaskStatus = (taskId: string) => {
    const userTask = userTasks.find((ut: UserTask) => ut.taskId === taskId);
    if (!userTask) return 'not_started';
    if (userTask.verified) return 'completed';
    return 'pending';
  };

  const handleVerifyTask = async (task: Task) => {
    if (!userId) return;
    setVerifyingTask(task.id);

    if (task.taskType === 'daily_checkin') {
      checkinMutation.mutate();
    } else {
      verifyMutation.mutate({ 
        taskId: task.id, 
        channelUsername: task.channelUsername 
      });
    }
  };

  const handleExternalTaskAction = (task: Task) => {
    if (task.externalUrl) {
      window.open(task.externalUrl, '_blank');
    } else if (task.channelUsername) {
      window.open(task.channelUsername, '_blank');
    }
  };

  const getTaskIcon = (taskType: string, category: string) => {
    if (category === 'external') {
      return <ExternalLink className="w-5 h-5 text-blue-500" />;
    }
    
    switch (taskType) {
      case 'telegram_join':
        return <Users className="w-5 h-5 text-blue-500" />;
      case 'daily_checkin':
        return <Calendar className="w-5 h-5 text-green-500" />;
      case 'referral':
        return <Users className="w-5 h-5 text-purple-500" />;
      default:
        return <Users className="w-5 h-5 text-gray-500" />;
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    form.reset({
      title: task.title,
      description: task.description || "",
      taskType: task.taskType,
      category: task.category,
      reward: task.reward,
      bonusSpins: task.bonusSpins,
      channelUsername: task.channelUsername || "",
      externalUrl: task.externalUrl || "",
      provider: task.provider || "",
      isActive: task.isActive
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteTask = (taskId: string) => {
    if (confirm("Are you sure you want to delete this task?")) {
      deleteTaskMutation.mutate(taskId);
    }
  };

  const onSubmit = (data: z.infer<typeof taskFormSchema>) => {
    if (editingTask) {
      updateTaskMutation.mutate({ id: editingTask.id, ...data });
    } else {
      createTaskMutation.mutate(data);
    }
  };

  // Filter tasks by category
  const internalTasks = tasks.filter((task: Task) => task.category === 'internal');
  const externalTasks = tasks.filter((task: Task) => task.category === 'external');

  const TaskCard = ({ task }: { task: Task }) => {
    const status = getTaskStatus(task.id);
    const isCompleted = status === 'completed';
    const isPending = status === 'pending';
    const isVerifying = verifyingTask === task.id;

    return (
      <Card key={task.id} className="relative overflow-hidden">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="mt-1">{getTaskIcon(task.taskType, task.category)}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{task.title}</h3>
                  {task.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
                  )}
                  {task.provider && (
                    <Badge variant="outline" className="text-xs mt-1">{task.provider}</Badge>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm" 
                    variant="ghost"
                    onClick={() => handleEditTask(task)}
                    data-testid={`button-edit-${task.id}`}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteTask(task.id)}
                    data-testid={`button-delete-${task.id}`}
                  >
                    <Trash2 className="w-3 h-3 text-red-500" />
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    +{task.reward} RC
                  </Badge>
                  {task.bonusSpins > 0 && (
                    <Badge variant="outline" className="text-xs">
                      +{task.bonusSpins} Spin{task.bonusSpins > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {((task.channelUsername && task.category === 'internal') || (task.externalUrl && task.category === 'external')) && !isCompleted && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleExternalTaskAction(task)}
                      data-testid={`button-open-${task.id}`}
                    >
                      Open
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={isCompleted || isVerifying}
                    onClick={() => handleVerifyTask(task)}
                    data-testid={`button-verify-${task.id}`}
                  >
                    {isVerifying ? 'Verifying...' : isCompleted ? 'Completed' : isPending ? 'Verify' : 'Complete'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  function TaskForm() {
    const watchCategory = form.watch("category");
    
    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="Task title" {...field} data-testid="input-task-title" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea placeholder="Task description" {...field} data-testid="input-task-description" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-task-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="internal">Internal</SelectItem>
                    <SelectItem value="external">External</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="taskType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Task Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-task-type">
                      <SelectValue placeholder="Select task type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {watchCategory === 'internal' ? (
                      <>
                        <SelectItem value="telegram_join">Telegram Join</SelectItem>
                        <SelectItem value="daily_checkin">Daily Check-in</SelectItem>
                        <SelectItem value="social_follow">Social Follow</SelectItem>
                        <SelectItem value="referral">Referral</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="survey">Survey</SelectItem>
                        <SelectItem value="app_install">App Install</SelectItem>
                        <SelectItem value="offerwall">Offerwall</SelectItem>
                        <SelectItem value="signup">Sign Up</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="reward"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reward (RC)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      {...field} 
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      data-testid="input-task-reward"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="bonusSpins"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bonus Spins</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      {...field} 
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      data-testid="input-task-bonus-spins"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {watchCategory === 'internal' && (
            <FormField
              control={form.control}
              name="channelUsername"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Channel/Social URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://t.me/channel or @username" {...field} data-testid="input-channel-username" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {watchCategory === 'external' && (
            <>
              <FormField
                control={form.control}
                name="externalUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>External URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://survey-link.com" {...field} data-testid="input-external-url" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="provider"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Provider</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-provider">
                          <SelectValue placeholder="Select provider" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="cpalead">CPALead</SelectItem>
                        <SelectItem value="lootably">Lootably</SelectItem>
                        <SelectItem value="adgem">AdGem</SelectItem>
                        <SelectItem value="offertoro">OfferToro</SelectItem>
                        <SelectItem value="adgate">AdGate</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                if (editingTask) {
                  setIsEditDialogOpen(false);
                  setEditingTask(null);
                } else {
                  setIsCreateDialogOpen(false);
                }
                form.reset();
              }}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createTaskMutation.isPending || updateTaskMutation.isPending}
              data-testid="button-save-task"
            >
              {createTaskMutation.isPending || updateTaskMutation.isPending 
                ? 'Saving...' 
                : editingTask ? 'Update' : 'Create'
              }
            </Button>
          </div>
        </form>
      </Form>
    );
  }

  return (
    <div className="space-y-6" data-testid="task-list">
      <RCAnimation 
        trigger={showAnimation} 
        amount={animationAmount} 
        onComplete={() => setShowAnimation(false)}
        source="Task Completion"
      />
      
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'internal' | 'external')}>
        <div className="flex items-center justify-between">
          <TabsList className="grid w-full max-w-[400px] grid-cols-2">
            <TabsTrigger value="internal" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Internal Tasks
            </TabsTrigger>
            <TabsTrigger value="external" className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4" />
              External Tasks
            </TabsTrigger>
          </TabsList>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-add-task">
                <Plus className="w-4 h-4 mr-2" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Task</DialogTitle>
              </DialogHeader>
              <TaskForm />
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="internal" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="w-5 h-5" />
                Internal Tasks
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Join Telegram groups, follow social media, daily check-ins, and referrals
              </p>
            </CardHeader>
          </Card>
          
          {internalTasks.map((task: Task) => (
            <TaskCard key={task.id} task={task} />
          ))}

          {internalTasks.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No internal tasks available</p>
                <p className="text-sm">Create new tasks to help users engage with your community!</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="external" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ExternalLink className="w-5 h-5" />
                External Tasks
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Surveys, app installs, and offers from CPALead, Lootably, AdGem, etc.
              </p>
            </CardHeader>
          </Card>

          {externalTasks.map((task: Task) => (
            <TaskCard key={task.id} task={task} />
          ))}

          {externalTasks.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                <ExternalLink className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No external tasks available</p>
                <p className="text-sm">Add external tasks from offer walls and survey providers!</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Edit Task Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <TaskForm />
        </DialogContent>
      </Dialog>
    </div>
  );
}