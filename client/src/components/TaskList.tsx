import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { RCAnimation } from "@/components/ui/rc-animation";
import { ExternalLink, Users, Calendar } from "lucide-react";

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
  const [activeTab, setActiveTab] = useState<'internal' | 'external'>('internal');

  // Fetch tasks
  const { data: tasksData } = useQuery({
    queryKey: ['/api/tasks'],
  });

  // Fetch user completed tasks
  const { data: userTasksData, refetch: refetchUserTasks } = useQuery({
    queryKey: ['/api/user', userId, 'tasks'],
    enabled: !!userId,
  });

  // Fetch daily check-in status
  const { data: checkinStatusData, refetch: refetchCheckinStatus } = useQuery({
    queryKey: ['/api/user', userId, 'checkin-status'],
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
        // IMMEDIATE BALANCE UPDATE - Force complete refresh
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
        queryClient.invalidateQueries({ queryKey: ['/api/user', userId] });
        queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/balance`] });
        queryClient.resetQueries({ queryKey: ['/api/user'] });
        onCoinsUpdate?.();
        refetchUserTasks();
        refetchCheckinStatus(); // Also refresh check-in status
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
          // IMMEDIATE BALANCE UPDATE - Force refresh
          queryClient.invalidateQueries({ queryKey: ['/api/user'] });
          queryClient.invalidateQueries({ queryKey: ['/api/user', userId] });
          queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/balance`] });
          queryClient.resetQueries({ queryKey: ['/api/user'] });
          onCoinsUpdate?.();
        } else {
          toast({
            title: "Task Submitted",
            description: "Your task submission is being verified",
          });
        }
        refetchUserTasks();
        setVerifyingTask(null);
      });
    },
    onError: (error: any) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Failed to verify task",
        variant: "destructive",
      });
      setVerifyingTask(null);
    }
  });

  const tasks = (tasksData as any)?.tasks || [];
  const userTasks = (userTasksData as any)?.userTasks || [];

  const isTaskCompleted = (taskId: string) => {
    return userTasks.some((ut: UserTask) => ut.taskId === taskId);
  };

  const getTaskStatus = (taskId: string, taskType: string) => {
    // Handle daily check-in differently - check separate API
    if (taskType === 'daily_checkin') {
      const hasCheckedIn = (checkinStatusData as any)?.hasCheckedInToday;
      return hasCheckedIn ? 'completed' : 'not_started';
    }
    
    // Handle regular tasks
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

  // Filter tasks by category
  const internalTasks = tasks.filter((task: Task) => task.category === 'internal');
  const externalTasks = tasks.filter((task: Task) => task.category === 'external');

  const TaskCard = ({ task }: { task: Task }) => {
    const status = getTaskStatus(task.id, task.taskType);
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
                <p className="text-sm">Check back later for new tasks!</p>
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
                <p className="text-sm">Check back later for new offers!</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}