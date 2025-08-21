import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { RCAnimation } from "@/components/ui/rc-animation";

interface Task {
  id: string;
  title: string;
  description?: string;
  taskType: string;
  reward: number;
  bonusSpins: number;
  channelUsername?: string;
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

  // Fetch tasks
  const { data: tasksData } = useQuery({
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
        // Trigger animation for daily check-in reward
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
    onSuccess: (response, variables) => {
      response.json().then((data) => {
        if (data.verified) {
          // Trigger animation for task completion reward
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

  const handleTaskAction = (task: Task) => {
    if (task.taskType === 'daily_checkin') {
      checkinMutation.mutate();
    } else {
      setVerifyingTask(task.id);
      verifyMutation.mutate({
        taskId: task.id,
        channelUsername: task.channelUsername
      });
    }
  };

  const getTaskIcon = (taskType: string) => {
    switch (taskType) {
      case 'telegram_join': return '📢';
      case 'daily_checkin': return '📅';
      case 'referral': return '👥';
      default: return '📋';
    }
  };

  const getActionButton = (task: Task) => {
    const status = getTaskStatus(task.id);
    const isVerifying = verifyingTask === task.id;
    
    if (status === 'completed') {
      return (
        <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center" data-testid={`task-completed-${task.id}`}>
          <span className="text-white text-sm">✓</span>
        </div>
      );
    }

    if (task.taskType === 'telegram_join' && task.channelUsername) {
      return (
        <div className="flex space-x-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.open(`https://t.me/${task.channelUsername}`, '_blank')}
            data-testid={`button-join-${task.id}`}
          >
            Join
          </Button>
          <Button
            size="sm"
            onClick={() => handleTaskAction(task)}
            disabled={isVerifying}
            data-testid={`button-verify-${task.id}`}
          >
            {isVerifying ? 'Verifying...' : 'Verify'}
          </Button>
        </div>
      );
    }

    return (
      <Button
        size="sm"
        onClick={() => handleTaskAction(task)}
        disabled={isVerifying || checkinMutation.isPending}
        className="bg-telegram hover:bg-telegram-dark"
        data-testid={`button-task-${task.id}`}
      >
        {isVerifying || checkinMutation.isPending ? 'Loading...' : 'Complete'}
      </Button>
    );
  };

  return (
    <div className="space-y-3">
      {tasks.map((task: Task) => {
        const status = getTaskStatus(task.id);
        
        return (
          <Card key={task.id} className="glass-card border-white/10" data-testid={`task-card-${task.id}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    status === 'completed' 
                      ? 'bg-green-600' 
                      : task.taskType === 'telegram_join' 
                        ? 'bg-telegram' 
                        : 'bg-purple-600'
                  }`}>
                    <span className="text-white" data-testid={`task-icon-${task.id}`}>
                      {getTaskIcon(task.taskType)}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-semibold" data-testid={`task-title-${task.id}`}>
                      {task.title}
                    </h4>
                    <div className="flex items-center space-x-2">
                      <p className="text-sm text-blue-300" data-testid={`task-reward-${task.id}`}>
                        +{task.reward} RC
                      </p>
                      {task.bonusSpins > 0 && (
                        <Badge variant="secondary" className="text-xs" data-testid={`task-bonus-${task.id}`}>
                          +{task.bonusSpins} Spin
                        </Badge>
                      )}
                    </div>
                    {status === 'completed' && (
                      <p className="text-sm text-green-400" data-testid={`task-completed-text-${task.id}`}>
                        Completed ✓
                      </p>
                    )}
                  </div>
                </div>
                {getActionButton(task)}
              </div>
              {task.description && (
                <p className="text-sm text-gray-400 mt-2" data-testid={`task-description-${task.id}`}>
                  {task.description}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}

      {tasks.length === 0 && (
        <Card className="glass-card border-white/10">
          <CardContent className="p-6 text-center">
            <p className="text-gray-400" data-testid="no-tasks-message">
              No tasks available at the moment. Check back later!
            </p>
          </CardContent>
        </Card>
      )}
      
      {/* RC Animation */}
      <RCAnimation 
        amount={animationAmount}
        trigger={showAnimation}
        source="Task Completed"
        onComplete={() => setShowAnimation(false)}
      />
    </div>
  );
}
