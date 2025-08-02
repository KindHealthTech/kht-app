import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Paperclip } from "lucide-react";

interface MessageInputProps {
  onSendMessage: (content: string) => void;
  disabled?: boolean;
}

const quickResponses = [
  "I need help with anxiety",
  "Feeling overwhelmed",
  "Need motivation",
  "Having trouble sleeping",
];

export default function MessageInput({ onSendMessage, disabled }: MessageInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleQuickResponse = (response: string) => {
    setMessage(response);
    textareaRef.current?.focus();
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [message]);

  return (
    <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-neutral-200 px-4 py-3">
      <div className="flex items-end space-x-3">
        <div className="flex-1">
          <div className="relative">
            <Textarea
              ref={textareaRef}
              placeholder="Share what's on your mind..."
              className="w-full bg-neutral-50 border border-neutral-200 rounded-2xl px-4 py-3 pr-12 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all duration-200 text-sm leading-relaxed min-h-[48px]"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              rows={1}
            />
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-2 bottom-2 p-2 text-neutral-400 hover:text-primary transition-colors"
              disabled={disabled}
            >
              <Paperclip className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <Button
          onClick={handleSend}
          disabled={!message.trim() || disabled}
          className="bg-primary text-white p-3 rounded-2xl hover:bg-primary/90 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {/* Quick Responses */}
      <div className="flex space-x-2 mt-3 overflow-x-auto">
        {quickResponses.map((response) => (
          <Button
            key={response}
            variant="ghost"
            size="sm"
            onClick={() => handleQuickResponse(response)}
            disabled={disabled}
            className="flex-shrink-0 bg-neutral-100 text-neutral-600 px-3 py-1.5 rounded-full text-xs hover:bg-neutral-200 transition-colors"
          >
            {response}
          </Button>
        ))}
      </div>
    </div>
  );
}
