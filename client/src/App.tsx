import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { ThemeProvider } from "@/contexts/ThemeContext";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Register from "@/pages/register";
import Login from "@/pages/login";
import Chat from "@/pages/chat";
import History from "@/pages/history";
import Profile from "@/pages/profile";
import TherapistJoin from "@/pages/therapist-join";
import TherapistChat from "@/pages/therapist-chat";
import TherapistOnboarding from "@/pages/therapist-onboarding";
import Admin from "@/pages/admin";
import TherapistAdmin from "@/pages/therapist-admin";
import MoodTracking from "@/pages/mood";
import Journal from "@/pages/journal";
import Habits from "@/pages/habits";
import Breathing from "@/pages/breathing";
import Resources from "@/pages/resources";
import Payments from "@/pages/payments";
import TherapistPaymentSettings from "@/pages/therapist-payment-settings";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route path="/register" component={Register} />
          <Route path="/login" component={Login} />
        </>
      ) : (
        <>
          <Route path="/" component={Chat} />
          <Route path="/chat/:sessionId?" component={Chat} />
          <Route path="/history" component={History} />
          <Route path="/profile" component={Profile} />
          <Route path="/mood" component={MoodTracking} />
          <Route path="/journal" component={Journal} />
          <Route path="/habits" component={Habits} />
          <Route path="/breathing" component={Breathing} />
          <Route path="/resources" component={Resources} />
          <Route path="/payments" component={Payments} />
          <Route path="/therapist-onboarding" component={TherapistOnboarding} />
        </>
      )}
      <Route path="/admin" component={Admin} />
      <Route path="/therapist-admin" component={TherapistAdmin} />
      <Route path="/therapist-payment-settings" component={TherapistPaymentSettings} />
      <Route path="/join/:token" component={TherapistJoin} />
      <Route path="/therapist-chat/:sessionId" component={TherapistChat} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
