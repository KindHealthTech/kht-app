import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Target, Plus, Check, X } from "lucide-react";

const GOAL_TYPES = [
  { value: "mood_improvement", label: "Improve Overall Mood" },
  { value: "mood_stability", label: "Maintain Mood Stability" },
  { value: "energy_boost", label: "Increase Energy Levels" },
  { value: "stress_reduction", label: "Reduce Stress" },
  { value: "sleep_quality", label: "Better Sleep Quality" },
  { value: "exercise_routine", label: "Regular Exercise" },
  { value: "social_connection", label: "Social Connection" },
  { value: "mindfulness", label: "Mindfulness Practice" },
];

const GOAL_STATUS_COLORS = {
  active: "bg-blue-500",
  completed: "bg-green-500", 
  paused: "bg-yellow-500",
};

interface MoodGoal {
  id: string;
  title: string;
  description?: string;
  goalType: string;
  targetValue?: string;
  currentProgress: string;
  status: 'active' | 'completed' | 'paused';
  targetDate?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export default function MoodGoals() {
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    goalType: "",
    targetValue: "",
    targetDate: "",
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user's goals
  const { data: goals, isLoading } = useQuery({
    queryKey: ['/api/mood-goals'],
  });

  // Create goal mutation
  const createGoalMutation = useMutation({
    mutationFn: async (goalData: any) => {
      return apiRequest("POST", "/api/mood-goals", goalData);
    },
    onSuccess: () => {
      toast({
        title: "Goal Created",
        description: "Your mood goal has been successfully created.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/mood-goals'] });
      setFormData({ title: "", description: "", goalType: "", targetValue: "", targetDate: "" });
      setShowAddGoal(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create goal.",
        variant: "destructive",
      });
    },
  });

  // Update goal status mutation
  const updateGoalMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return apiRequest("PATCH", `/api/mood-goals/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mood-goals'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to update goal.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.goalType) {
      toast({
        title: "Missing Information",
        description: "Please fill in the title and goal type.",
        variant: "destructive", 
      });
      return;
    }

    createGoalMutation.mutate({
      ...formData,
      currentProgress: "0",
      status: "active",
    });
  };

  const getGoalTypeLabel = (type: string) => {
    return GOAL_TYPES.find(t => t.value === type)?.label || type;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-300 rounded w-1/3"></div>
            <div className="h-20 bg-gray-300 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="w-5 h-5" />
          Mood Goals
        </CardTitle>
        <CardDescription>
          Set and track personal goals to improve your mental wellbeing
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!showAddGoal ? (
          <Button 
            onClick={() => setShowAddGoal(true)}
            className="mb-6 w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New Goal
          </Button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 border rounded-lg">
            <div>
              <label className="text-sm font-medium block mb-2">Goal Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Exercise 3 times per week"
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">Goal Type</label>
              <Select 
                value={formData.goalType} 
                onValueChange={(value) => setFormData({ ...formData, goalType: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a goal type" />
                </SelectTrigger>
                <SelectContent>
                  {GOAL_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">Description (Optional)</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your goal and why it's important to you"
                rows={3}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium block mb-2">Target Value (Optional)</label>
                <Input
                  value={formData.targetValue}
                  onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
                  placeholder="e.g., 3 times per week"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium block mb-2">Target Date (Optional)</label>
                <Input
                  type="date"
                  value={formData.targetDate}
                  onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button 
                type="submit" 
                disabled={createGoalMutation.isPending}
              >
                {createGoalMutation.isPending ? "Creating..." : "Create Goal"}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowAddGoal(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* Goals List */}
        <div className="space-y-4">
          {goals && goals.length > 0 ? (
            goals.map((goal: MoodGoal) => (
              <div key={goal.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-medium">{goal.title}</h4>
                      <Badge 
                        className={`${GOAL_STATUS_COLORS[goal.status]} text-white`}
                      >
                        {goal.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {getGoalTypeLabel(goal.goalType)}
                    </p>
                    {goal.description && (
                      <p className="text-sm text-gray-600">{goal.description}</p>
                    )}
                    {goal.targetValue && (
                      <p className="text-sm text-muted-foreground">
                        Target: {goal.targetValue}
                      </p>
                    )}
                    {goal.targetDate && (
                      <p className="text-sm text-muted-foreground">
                        Due: {new Date(goal.targetDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    {goal.status === 'active' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateGoalMutation.mutate({ 
                          id: goal.id, 
                          status: 'completed' 
                        })}
                        disabled={updateGoalMutation.isPending}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                    )}
                    {goal.status !== 'paused' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateGoalMutation.mutate({ 
                          id: goal.id, 
                          status: goal.status === 'active' ? 'paused' : 'active'
                        })}
                        disabled={updateGoalMutation.isPending}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <p>No goals set yet. Create your first goal to get started!</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}