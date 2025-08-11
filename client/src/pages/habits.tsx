import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertHabitEntrySchema, type HabitEntry } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Target, Plus, CheckCircle, Circle, TrendingUp, Calendar } from "lucide-react";
import { format } from "date-fns";

const habitFormSchema = insertHabitEntrySchema.extend({
  date: z.string().optional(),
}).omit({ userId: true, isCompleted: true, completedAt: true });

export default function Habits() {
  const [isCreating, setIsCreating] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: habits = [], isLoading } = useQuery<HabitEntry[]>({
    queryKey: ["/api/habits/entries"],
  });

  const { data: todayHabits = [] } = useQuery<HabitEntry[]>({
    queryKey: ["/api/habits/entries/date", selectedDate],
    queryFn: () => apiRequest("GET", `/api/habits/entries/date/${selectedDate}`),
  });

  const createMutation = useMutation({
    mutationFn: async (data: z.infer<typeof habitFormSchema>) => {
      return apiRequest("POST", "/api/habits/entries", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/habits/entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/habits/entries/date"] });
      toast({
        title: "Success",
        description: "Habit created successfully",
      });
      setIsCreating(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleHabitMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      return apiRequest("PUT", `/api/habits/entries/${id}`, { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/habits/entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/habits/entries/date"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const form = useForm<z.infer<typeof habitFormSchema>>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: {
      habitName: "",
      habitType: "daily",
      description: "",
      targetFrequency: "1",
      currentStreak: "0",
      longestStreak: "0",
      date: new Date().toISOString().split('T')[0],
    },
  });

  const onSubmit = (data: z.infer<typeof habitFormSchema>) => {
    createMutation.mutate(data);
  };

  const getHabitTypeColor = (habitType?: string) => {
    switch (habitType) {
      case "daily": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "weekly": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "custom": return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
    }
  };

  const getUniqueHabits = (habits: HabitEntry[]) => {
    const habitMap = new Map<string, HabitEntry>();
    habits.forEach(habit => {
      if (!habitMap.has(habit.habitName) || 
          new Date(habit.createdAt) > new Date(habitMap.get(habit.habitName)!.createdAt)) {
        habitMap.set(habit.habitName, habit);
      }
    });
    return Array.from(habitMap.values());
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  const uniqueHabits = getUniqueHabits(habits);

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Target className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Habit Tracker</h1>
            <p className="text-gray-600 dark:text-gray-400">Build positive habits and track your progress</p>
          </div>
        </div>
        <Button 
          onClick={() => setIsCreating(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          New Habit
        </Button>
      </div>

      {/* Date Selector */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Today's Habits
          </CardTitle>
          <CardDescription>
            Track your habits for {format(new Date(selectedDate), "PPP")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-4">
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-auto"
            />
          </div>
          
          {uniqueHabits.length === 0 ? (
            <div className="text-center py-8">
              <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No habits created yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Create your first habit to start tracking your progress
              </p>
              <Button onClick={() => setIsCreating(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create your first habit
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {uniqueHabits.map((habit) => {
                const todayHabit = todayHabits.find(h => h.habitName === habit.habitName);
                const isCompleted = todayHabit?.completed || false;
                
                return (
                  <Card key={habit.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {habit.habitName}
                          </h3>
                          {habit.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                              {habit.description}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (todayHabit) {
                              toggleHabitMutation.mutate({
                                id: todayHabit.id,
                                completed: !isCompleted
                              });
                            } else {
                              // Create new habit entry for today
                              createMutation.mutate({
                                habitName: habit.habitName,
                                habitType: habit.habitType,
                                description: habit.description,
                                targetFrequency: habit.targetFrequency,
                                date: selectedDate,
                                currentStreak: habit.currentStreak,
                                longestStreak: habit.longestStreak,
                              });
                            }
                          }}
                        >
                          {isCompleted ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : (
                            <Circle className="h-5 w-5 text-gray-400" />
                          )}
                        </Button>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <Badge className={getHabitTypeColor(habit.habitType)}>
                          {habit.habitType}
                        </Badge>
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <TrendingUp className="h-4 w-4" />
                          {habit.currentStreak} day streak
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create New Habit Form */}
      {isCreating && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create New Habit</CardTitle>
            <CardDescription>
              Set up a new habit to track regularly
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="habitName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Habit Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Drink 8 glasses of water" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="habitType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Habit Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select habit type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="daily">📅 Daily</SelectItem>
                            <SelectItem value="weekly">📆 Weekly</SelectItem>
                            <SelectItem value="custom">⚙️ Custom</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe your habit and why it's important to you..."
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="targetFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Frequency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="How often?" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2">
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Creating..." : "Create Habit"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsCreating(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Habit Statistics */}
      {uniqueHabits.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Habit Statistics</CardTitle>
            <CardDescription>
              Overview of all your habits and progress
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {uniqueHabits.length}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Total Habits
                </div>
              </div>
              <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {todayHabits.filter(h => h.completed).length}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Completed Today
                </div>
              </div>
              <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {Math.max(...uniqueHabits.map(h => parseInt(h.currentStreak || "0")), 0)}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Longest Current Streak
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}