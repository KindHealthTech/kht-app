import { Heart } from "lucide-react";

export default function TypingIndicator() {
  return (
    <div className="flex items-start space-x-3 typing-indicator">
      <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center flex-shrink-0">
        <Heart className="w-3 h-3 text-white" />
      </div>
      <div className="flex-1">
        <div className="bg-neutral-50 rounded-2xl rounded-tl-sm px-4 py-3 max-w-xs shadow-sm">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce"></div>
            <div 
              className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" 
              style={{ animationDelay: "0.1s" }}
            ></div>
            <div 
              className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" 
              style={{ animationDelay: "0.2s" }}
            ></div>
          </div>
        </div>
        <p className="text-xs text-neutral-400 mt-1 ml-2">AI Therapist is typing...</p>
      </div>
    </div>
  );
}
