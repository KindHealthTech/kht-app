import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Heart, ArrowLeft, Shield } from "lucide-react";
import ChatMessage from "@/components/ChatMessage";
import TherapistMessageInput from "@/components/TherapistMessageInput";
import type { ChatSessionWithMessages } from "@shared/schema";

export default function TherapistChat() {
  const { sessionId } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Get therapist session data from localStorage
  const [therapistData, setTherapistData] = useState<{
    sessionId: string;
    therapistName: string;
    token: string;
  } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("therapist_session");
    if (stored) {
      const data = JSON.parse(stored);
      if (data.sessionId === sessionId) {
        setTherapistData(data);
      } else {
        setLocation("/");
      }
    } else {
      setLocation("/");
    }
  }, [sessionId, setLocation]);

  // Fetch session data using token
  const { data: session, isLoading } = useQuery({
    queryKey: ["/api/join", therapistData?.token],
    enabled: !!therapistData?.token,
    refetchInterval: 3000, // Poll for new messages
    retry: false,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string, imageData?: string) => {
      if (!therapistData) throw new Error("No therapist data");
      
      const response = await fetch(`/api/therapist/sessions/${sessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          imageData,
          therapistName: therapistData.therapistName,
          token: therapistData.token,
        }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to send message");
      }
      return response.json();
    },
    onSuccess: () => {
      // Immediately refetch to show message instantly
      queryClient.invalidateQueries({ queryKey: ["/api/join", therapistData?.token] });
      queryClient.refetchQueries({ queryKey: ["/api/join", therapistData?.token] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    },
  });

  // Auto-scroll to bottom with better timing
  useEffect(() => {
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
    return () => clearTimeout(timer);
  }, [(session as any)?.messages]);

  // Poll for real-time updates
  useEffect(() => {
    if (!sessionId) return;

    const interval = setInterval(() => {
      queryClient.invalidateQueries({
        queryKey: ["/api/chat/sessions", sessionId]
      });
    }, 3000); // Poll every 3 seconds

    return () => clearInterval(interval);
  }, [sessionId, queryClient]);

  const handleSendMessage = (content: string, imageFile?: File) => {
    if (!content.trim() && !imageFile) return;
    
    if (imageFile) {
      // Convert image to base64 for sending
      const reader = new FileReader();
      reader.onload = () => {
        const base64Image = reader.result as string;
        sendMessageMutation.mutate(content || "📸 Image shared", base64Image);
      };
      reader.readAsDataURL(imageFile);
    } else {
      sendMessageMutation.mutate(content);
    }
  };

  const handleLeaveSession = () => {
    localStorage.removeItem("therapist_session");
    setLocation("/");
  };

  if (isLoading || !therapistData) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-neutral-600">Loading session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-sm mx-auto bg-white shadow-2xl min-h-screen relative">
        {/* Header */}
        <header className="bg-white border-b border-neutral-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-secondary to-primary rounded-full flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-800">Therapist Session</h1>
              <p className="text-xs text-neutral-500">Dr. {therapistData.therapistName}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLeaveSession}
            className="p-2 text-neutral-500 hover:text-red-500"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </header>

        {/* Patient Info */}
        <div className="px-4 py-3 bg-gradient-to-r from-secondary/5 to-primary/5 border-b border-neutral-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-neutral-700">Patient Session</p>
              <p className="text-xs text-neutral-500">Anonymous Patient • Professional Mode</p>
            </div>
            <div className="w-3 h-3 bg-secondary rounded-full animate-pulse"></div>
          </div>
        </div>

        {/* Chat Container */}
        <div className="chat-container overflow-y-auto px-4 py-4 space-y-4">
          {(session as any)?.messages?.map((message: any, index: number) => (
            <ChatMessage
              key={message.id}
              message={message}
              isFirst={index === 0}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <TherapistMessageInput 
          onSendMessage={handleSendMessage}
          disabled={sendMessageMutation.isPending}
          therapistName={therapistData.therapistName}
        />
      </div>
    </div>
  );
}