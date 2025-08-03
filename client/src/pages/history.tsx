import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Navigation } from "@/components/Navigation";
import { Heart, ArrowLeft, MessageCircle, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { ChatSession } from "@shared/schema";

export default function History() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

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

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["/api/chat/sessions"],
    enabled: isAuthenticated,
    retry: false,
  });

  const handleBackToChat = () => {
    setLocation("/");
  };

  const handleOpenSession = (sessionId: string) => {
    setLocation(`/chat/${sessionId}`);
  };

  if (authLoading) {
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
      <div className="max-w-sm mx-auto bg-white shadow-2xl min-h-screen">
        {/* Header */}
        <header className="bg-white border-b border-neutral-200 px-4 py-3 flex items-center space-x-3 sticky top-0 z-10">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBackToChat}
            className="p-2 text-neutral-500 hover:text-primary"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-800">Chat History</h1>
              <p className="text-xs text-neutral-500">Your previous conversations</p>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="px-4 py-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="border-neutral-200">
                  <CardContent className="p-4">
                    <div className="animate-pulse">
                      <div className="h-4 bg-neutral-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-neutral-200 rounded w-1/2"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : !sessions || sessions.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-8 h-8 text-neutral-400" />
              </div>
              <h3 className="text-lg font-medium text-neutral-800 mb-2">No conversations yet</h3>
              <p className="text-neutral-600 mb-6">Start your first chat to begin your journey</p>
              <Button
                onClick={handleBackToChat}
                className="bg-primary hover:bg-primary/90 text-white rounded-2xl"
              >
                Start Chatting
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session: ChatSession) => (
                <Card
                  key={session.id}
                  className="border-neutral-200 hover:border-primary/50 transition-colors cursor-pointer"
                  onClick={() => handleOpenSession(session.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-neutral-800 mb-1">
                          {session.title || "Chat Session"}
                        </h3>
                        <div className="flex items-center space-x-2 text-xs text-neutral-500">
                          <Clock className="w-3 h-3" />
                          <span>
                            {formatDistanceToNow(new Date(session.updatedAt || session.createdAt!), {
                              addSuffix: true,
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="w-6 h-6 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center">
                        <MessageCircle className="w-3 h-3 text-primary" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Emergency Notice */}
        <div className="absolute bottom-0 left-0 right-0 px-4 py-4 bg-red-50 border-t border-red-100">
          <div className="text-center">
            <p className="text-sm font-medium text-red-800 mb-1">Crisis Support</p>
            <p className="text-xs text-red-600">
              If you're in crisis, please call 988 (Suicide & Crisis Lifeline) immediately
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
