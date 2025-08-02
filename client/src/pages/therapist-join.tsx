import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Heart, UserCheck, AlertCircle, Loader2 } from "lucide-react";

const therapistRegistrationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  credentials: z.string().min(10, "Please provide your professional credentials"),
});

type TherapistRegistrationForm = z.infer<typeof therapistRegistrationSchema>;

export default function TherapistJoin() {
  const { token } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState<'verify' | 'register' | 'joining'>('verify');

  const form = useForm<TherapistRegistrationForm>({
    resolver: zodResolver(therapistRegistrationSchema),
    defaultValues: {
      name: "",
      email: "",
      credentials: "",
    },
  });

  // Validate invite token
  const { data: inviteData, isLoading, error } = useQuery({
    queryKey: ["/api/join", token],
    enabled: !!token,
    retry: false,
  });

  // Register and join session mutation
  const joinMutation = useMutation({
    mutationFn: async (formData: TherapistRegistrationForm) => {
      const response = await fetch(`/api/join/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        throw new Error("Failed to join session");
      }
      return response.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("therapist_session", JSON.stringify({
        sessionId: data.sessionId,
        therapistName: form.getValues("name"),
        token,
      }));
      setLocation(`/therapist-chat/${data.sessionId}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to join session. Please try again.",
        variant: "destructive",
      });
      setStep('register');
    },
  });

  useEffect(() => {
    if (inviteData && !error) {
      setStep('register');
    }
  }, [inviteData, error]);

  const handleSubmit = (data: TherapistRegistrationForm) => {
    setStep('joining');
    joinMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary mb-4" />
            <p className="text-neutral-600">Verifying invitation...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !inviteData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <CardTitle className="text-xl text-neutral-800">
              Invalid Invitation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-neutral-600 text-center mb-4">
              This invitation link is invalid or has expired. Please contact the patient for a new invitation.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 'joining') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-secondary mb-4" />
            <p className="text-neutral-600">Joining session...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-secondary to-accent rounded-full flex items-center justify-center mx-auto mb-4">
            <UserCheck className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl text-neutral-800">
            Join Therapy Session
          </CardTitle>
          <p className="text-neutral-600 mt-2">
            Please provide your professional information to join this session
          </p>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="p-3 bg-neutral-50 rounded-lg border">
            <p className="text-xs text-neutral-500 mb-1">Session:</p>
            <p className="font-medium text-neutral-800">{(inviteData as any)?.title || "Chat Session"}</p>
            <p className="text-xs text-neutral-500 mt-1">Patient: Anonymous</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Dr. Jane Smith" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Professional Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="doctor@clinic.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="credentials"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Credentials & License</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Licensed Clinical Social Worker (LCSW), License #12345, 8 years experience in cognitive behavioral therapy..."
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-secondary to-accent hover:from-secondary/90 hover:to-accent/90"
                disabled={joinMutation.isPending}
              >
                {joinMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Joining Session...
                  </>
                ) : (
                  "Join Session"
                )}
              </Button>
            </form>
          </Form>

          <div className="text-xs text-neutral-500 text-center mt-4">
            By joining, you agree to maintain patient confidentiality and follow professional standards.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}