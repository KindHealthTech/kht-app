import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Shield, Image as ImageIcon, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TherapistMessageInputProps {
  onSendMessage: (content: string, imageFile?: File) => void;
  disabled?: boolean;
  therapistName: string;
}

const professionalPrompts = [
  "How are you feeling about that?",
  "Can you tell me more?",
  "That sounds challenging",
  "What would help you right now?",
];

export default function TherapistMessageInput({ 
  onSendMessage, 
  disabled,
  therapistName 
}: TherapistMessageInputProps) {
  const [message, setMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSend = () => {
    if ((message.trim() || selectedImage) && !disabled) {
      onSendMessage(message.trim(), selectedImage || undefined);
      setMessage("");
      clearImage();
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 5MB",
          variant: "destructive",
        });
        return;
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid file type",
          description: "Please select an image file",
          variant: "destructive",
        });
        return;
      }

      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePrompt = (prompt: string) => {
    setMessage(prompt);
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
      {/* Professional indicator */}
      <div className="flex items-center space-x-2 mb-2 text-xs text-neutral-500">
        <Shield className="w-3 h-3" />
        <span>Professional Mode - Dr. {therapistName}</span>
      </div>
      
      {/* Image Preview */}
      {imagePreview && (
        <div className="mb-3 relative inline-block">
          <img 
            src={imagePreview} 
            alt="Selected image" 
            className="max-h-32 max-w-48 rounded-lg border border-neutral-200 object-cover"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={clearImage}
            className="absolute -top-2 -right-2 p-1 bg-white border border-neutral-200 rounded-full shadow-sm hover:bg-neutral-50"
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      )}
      
      <div className="flex items-end space-x-3">
        <div className="flex-1">
          <div className="relative">
            <Textarea
              ref={textareaRef}
              placeholder="Type your professional response..."
              className="w-full bg-neutral-50 border border-neutral-200 rounded-2xl px-4 py-3 pr-12 resize-none focus:outline-none focus:ring-2 focus:ring-secondary/50 focus:border-secondary transition-all duration-200 text-sm leading-relaxed min-h-[48px]"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              rows={1}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="absolute right-2 bottom-2 p-2 text-neutral-400 hover:text-secondary transition-colors"
              disabled={disabled}
            >
              <ImageIcon className="w-4 h-4" />
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>
        </div>
        <Button
          onClick={handleSend}
          disabled={(!message.trim() && !selectedImage) || disabled}
          className="bg-secondary text-white p-3 rounded-2xl hover:bg-secondary/90 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {/* Professional Prompts */}
      <div className="flex space-x-2 mt-3 overflow-x-auto">
        {professionalPrompts.map((prompt) => (
          <Button
            key={prompt}
            variant="ghost"
            size="sm"
            onClick={() => handlePrompt(prompt)}
            disabled={disabled}
            className="flex-shrink-0 bg-secondary/10 text-secondary px-3 py-1.5 rounded-full text-xs hover:bg-secondary/20 transition-colors"
          >
            {prompt}
          </Button>
        ))}
      </div>
    </div>
  );
}