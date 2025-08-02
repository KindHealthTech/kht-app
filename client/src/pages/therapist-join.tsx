import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Heart, UserCheck, AlertCircle } from "lucide-react";

export default function TherapistJoin() {
  const { token } = useParams();
  const [, setLocation] = useLocation();
  const [therapistName, setTherapistName] = useState("");
  const { toast } = useToast();

  // Validate invite token
  const { data: inviteData, isLoading, error } = useQuery({
    queryKey: ["/api/join", token],
    enabled: !!token,
    retry: false,
  });

  // Join session mutation
  const joinMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/join/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ therapistName }),
      });
      if (!response.ok) {
        throw new Error("Failed to join session");
      }
      return response.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("therapist_session", JSON.stringify({
        sessionId: data.sessionId,
        therapistName,
        token,
      }));
      setLocation(`/therapist-chat/${data.sessionId}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to join the session. Please check the link and try again.",
        variant: "destructive",
      });
    },
  });

  const handleJoin = () => {
    if (!therapistName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter your name to join the session",
        variant: "destructive",
      });
      return;
    }
    joinMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-neutral-600">Validating invite...</p>
        </div>
      </div>
    );
  }

  if (error || !inviteData) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-neutral-200">
          <CardHeader className="text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6 text-red-500" />
            </div>
            <CardTitle className="text-lg text-neutral-800">Invalid Invite</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-neutral-600">
              This invite link is invalid or has expired. Please ask the patient for a new invite link.
            </p>
            <Button 
              onClick={() => setLocation("/")}
              className="bg-primary hover:bg-primary/90 text-white rounded-2xl"
            >
              Go to Kind Health
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-neutral-200">
        <CardHeader className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-secondary to-primary rounded-full flex items-center justify-center mx-auto mb-3">
            <UserCheck className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-lg text-neutral-800">Join Therapy Session</CardTitle>
          <p className="text-sm text-neutral-600">
            You've been invited to join a patient's therapy session
          </p>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="p-3 bg-neutral-50 rounded-lg border">
            <p className="text-xs text-neutral-500 mb-1">Session:</p>
            <p className="font-medium text-neutral-800">{(inviteData as any)?.title || "Chat Session"}</p>
            <p className="text-xs text-neutral-500 mt-1">Patient: Anonymous</p>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-700">Your Name</label>
            <Input
              type="text"
              placeholder="Enter your professional name"
              value={therapistName}
              onChange={(e) => setTherapistName(e.target.value)}
              className="rounded-2xl border-neutral-200 focus:border-primary"
            />
            <p className="text-xs text-neutral-500">
              This name will be visible to the patient during the session
            </p>
          </div>
          
          <Button
            onClick={handleJoin}
            disabled={joinMutation.isPending || !therapistName.trim()}
            className="w-full bg-primary hover:bg-primary/90 text-white rounded-2xl"
          >
            {joinMutation.isPending ? "Joining..." : "Join Session"}
          </Button>
          
          <div className="text-center">
            <p className="text-xs text-neutral-500">
              By joining, you agree to provide professional, ethical therapeutic support
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}