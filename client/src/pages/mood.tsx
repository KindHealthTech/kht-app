import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import MoodChart from "@/components/MoodChart";
import MoodGoals from "@/components/MoodGoals";

const MOOD_OPTIONS = [
  { value: "very_sad", label: "😢 Very Sad", color: "text-red-600" },
  { value: "sad", label: "😞 Sad", color: "text-orange-500" },
  { value: "neutral", label: "😐 Neutral", color: "text-gray-500" },
  { value: "happy", label: "😊 Happy", color: "text-green-500" },
  { value: "very_happy", label: "😄 Very Happy", color: "text-green-600" },
];

const ENERGY_OPTIONS = [
  { value: "very_low", label: "Very Low" },
  { value: "low", label: "Low" },
  { value: "moderate", label: "Moderate" },
  { value: "high", label: "High" },
  { value: "very_high", label: "Very High" },
];

export default function MoodTracking() {
  const [selectedMood, setSelectedMood] = useState("");
  const [selectedEnergy, setSelectedEnergy] = useState("");
  const [notes, setNotes] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const today = new Date().toISOString().split('T')[0];

  // Get today's mood entry
  const { data: todayEntry, isLoading: loadingToday } = useQuery({
    queryKey: ['/api/mood/today'],
  });

  // Get mood statistics
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['/api/mood/stats'],
  });

  // Get recent mood entries
  const { data: recentEntries, isLoading: loadingEntries } = useQuery({
    queryKey: ['/api/mood', { limit: 10 }],
  });

  // Add mood entry mutation
  const addMoodMutation = useMutation({
    mutationFn: async (data: { mood: string; energy?: string; notes?: string; date: string }) => {
      return apiRequest("POST", "/api/mood", data);
    },
    onSuccess: () => {
      toast({
        title: "Mood Recorded",
        description: "Your mood entry has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/mood/today'] });
      queryClient.invalidateQueries({ queryKey: ['/api/mood/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/mood'] });
      setSelectedMood("");
      setSelectedEnergy("");
      setNotes("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save mood entry.",
        variant: "destructive",
      });
    },
  });

  // Set form values if today's entry exists
  useEffect(() => {
    if (todayEntry) {
      setSelectedMood(todayEntry.mood);
      setSelectedEnergy(todayEntry.energy || "");
      setNotes(todayEntry.notes || "");
    }
  }, [todayEntry]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedMood) {
      toast({
        title: "Missing Information",
        description: "Please select your mood.",
        variant: "destructive",
      });
      return;
    }

    addMoodMutation.mutate({
      mood: selectedMood,
      energy: selectedEnergy || undefined,
      notes: notes || undefined,
      date: today,
    });
  };

  const getMoodEmoji = (moodValue: string) => {
    const mood = MOOD_OPTIONS.find(m => m.value === moodValue);
    return mood ? mood.label : "😐 Unknown";
  };

  if (loadingToday || loadingStats) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-1/3"></div>
          <div className="h-32 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold mb-2">Mood Tracking</h1>
          <p className="text-muted-foreground">
            Track your daily mood and energy levels to better understand your mental health patterns.
          </p>
        </div>
        <ThemeToggle />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Today's Mood Entry */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Today's Check-in</CardTitle>
            <CardDescription>
              {format(new Date(), 'EEEE, MMMM do, yyyy')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-3 block">
                  How are you feeling today?
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {MOOD_OPTIONS.map((mood) => (
                    <button
                      key={mood.value}
                      type="button"
                      onClick={() => setSelectedMood(mood.value)}
                      className={`p-3 text-left border rounded-lg transition-colors ${
                        selectedMood === mood.value
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background border-border hover:bg-muted'
                      }`}
                    >
                      <span className={mood.color}>{mood.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-3 block">
                  Energy Level (Optional)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ENERGY_OPTIONS.map((energy) => (
                    <button
                      key={energy.value}
                      type="button"
                      onClick={() => setSelectedEnergy(energy.value)}
                      className={`p-2 text-sm border rounded-lg transition-colors ${
                        selectedEnergy === energy.value
                          ? 'bg-secondary text-secondary-foreground border-secondary'
                          : 'bg-background border-border hover:bg-muted'
                      }`}
                    >
                      {energy.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">
                  Notes (Optional)
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="How was your day? What affected your mood?"
                  rows={3}
                />
              </div>

              <Button
                type="submit"
                disabled={addMoodMutation.isPending || !selectedMood}
                className="w-full"
              >
                {addMoodMutation.isPending 
                  ? (todayEntry ? "Updating..." : "Saving...")
                  : (todayEntry ? "Update Entry" : "Save Entry")
                }
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Mood Statistics */}
        <div className="space-y-6">
          {stats && (
            <Card>
              <CardHeader>
                <CardTitle>Your Mood Summary</CardTitle>
                <CardDescription>Last 30 days</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Entries</p>
                    <p className="text-2xl font-bold">{stats.totalEntries}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-muted-foreground">Average Mood</p>
                    <p className="text-lg font-semibold">
                      {stats.averageMood}/5.0
                    </p>
                  </div>

                  {stats.moodCounts && Object.keys(stats.moodCounts).length > 0 && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Mood Distribution</p>
                      <div className="space-y-1">
                        {Object.entries(stats.moodCounts).map(([mood, count]) => (
                          <div key={mood} className="flex justify-between text-sm">
                            <span>{getMoodEmoji(mood)}</span>
                            <span>{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Mood Goals */}
          <MoodGoals />
          
          {/* Mood Analytics */}
          <MoodChart entries={recentEntries || []} />

          {/* Recent Entries */}
          {recentEntries && recentEntries.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent Entries</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentEntries.slice(0, 5).map((entry: any) => (
                    <div key={entry.id} className="flex justify-between items-center text-sm">
                      <div>
                        <p className="font-medium">{format(new Date(entry.date), 'MMM d')}</p>
                        {entry.notes && (
                          <p className="text-muted-foreground text-xs truncate max-w-32">
                            {entry.notes}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p>{getMoodEmoji(entry.mood)}</p>
                        {entry.energy && (
                          <p className="text-xs text-muted-foreground">
                            {entry.energy.replace('_', ' ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}