import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserPlus, Copy, Check, Share, ExternalLink } from "lucide-react";

interface InviteTherapistProps {
  sessionId: string;
  onClose: () => void;
}

export default function InviteTherapist({ sessionId, onClose }: InviteTherapistProps) {
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const generateInviteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/chat/sessions/${sessionId}/invite`, {});
      return response.json();
    },
    onSuccess: (data) => {
      setInviteLink(data.inviteLink);
      toast({
        title: "Invite Link Generated",
        description: "Share this link with your therapist to join the conversation",
      });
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
        description: "Failed to generate invite link",
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      toast({
        title: "Link Copied",
        description: "Invite link copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = inviteLink;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      toast({
        title: "Link Copied",
        description: "Invite link copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join my therapy session",
          text: "I'd like to invite you to join my therapy session on Kind Health",
          url: inviteLink,
        });
      } catch (error) {
        // User cancelled sharing or sharing failed
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md border-neutral-200">
        <CardHeader className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-secondary to-primary rounded-full flex items-center justify-center mx-auto mb-3">
            <UserPlus className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-lg text-neutral-800">Invite a Therapist</CardTitle>
          <p className="text-sm text-neutral-600">
            Share a link with a professional therapist to join your conversation
          </p>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {!inviteLink ? (
            <>
              <div className="space-y-2">
                <p className="text-sm text-neutral-600">
                  Generate a secure invite link that allows a therapist to join your chat session.
                </p>
                <ul className="text-xs text-neutral-500 space-y-1">
                  <li>• Link is unique to this conversation</li>
                  <li>• Therapist can join immediately</li>
                  <li>• Your privacy is protected</li>
                </ul>
              </div>
              
              <Button
                onClick={() => generateInviteMutation.mutate()}
                disabled={generateInviteMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90 text-white rounded-2xl"
              >
                {generateInviteMutation.isPending ? "Generating..." : "Generate Invite Link"}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-3">
                <div className="p-3 bg-neutral-50 rounded-lg border">
                  <p className="text-xs text-neutral-500 mb-2">Invite Link:</p>
                  <p className="text-sm text-neutral-700 break-all font-mono">{inviteLink}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={handleCopyLink}
                    variant="outline"
                    className="flex items-center space-x-2"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? "Copied!" : "Copy"}</span>
                  </Button>
                  
                  <Button
                    onClick={handleShare}
                    className="flex items-center space-x-2 bg-secondary hover:bg-secondary/90 text-white"
                  >
                    <Share className="w-4 h-4" />
                    <span>Share</span>
                  </Button>
                </div>
              </div>
              
              <div className="text-center">
                <p className="text-xs text-neutral-500">
                  Send this link to your therapist via text, email, or your preferred method
                </p>
              </div>
            </>
          )}
          
          <Button
            onClick={onClose}
            variant="ghost"
            className="w-full text-neutral-600"
          >
            Close
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}