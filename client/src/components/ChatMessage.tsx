import { Heart } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Message } from "@shared/schema";

interface ChatMessageProps {
  message: Message;
  isFirst?: boolean;
}

export default function ChatMessage({ message, isFirst }: ChatMessageProps) {
  const isUser = message.role === "user";
  const isTherapist = message.role === "therapist";

  return (
    <div className={`flex items-start space-x-3 message-animation ${isUser ? "justify-end" : ""}`}>
      {!isUser && (
        <div className={`w-8 h-8 bg-gradient-to-br ${
          isTherapist ? "from-secondary to-accent" : "from-primary to-secondary"
        } rounded-full flex items-center justify-center flex-shrink-0`}>
          <Heart className="w-3 h-3 text-white" />
        </div>
      )}
      
      <div className={`flex-1 ${isUser ? "flex justify-end" : ""}`}>
        <div
          className={`rounded-2xl px-4 py-3 max-w-xs shadow-sm ${
            isUser
              ? "bg-primary text-white rounded-tr-sm"
              : isTherapist
              ? "bg-secondary/10 text-neutral-700 rounded-tl-sm border border-secondary/20"
              : "bg-neutral-50 text-neutral-700 rounded-tl-sm"
          }`}
        >
          {message.imageData && (
            <div className="mb-2">
              <img 
                src={message.imageData} 
                alt="Shared image" 
                className="max-w-full max-h-48 rounded-lg object-cover"
                loading="lazy"
              />
            </div>
          )}
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
        </div>
        
        {!isUser && (
          <p className="text-xs text-neutral-400 mt-1 ml-2">
            {isTherapist 
              ? `${message.senderName || "Therapist"} • ${formatDistanceToNow(new Date(message.createdAt || Date.now()), { addSuffix: true })}`
              : `AI Therapist • ${formatDistanceToNow(new Date(message.createdAt || Date.now()), { addSuffix: true })}`
            }
          </p>
        )}
      </div>
    </div>
  );
}
