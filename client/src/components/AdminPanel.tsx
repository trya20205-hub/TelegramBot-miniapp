import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Settings, CheckCircle, XCircle, Brain } from "lucide-react";
import { Link } from "wouter";
import type { Task } from "@shared/schema";

interface TaskFormData {
  title: string;
  description: string;
  taskType: string;
  reward: number;
  bonusSpins: number;
  channelUsername: string;
  isActive: boolean;
}

const defaultFormData: TaskFormData = {
  title: "",
  description: "",
  taskType: "telegram_join",
  reward: 500,
  bonusSpins: 0,
  channelUsername: "",
  isActive: true
};

export function AdminPanel() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formData, setFormData] = useState<TaskFormData>(defaultFormData);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all tasks (admin view)
  const { data: tasksData, isLoading } = useQuery({
    queryKey: ["/api/admin/tasks"],
  });

  const tasks = (tasksData as any)?.tasks || [];

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: (data: TaskFormData) => apiRequest("POST", "/api/admin/tasks", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task created successfully!" });
      setIsDialogOpen(false);
      setFormData(defaultFormData);
    },
    onError: () => {
      toast({ title: "Failed to create task", variant: "destructive" });
    }
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, data }: { taskId: string; data: TaskFormData }) => 
      apiRequest("PUT", `/api/admin/tasks/${taskId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task updated successfully!" });
      setIsDialogOpen(false);
      setEditingTask(null);
      setFormData(defaultFormData);
    },
    onError: () => {
      toast({ title: "Failed to update task", variant: "destructive" });
    }
  });

  // Delete task mutation
  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => apiRequest("DELETE", `/api/admin/tasks/${taskId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to delete task", variant: "destructive" });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({ title: "Task title is required", variant: "destructive" });
      return;
    }

    if (formData.taskType === "telegram_join" && !formData.channelUsername.trim()) {
      toast({ title: "Channel username is required for Telegram join tasks", variant: "destructive" });
      return;
    }

    if (editingTask) {
      updateTaskMutation.mutate({ taskId: editingTask.id, data: formData });
    } else {
      createTaskMutation.mutate(formData);
    }
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || "",
      taskType: task.taskType,
      reward: task.reward,
      bonusSpins: task.bonusSpins,
      channelUsername: task.channelUsername || "",
      isActive: task.isActive
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (taskId: string) => {
    if (confirm("Are you sure you want to delete this task? This action cannot be undone.")) {
      deleteTaskMutation.mutate(taskId);
    }
  };

  const resetForm = () => {
    setEditingTask(null);
    setFormData(defaultFormData);
  };

  const getTaskTypeLabel = (type: string) => {
    switch (type) {
      case "telegram_join": return "Telegram Join";
      case "daily_checkin": return "Daily Check-in";
      case "referral": return "Referral";
      default: return type;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Panel</h2>
          <p className="text-gray-600 dark:text-gray-400">Manage tasks, rewards, and verification</p>
          <div className="flex gap-2 mt-2">
            <Link href="/super-admin">
              <Button variant="outline" size="sm" data-testid="button-super-admin">
                <Settings className="h-4 w-4 mr-2" />
                Super Admin Dashboard
              </Button>
            </Link>
            <Link href="/ml-fraud-dashboard">
              <Button variant="outline" size="sm" data-testid="button-ml-fraud-dashboard">
                <Brain className="h-4 w-4 mr-2" />
                ML Fraud Detection
              </Button>
            </Link>
          </div>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700" data-testid="button-add-task">
              <Plus className="h-4 w-4 mr-2" />
              Add New Task
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle data-testid="text-dialog-title">
                {editingTask ? "Edit Task" : "Create New Task"}
              </DialogTitle>
              <DialogDescription>
                {editingTask ? "Update task details and settings" : "Add a new task for users to complete"}
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Task Title</Label>
                <Input
                  id="title"
                  data-testid="input-task-title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Join our Telegram channel"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  data-testid="input-task-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Stay updated with latest news..."
                  rows={2}
                />
              </div>
              
              <div>
                <Label htmlFor="taskType">Task Type</Label>
                <Select 
                  value={formData.taskType} 
                  onValueChange={(value) => setFormData({ ...formData, taskType: value })}
                >
                  <SelectTrigger data-testid="select-task-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="telegram_join">Telegram Join</SelectItem>
                    <SelectItem value="daily_checkin">Daily Check-in</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {formData.taskType === "telegram_join" && (
                <div>
                  <Label htmlFor="channelUsername">Channel Username</Label>
                  <Input
                    id="channelUsername"
                    data-testid="input-channel-username"
                    value={formData.channelUsername}
                    onChange={(e) => setFormData({ ...formData, channelUsername: e.target.value })}
                    placeholder="@yourchannel"
                    required
                  />
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="reward">Reward (RC)</Label>
                  <Input
                    id="reward"
                    type="number"
                    data-testid="input-task-reward"
                    value={formData.reward}
                    onChange={(e) => setFormData({ ...formData, reward: parseInt(e.target.value) || 0 })}
                    min="0"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="bonusSpins">Bonus Spins</Label>
                  <Input
                    id="bonusSpins"
                    type="number"
                    data-testid="input-bonus-spins"
                    value={formData.bonusSpins}
                    onChange={(e) => setFormData({ ...formData, bonusSpins: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  data-testid="switch-task-active"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                />
                <Label htmlFor="isActive">Task is active</Label>
              </div>
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  data-testid="button-save-task"
                  disabled={createTaskMutation.isPending || updateTaskMutation.isPending}
                >
                  {createTaskMutation.isPending || updateTaskMutation.isPending ? "Saving..." : "Save Task"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {tasks.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No tasks created yet</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">Create your first task to get started</p>
              <Button onClick={() => setIsDialogOpen(true)} data-testid="button-create-first-task">
                <Plus className="h-4 w-4 mr-2" />
                Create Task
              </Button>
            </CardContent>
          </Card>
        ) : (
          tasks.map((task: Task) => (
            <Card key={task.id} className="relative">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg" data-testid={`text-task-title-${task.id}`}>
                      {task.title}
                    </CardTitle>
                    <CardDescription data-testid={`text-task-description-${task.id}`}>
                      {task.description || "No description"}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {task.isActive ? (
                      <Badge variant="default" className="bg-green-100 text-green-800">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-red-100 text-red-800">
                        <XCircle className="h-3 w-3 mr-1" />
                        Inactive
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Type:</span>
                    <span className="ml-2 font-medium" data-testid={`text-task-type-${task.id}`}>
                      {getTaskTypeLabel(task.taskType)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Reward:</span>
                    <span className="ml-2 font-medium text-blue-600" data-testid={`text-task-reward-${task.id}`}>
                      {task.reward} RC
                    </span>
                  </div>
                  {task.bonusSpins > 0 && (
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Bonus Spins:</span>
                      <span className="ml-2 font-medium text-purple-600" data-testid={`text-bonus-spins-${task.id}`}>
                        {task.bonusSpins}
                      </span>
                    </div>
                  )}
                  {task.channelUsername && (
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Channel:</span>
                      <span className="ml-2 font-medium" data-testid={`text-channel-${task.id}`}>
                        {task.channelUsername}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
              
              <CardFooter className="pt-0">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(task)}
                    data-testid={`button-edit-${task.id}`}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(task.id)}
                    data-testid={`button-delete-${task.id}`}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}