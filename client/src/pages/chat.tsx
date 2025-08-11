import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Heart, Settings, User, History, ArrowLeft, UserPlus, LogOut, BarChart3, BookOpen, Target, Wind } from "lucide-react";
import { Link } from "wouter";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import ChatMessage from "@/components/ChatMessage";
import MessageInput from "@/components/MessageInput";
import TypingIndicator from "@/components/TypingIndicator";
import InviteTherapist from "@/components/InviteTherapist";
import type { ChatSessionWithMessages, Message } from "@shared/schema";

export default function Chat() {
  const { sessionId } = useParams();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isTyping, setIsTyping] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);

  // Fetch or create session
  const { data: session, isLoading } = useQuery({
    queryKey: sessionId ? ["/api/chat/sessions", sessionId] : [],
    enabled: !!sessionId && isAuthenticated,
    retry: false,
  });

  // Create new session if none provided
  const createSessionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/chat/sessions", {});
      return response.json();
    },
    onSuccess: (newSession) => {
      setLocation(`/chat/${newSession.id}`);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create chat session",
        variant: "destructive",
      });
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string, imageData?: string) => {
      if (!sessionId) throw new Error("No session ID");
      const response = await apiRequest("POST", `/api/chat/sessions/${sessionId}/messages`, {
        content,
        imageData,
      });
      return response.json();
    },
    onMutate: () => {
      setIsTyping(true);
    },
    onSuccess: (data) => {
      setIsTyping(false);
      // Immediately refetch to show messages instantly
      queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions", sessionId] });
      queryClient.refetchQueries({ queryKey: ["/api/chat/sessions", sessionId] });
      
      if (data.emergencyDetected) {
        toast({
          title: "Crisis Support Available",
          description: "If you're in immediate danger, please call 988 (Crisis Lifeline)",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      setIsTyping(false);
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    },
  });

  // Auto-scroll to bottom with debouncing to prevent erratic movement
  const [scrollTrigger, setScrollTrigger] = useState(0);
  
  useEffect(() => {
    setScrollTrigger(prev => prev + 1);
  }, [session?.messages?.length, isTyping]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ 
          behavior: "smooth", 
          block: "nearest",
          inline: "nearest"
        });
      }
    }, 300); // Increased debounce delay for smoother scrolling
    
    return () => clearTimeout(timer);
  }, [scrollTrigger]);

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

  // Create session if none exists
  useEffect(() => {
    if (!sessionId && !createSessionMutation.isPending && isAuthenticated) {
      createSessionMutation.mutate();
    }
  }, [sessionId, isAuthenticated]);

  const handleSendMessage = (content: string, imageFile?: File) => {
    if (!content.trim() && !imageFile) return;
    
    if (imageFile) {
      // For now, show the image as base64 until we implement proper upload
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

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const navigateToHistory = () => {
    setLocation("/history");
  };

  if (authLoading || (!sessionId && createSessionMutation.isPending)) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-neutral-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-sm mx-auto bg-white shadow-2xl min-h-screen relative">
        {/* Mobile Chat Header */}
        <header className="bg-white border-b border-neutral-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-800">Kind Health</h1>
              <p className="text-xs text-neutral-500">AI Therapy Assistant</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowInviteModal(true)}
              className="p-2 text-neutral-500 hover:text-secondary"
              disabled={!sessionId}
            >
              <UserPlus className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={navigateToHistory}
              className="p-2 text-neutral-500 hover:text-primary"
            >
              <History className="w-5 h-5" />
            </Button>
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0">
                  <Avatar className="h-8 w-8">
                    <AvatarImage 
                      src={(user as any)?.profileImageUrl || ""} 
                      alt={(user as any)?.firstName || "User"} 
                    />
                    <AvatarFallback className="bg-primary text-white text-xs">
                      {((user as any)?.firstName?.[0] || "U") + ((user as any)?.lastName?.[0] || "")}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48" align="end" forceMount>
                <div className="flex flex-col space-y-1 p-2">
                  <p className="text-sm font-medium leading-none">
                    {(user as any)?.firstName} {(user as any)?.lastName}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {(user as any)?.email}
                  </p>
                </div>
                <DropdownMenuSeparator />
                
                <Link href="/mood">
                  <DropdownMenuItem className="cursor-pointer">
                    <BarChart3 className="mr-2 h-4 w-4" />
                    <span>Mood Tracking</span>
                  </DropdownMenuItem>
                </Link>

                <Link href="/journal">
                  <DropdownMenuItem className="cursor-pointer">
                    <BookOpen className="mr-2 h-4 w-4" />
                    <span>Journal</span>
                  </DropdownMenuItem>
                </Link>

                <Link href="/habits">
                  <DropdownMenuItem className="cursor-pointer">
                    <Target className="mr-2 h-4 w-4" />
                    <span>Habits</span>
                  </DropdownMenuItem>
                </Link>

                <Link href="/breathing">
                  <DropdownMenuItem className="cursor-pointer">
                    <Wind className="mr-2 h-4 w-4" />
                    <span>Breathing</span>
                  </DropdownMenuItem>
                </Link>

                <Link href="/resources">
                  <DropdownMenuItem className="cursor-pointer">
                    <BookOpen className="mr-2 h-4 w-4" />
                    <span>Resources</span>
                  </DropdownMenuItem>
                </Link>
                
                <Link href="/profile">
                  <DropdownMenuItem className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                </Link>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem 
                  className="cursor-pointer text-red-600 focus:text-red-600"
                  onClick={() => window.location.href = "/api/logout"}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Welcome Message */}
        <div className="px-4 py-3 bg-gradient-to-r from-primary/5 to-secondary/5 border-b border-neutral-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-neutral-700">
                {session?.isTherapistActive === "active" ? "Professional Therapist Available" : "AI Therapist Available"}
              </p>
              <p className="text-xs text-neutral-500">
                {session?.isTherapistActive === "active" 
                  ? "Real therapist has joined your session" 
                  : "Ready to support you anytime"}
              </p>
            </div>
            <div className={`w-3 h-3 ${
              session?.isTherapistActive === "active" ? "bg-secondary" : "bg-primary"
            } rounded-full animate-pulse`}></div>
          </div>
        </div>

        {/* Chat Container */}
        <div className="chat-container overflow-y-auto px-4 py-4 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-neutral-500">Loading conversation...</div>
            </div>
          ) : session?.messages?.length === 0 ? (
            <ChatMessage
              message={{
                id: "welcome",
                content: "Hello! I'm here to support you today. How are you feeling right now? Remember, this is a safe space where you can share anything on your mind.",
                role: "assistant",
                createdAt: new Date(),
                sessionId: sessionId || "",
              }}
              isFirst={true}
            />
          ) : (
            session?.messages?.map((message, index) => (
              <ChatMessage
                key={message.id}
                message={message}
                isFirst={index === 0}
              />
            ))
          )}
          
          {isTyping && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <MessageInput 
          onSendMessage={handleSendMessage}
          disabled={sendMessageMutation.isPending || !sessionId}
        />

        {/* Invite Therapist Modal */}
        {showInviteModal && sessionId && (
          <InviteTherapist
            sessionId={sessionId}
            onClose={() => setShowInviteModal(false)}
          />
        )}
      </div>
    </div>
  );
}
