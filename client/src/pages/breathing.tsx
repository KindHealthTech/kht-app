import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type BreathingExercise, type BreathingSession } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Wind, Play, Pause, RotateCcw, Clock, TrendingUp } from "lucide-react";

export default function Breathing() {
  const [selectedExercise, setSelectedExercise] = useState<BreathingExercise | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [currentPhase, setCurrentPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [currentCycle, setCurrentCycle] = useState(0);
  const [phaseTimer, setPhaseTimer] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: exercises = [], isLoading } = useQuery<BreathingExercise[]>({
    queryKey: ["/api/breathing/exercises"],
  });

  const { data: sessions = [] } = useQuery<BreathingSession[]>({
    queryKey: ["/api/breathing/sessions"],
  });

  const saveSessionMutation = useMutation({
    mutationFn: async (sessionData: any) => {
      return apiRequest("POST", "/api/breathing/sessions", sessionData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/breathing/sessions"] });
      toast({
        title: "Session Saved",
        description: "Your breathing session has been recorded",
      });
    },
  });

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isActive && selectedExercise) {
      interval = setInterval(() => {
        setPhaseTimer(prev => prev + 1);
        setTotalTime(prev => prev + 1);

        const exercise = selectedExercise;
        const phaseLength = getCurrentPhaseLength();

        if (phaseTimer >= phaseLength - 1) {
          setPhaseTimer(0);
          
          if (currentPhase === 'inhale') {
            setCurrentPhase('hold');
          } else if (currentPhase === 'hold') {
            setCurrentPhase('exhale');
          } else if (currentPhase === 'exhale') {
            setCurrentCycle(prev => prev + 1);
            setCurrentPhase('inhale');
            
            if (currentCycle + 1 >= parseInt(exercise.cycles)) {
              completeSession();
            }
          }
        }
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, phaseTimer, currentPhase, currentCycle, selectedExercise]);

  const getCurrentPhaseLength = (): number => {
    if (!selectedExercise) return 4;
    
    switch (currentPhase) {
      case 'inhale': return parseInt(selectedExercise.inhaleTime);
      case 'hold': return parseInt(selectedExercise.holdTime);
      case 'exhale': return parseInt(selectedExercise.exhaleTime);
      default: return 4;
    }
  };

  const startExercise = (exercise: BreathingExercise) => {
    setSelectedExercise(exercise);
    setIsActive(true);
    setCurrentPhase('inhale');
    setCurrentCycle(0);
    setPhaseTimer(0);
    setTotalTime(0);
  };

  const pauseResume = () => {
    setIsActive(!isActive);
  };

  const resetExercise = () => {
    setIsActive(false);
    setCurrentPhase('inhale');
    setCurrentCycle(0);
    setPhaseTimer(0);
    setTotalTime(0);
  };

  const completeSession = () => {
    if (selectedExercise) {
      setIsActive(false);
      
      const sessionData = {
        exerciseId: selectedExercise.id,
        duration: totalTime.toString(),
        completedCycles: currentCycle.toString(),
        moodBefore: "neutral",
        moodAfter: "calm",
        notes: `Completed ${selectedExercise.name} exercise`,
      };

      saveSessionMutation.mutate(sessionData);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'advanced': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const getPhaseColor = (phase: string) => {
    switch (phase) {
      case 'inhale': return 'text-blue-600 dark:text-blue-400';
      case 'hold': return 'text-purple-600 dark:text-purple-400';
      case 'exhale': return 'text-green-600 dark:text-green-400';
      default: return 'text-gray-600 dark:text-gray-400';
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <Wind className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Breathing Exercises</h1>
          <p className="text-gray-600 dark:text-gray-400">Practice mindful breathing to reduce stress and anxiety</p>
        </div>
      </div>

      {/* Active Exercise Display */}
      {selectedExercise && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              {selectedExercise.name}
              <Badge className={getDifficultyColor(selectedExercise.difficulty)}>
                {selectedExercise.difficulty}
              </Badge>
            </CardTitle>
            <CardDescription>{selectedExercise.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-6">
              {/* Breathing Circle */}
              <div className="relative w-64 h-64 mx-auto">
                <div 
                  className={`w-full h-full rounded-full border-4 transition-all duration-1000 ${
                    currentPhase === 'inhale' ? 'scale-110 border-blue-500 bg-blue-100 dark:bg-blue-900/30' :
                    currentPhase === 'hold' ? 'scale-105 border-purple-500 bg-purple-100 dark:bg-purple-900/30' :
                    'scale-90 border-green-500 bg-green-100 dark:bg-green-900/30'
                  }`}
                >
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <div className={`text-3xl font-bold mb-2 ${getPhaseColor(currentPhase)}`}>
                        {currentPhase.charAt(0).toUpperCase() + currentPhase.slice(1)}
                      </div>
                      <div className="text-6xl font-mono text-gray-700 dark:text-gray-300">
                        {getCurrentPhaseLength() - phaseTimer}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress */}
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Cycle {currentCycle + 1} of {selectedExercise.cycles}
                    </span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {formatTime(totalTime)}
                    </span>
                  </div>
                  <Progress 
                    value={(currentCycle / parseInt(selectedExercise.cycles)) * 100} 
                    className="h-2"
                  />
                </div>

                {/* Control Buttons */}
                <div className="flex justify-center gap-4">
                  <Button
                    onClick={pauseResume}
                    variant={isActive ? "destructive" : "default"}
                    size="lg"
                  >
                    {isActive ? <Pause className="h-5 w-5 mr-2" /> : <Play className="h-5 w-5 mr-2" />}
                    {isActive ? "Pause" : "Resume"}
                  </Button>
                  <Button onClick={resetExercise} variant="outline" size="lg">
                    <RotateCcw className="h-5 w-5 mr-2" />
                    Reset
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Exercise Selection */}
      {!selectedExercise && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {exercises.map((exercise) => (
            <Card key={exercise.id} className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => startExercise(exercise)}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{exercise.name}</CardTitle>
                  <Badge className={getDifficultyColor(exercise.difficulty)}>
                    {exercise.difficulty}
                  </Badge>
                </div>
                <CardDescription>{exercise.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="text-center p-2 bg-blue-50 dark:bg-blue-900/20 rounded">
                      <div className="font-medium text-blue-600 dark:text-blue-400">
                        {exercise.inhaleTime}s
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Inhale</div>
                    </div>
                    <div className="text-center p-2 bg-purple-50 dark:bg-purple-900/20 rounded">
                      <div className="font-medium text-purple-600 dark:text-purple-400">
                        {exercise.holdTime}s
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Hold</div>
                    </div>
                    <div className="text-center p-2 bg-green-50 dark:bg-green-900/20 rounded">
                      <div className="font-medium text-green-600 dark:text-green-400">
                        {exercise.exhaleTime}s
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Exhale</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <RotateCcw className="h-4 w-4" />
                      {exercise.cycles} cycles
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {Math.ceil(parseInt(exercise.duration) / 60)}min
                    </div>
                  </div>

                  <Button className="w-full" onClick={() => startExercise(exercise)}>
                    <Play className="h-4 w-4 mr-2" />
                    Start Exercise
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Session History */}
      {sessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Recent Sessions
            </CardTitle>
            <CardDescription>Your breathing exercise history</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {sessions.slice(0, 5).map((session) => {
                const exercise = exercises.find(e => e.id === session.exerciseId);
                return (
                  <div key={session.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div>
                      <div className="font-medium">{exercise?.name || "Unknown Exercise"}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {session.completedCycles} cycles completed
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatTime(parseInt(session.duration))}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(session.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}