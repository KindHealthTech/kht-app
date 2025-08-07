import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle, Shield, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function Landing() {
  const [, setLocation] = useLocation();
  
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-sm mx-auto bg-white dark:bg-gray-900 shadow-2xl min-h-screen">
        {/* Header */}
        <div className="px-6 py-8 text-center relative">
          <div className="absolute top-4 right-4">
            <ThemeToggle />
          </div>
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-800 mb-2">Kind Health</h1>
          <p className="text-neutral-600">Your AI therapy companion, available anytime</p>
        </div>

        {/* Features */}
        <div className="px-6 mb-8 space-y-4">
          <Card className="border-neutral-200">
            <CardContent className="p-4 flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-neutral-800">AI-Powered Support</h3>
                <p className="text-sm text-neutral-600">Compassionate conversations when you need them</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-neutral-200">
            <CardContent className="p-4 flex items-center space-x-3">
              <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center">
                <Clock className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <h3 className="font-medium text-neutral-800">24/7 Availability</h3>
                <p className="text-sm text-neutral-600">Support available whenever you need it</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-neutral-200">
            <CardContent className="p-4 flex items-center space-x-3">
              <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                <Shield className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h3 className="font-medium text-neutral-800">Private & Secure</h3>
                <p className="text-sm text-neutral-600">Your conversations are safe and confidential</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="px-6 py-8">
          <div className="space-y-3">
            <Button 
              onClick={handleLogin}
              className="w-full bg-primary hover:bg-primary/90 text-white py-3 text-lg rounded-2xl"
            >
              Sign In with Replit
            </Button>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Button 
                  variant="outline"
                  onClick={() => setLocation("/register")}
                  className="border-2 border-primary text-primary hover:bg-primary hover:text-white py-3 text-base rounded-2xl"
                >
                  Create Account
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setLocation("/login")}
                  className="border-2 border-secondary text-secondary hover:bg-secondary hover:text-white py-3 text-base rounded-2xl"
                >
                  Sign In
                </Button>
              </div>
            </div>
          </div>
          
          <p className="text-xs text-neutral-500 text-center mt-4">
            By continuing, you agree to our terms of service and privacy policy.
            This is not a replacement for professional mental health care.
          </p>
        </div>

        {/* Emergency Notice */}
        <div className="px-6 py-4 bg-red-50 border-t border-red-100">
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
