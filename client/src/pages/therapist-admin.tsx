import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Heart, 
  ArrowLeft, 
  DollarSign, 
  Users, 
  Clock, 
  MessageSquare, 
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Eye,
  Activity,
  User,
  Save,
  Calendar,
  CreditCard,
  Settings,
  HourglassIcon,
  XCircle
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { isUnauthorizedError } from "@/lib/authUtils";

interface SessionData {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  isTherapistActive: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  billing: {
    id: string;
    startTime: string;
    duration: string;
    messageCount: string;
    calculatedPayout: string;
    status: string;
  } | null;
  analytics: {
    userSatisfactionScore: string;
    emergencyDetected: boolean;
    sessionOutcome: string;
  } | null;
}

interface BillingSummary {
  totalSessions: number;
  totalPayout: number;
  totalDuration: number;
  activeSessions: number;
  completedSessions: number;
}

export default function TherapistAdmin() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedSession, setSelectedSession] = useState<SessionData | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    hourlyRate: "75.00",
    weeklyHours: "40",
    bio: "",
    specializations: "",
    address: "",
    taxId: "",
    licenseNumber: "",
  });
  const [scheduleForm, setScheduleForm] = useState({
    monday: { start: "09:00", end: "17:00", available: true },
    tuesday: { start: "09:00", end: "17:00", available: true },
    wednesday: { start: "09:00", end: "17:00", available: true },
    thursday: { start: "09:00", end: "17:00", available: true },
    friday: { start: "09:00", end: "17:00", available: true },
    saturday: { start: "09:00", end: "17:00", available: false },
    sunday: { start: "09:00", end: "17:00", available: false },
  });
  const [bankingForm, setBankingForm] = useState({
    accountNumber: "",
    routingNumber: "",
    bankName: "",
    accountHolderName: "",
    accountType: "checking",
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Please log in to access therapist admin panel.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  // Fetch active sessions
  const { data: sessions, isLoading: sessionsLoading, error: sessionsError } = useQuery({
    queryKey: ["/api/therapist/admin/sessions"],
    retry: false,
    enabled: isAuthenticated,
  });

  // Fetch billing summary
  const { data: billingSummary, isLoading: billingLoading } = useQuery({
    queryKey: ["/api/therapist/admin/billing-summary"],
    retry: false,
    enabled: isAuthenticated,
  });

  // Fetch therapist profile
  const { data: therapistProfile, isLoading: profileLoading } = useQuery({
    queryKey: ["/api/therapist/profile"],
    retry: false,
    enabled: isAuthenticated,
  });

  // Fetch session messages when a session is selected
  const { data: sessionMessages } = useQuery({
    queryKey: ["/api/therapist/admin/session", selectedSession?.id, "messages"],
    retry: false,
    enabled: !!selectedSession?.id,
  });

  // Handle unauthorized errors
  useEffect(() => {
    if (sessionsError && isUnauthorizedError(sessionsError as Error)) {
      toast({
        title: "Access Denied",
        description: "You don't have therapist access.",
        variant: "destructive",
      });
      setTimeout(() => {
        setLocation("/");
      }, 1000);
    }
  }, [sessionsError, toast, setLocation]);

  // Load profile data into form
  useEffect(() => {
    if (therapistProfile) {
      setProfileForm({
        name: therapistProfile.name || "",
        email: therapistProfile.email || "",
        phone: therapistProfile.phone || "",
        hourlyRate: therapistProfile.hourlyRate || "75.00",
        weeklyHours: therapistProfile.weeklyHours || "40",
        bio: therapistProfile.bio || "",
        specializations: therapistProfile.specialty || "",
        address: therapistProfile.address || "",
        taxId: therapistProfile.taxId || "",
        licenseNumber: therapistProfile.licenseNumber || "",
      });

      if (therapistProfile.preferredSchedule) {
        try {
          setScheduleForm(JSON.parse(therapistProfile.preferredSchedule));
        } catch (e) {
          // Keep default schedule if parsing fails
        }
      }

      if (therapistProfile.bankingInfo) {
        try {
          setBankingForm(JSON.parse(therapistProfile.bankingInfo));
        } catch (e) {
          // Keep default banking form if parsing fails
        }
      }
    }
  }, [therapistProfile]);

  // Mutations for updating profile data
  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("PUT", "/api/therapist/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapist/profile"] });
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "Please log in again.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Update Failed",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateScheduleMutation = useMutation({
    mutationFn: async (schedule: any) => {
      return apiRequest("PUT", "/api/therapist/schedule", { schedule });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapist/profile"] });
      toast({
        title: "Schedule Updated",
        description: "Your schedule preferences have been saved.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "Please log in again.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Update Failed",
        description: "Failed to update schedule. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateBankingMutation = useMutation({
    mutationFn: async (bankingInfo: any) => {
      return apiRequest("PUT", "/api/therapist/banking", { bankingInfo });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapist/profile"] });
      toast({
        title: "Banking Info Updated",
        description: "Your banking information has been saved securely.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "Please log in again.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Update Failed",
        description: "Failed to update banking information. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleProfileSave = () => {
    updateProfileMutation.mutate(profileForm);
  };

  const handleScheduleSave = () => {
    updateScheduleMutation.mutate(scheduleForm);
  };

  const handleBankingSave = () => {
    updateBankingMutation.mutate(bankingForm);
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num || 0);
  };

  const formatDuration = (minutes: string | number) => {
    const mins = typeof minutes === 'string' ? parseInt(minutes) : minutes;
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return hours > 0 ? `${hours}h ${remainingMins}m` : `${mins}m`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getSessionStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "completed": return "bg-blue-100 text-blue-800";
      case "billed": return "bg-purple-100 text-purple-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading || sessionsLoading || billingLoading || profileLoading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-neutral-600">Loading therapist dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-7xl mx-auto bg-white shadow-2xl min-h-screen">
        {/* Header */}
        <header className="bg-white border-b border-neutral-200 px-4 py-3 flex items-center space-x-3 sticky top-0 z-10">
          <Link href="/">
            <Button
              variant="ghost"
              size="sm"
              className="p-2 text-neutral-500 hover:text-primary"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-800">Therapist Dashboard</h1>
              <p className="text-xs text-neutral-500">Session Management & Billing</p>
            </div>
          </div>
          <div className="ml-auto flex items-center space-x-2">
            <Badge variant="secondary">
              {billingSummary?.activeSessions || 0} Active
            </Badge>
            <Badge variant="outline">
              {formatCurrency(billingSummary?.totalPayout || 0)} Earned
            </Badge>
          </div>
        </header>

        {/* Content */}
        <div className="p-6">
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="sessions">Active Sessions</TabsTrigger>
              <TabsTrigger value="billing">Billing</TabsTrigger>
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{billingSummary?.totalSessions || 0}</div>
                    <p className="text-xs text-muted-foreground">
                      {billingSummary?.activeSessions || 0} currently active
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {formatCurrency(billingSummary?.totalPayout || 0)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      From {billingSummary?.completedSessions || 0} completed sessions
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {formatDuration(billingSummary?.totalDuration || 0)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Billable time this month
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Avg Rate</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">$75/hr</div>
                    <p className="text-xs text-muted-foreground">
                      Standard therapeutic rate
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Sessions */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Sessions</CardTitle>
                  <CardDescription>Your most recent therapy sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  {!sessions || sessions.length === 0 ? (
                    <div className="text-center py-8">
                      <Users className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                      <h3 className="font-medium text-neutral-800 mb-2">No Active Sessions</h3>
                      <p className="text-neutral-600 text-sm">You don't have any active therapy sessions at the moment.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sessions.slice(0, 5).map((session: SessionData) => (
                        <div key={session.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
                              <MessageSquare className="w-4 h-4 text-white" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">
                                {session.user?.firstName} {session.user?.lastName}
                              </p>
                              <p className="text-xs text-neutral-500">
                                Started {formatDate(session.createdAt)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {session.analytics?.emergencyDetected && (
                              <AlertTriangle className="w-4 h-4 text-red-500" />
                            )}
                            <Badge className={getSessionStatusColor(session.billing?.status || "active")}>
                              {session.billing?.status || "active"}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedSession(session)}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Sessions Tab */}
            <TabsContent value="sessions" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Active Sessions</CardTitle>
                  <CardDescription>Manage your current therapy sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  {!sessions || sessions.length === 0 ? (
                    <div className="text-center py-12">
                      <Activity className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-neutral-800 mb-2">No Active Sessions</h3>
                      <p className="text-neutral-600">You don't have any active therapy sessions.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {sessions.map((session: SessionData) => (
                        <div key={session.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
                                  <MessageSquare className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                  <h3 className="font-semibold text-neutral-800">
                                    {session.user?.firstName} {session.user?.lastName}
                                  </h3>
                                  <p className="text-sm text-neutral-600">{session.user?.email}</p>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                <div>
                                  <h4 className="font-medium text-neutral-800 mb-1">Session Info</h4>
                                  <div className="text-sm text-neutral-600 space-y-1">
                                    <p><strong>Started:</strong> {formatDate(session.createdAt)}</p>
                                    <p><strong>Duration:</strong> {session.billing?.duration ? formatDuration(session.billing.duration) : "0m"}</p>
                                    <p><strong>Messages:</strong> {session.billing?.messageCount || 0}</p>
                                  </div>
                                </div>

                                <div>
                                  <h4 className="font-medium text-neutral-800 mb-1">Billing</h4>
                                  <div className="text-sm text-neutral-600 space-y-1">
                                    <p><strong>Status:</strong> {session.billing?.status || "active"}</p>
                                    <p><strong>Expected Payout:</strong> {formatCurrency(session.billing?.calculatedPayout || 0)}</p>
                                    <p><strong>Rate:</strong> $75/hr</p>
                                  </div>
                                </div>

                                <div>
                                  <h4 className="font-medium text-neutral-800 mb-1">Analytics</h4>
                                  <div className="text-sm text-neutral-600 space-y-1">
                                    <p><strong>Satisfaction:</strong> {session.analytics?.userSatisfactionScore || "N/A"}/5</p>
                                    <p><strong>Outcome:</strong> {session.analytics?.sessionOutcome || "ongoing"}</p>
                                    {session.analytics?.emergencyDetected && (
                                      <div className="flex items-center text-red-600">
                                        <AlertTriangle className="w-3 h-3 mr-1" />
                                        Emergency detected
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-xs text-neutral-500">
                                <span>Last updated: {formatDate(session.updatedAt)}</span>
                                <Badge className={getSessionStatusColor(session.billing?.status || "active")}>
                                  {session.billing?.status || "active"}
                                </Badge>
                              </div>
                            </div>

                            <div className="flex flex-col space-y-2 ml-4">
                              <Button
                                size="sm"
                                onClick={() => setSelectedSession(session)}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View Details
                              </Button>
                              <Link href={`/therapist-chat/${session.id}`}>
                                <Button size="sm" variant="outline">
                                  <MessageSquare className="w-4 h-4 mr-1" />
                                  Join Chat
                                </Button>
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Billing Tab */}
            <TabsContent value="billing" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Billing Summary</CardTitle>
                  <CardDescription>Your earnings and billing information</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold mb-3">This Month</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Total Sessions:</span>
                          <span className="font-medium">{billingSummary?.totalSessions || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Completed Sessions:</span>
                          <span className="font-medium">{billingSummary?.completedSessions || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Hours:</span>
                          <span className="font-medium">{formatDuration(billingSummary?.totalDuration || 0)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                          <span>Total Earnings:</span>
                          <span>{formatCurrency(billingSummary?.totalPayout || 0)}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-3">Rate Information</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Hourly Rate:</span>
                          <span className="font-medium">$75.00</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Platform Fee:</span>
                          <span className="font-medium">10%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Net Rate:</span>
                          <span className="font-medium">$67.50</span>
                        </div>
                        <div className="flex justify-between text-sm text-neutral-600 pt-2 border-t">
                          <span>Next Payout:</span>
                          <span>Weekly on Fridays</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-6">
              
              {/* Application Status Banner */}
              {therapistProfile?.applicationStatus === "pending_review" && (
                <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <HourglassIcon className="w-5 h-5 text-orange-600 animate-pulse" />
                      <div>
                        <h3 className="font-semibold text-orange-900 dark:text-orange-100">Application Under Review</h3>
                        <p className="text-sm text-orange-700 dark:text-orange-200">
                          Your therapist application is currently being reviewed. We'll reach out if we need any additional information.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {therapistProfile?.applicationStatus === "approved" && (
                <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <div>
                        <h3 className="font-semibold text-green-900 dark:text-green-100">Application Approved</h3>
                        <p className="text-sm text-green-700 dark:text-green-200">
                          Congratulations! Your therapist application has been approved. You can now start taking sessions.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {therapistProfile?.applicationStatus === "rejected" && (
                <Card className="border-red-200 bg-red-50 dark:bg-red-950/20">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <XCircle className="w-5 h-5 text-red-600" />
                      <div>
                        <h3 className="font-semibold text-red-900 dark:text-red-100">Application Needs Review</h3>
                        <p className="text-sm text-red-700 dark:text-red-200">
                          Your application requires some updates. Please review your information and resubmit.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Personal Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <User className="w-5 h-5 mr-2" />
                      Personal Information
                    </CardTitle>
                    <CardDescription>Update your basic profile information</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Your full name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          type="email"
                          value={profileForm.email}
                          onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                          placeholder="your.email@example.com"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input
                          id="phone"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                          placeholder="+1 (555) 123-4567"
                        />
                      </div>
                      <div>
                        <Label htmlFor="taxId">Tax ID (SSN/EIN)</Label>
                        <Input
                          id="taxId"
                          value={profileForm.taxId}
                          onChange={(e) => setProfileForm(prev => ({ ...prev, taxId: e.target.value }))}
                          placeholder="XXX-XX-XXXX"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="address">Address</Label>
                      <Textarea
                        id="address"
                        value={profileForm.address}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, address: e.target.value }))}
                        placeholder="Your address"
                        rows={2}
                      />
                    </div>

                    <div>
                      <Label htmlFor="bio">Professional Bio</Label>
                      <Textarea
                        id="bio"
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                        placeholder="Tell patients about your background and approach..."
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="specializations">Specializations</Label>
                      <Textarea
                        id="specializations"
                        value={profileForm.specializations}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, specializations: e.target.value }))}
                        placeholder="List your areas of expertise..."
                        rows={2}
                      />
                    </div>

                    <div>
                      <Label htmlFor="licenseNumber">License Number (Required for Approval)</Label>
                      <Input
                        id="licenseNumber"
                        value={profileForm.licenseNumber || ""}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, licenseNumber: e.target.value }))}
                        placeholder="Enter your professional license number"
                      />
                      <p className="text-xs text-neutral-500 mt-1">
                        Providing your license number will submit your application for review
                      </p>
                    </div>

                    <Button 
                      onClick={handleProfileSave}
                      disabled={updateProfileMutation.isPending}
                      className="w-full"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {updateProfileMutation.isPending ? "Saving..." : "Save Profile"}
                    </Button>
                  </CardContent>
                </Card>

                {/* Rate & Schedule Settings */}
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <DollarSign className="w-5 h-5 mr-2" />
                        Rate & Hours
                      </CardTitle>
                      <CardDescription>Configure your billing preferences</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
                          <Input
                            id="hourlyRate"
                            type="number"
                            step="0.01"
                            value={profileForm.hourlyRate}
                            onChange={(e) => setProfileForm(prev => ({ ...prev, hourlyRate: e.target.value }))}
                            placeholder="75.00"
                          />
                        </div>
                        <div>
                          <Label htmlFor="weeklyHours">Weekly Hours</Label>
                          <Input
                            id="weeklyHours"
                            type="number"
                            value={profileForm.weeklyHours}
                            onChange={(e) => setProfileForm(prev => ({ ...prev, weeklyHours: e.target.value }))}
                            placeholder="40"
                          />
                        </div>
                      </div>

                      <Button 
                        onClick={handleProfileSave}
                        disabled={updateProfileMutation.isPending}
                        variant="outline"
                        className="w-full"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        Update Rate & Hours
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Calendar className="w-5 h-5 mr-2" />
                        Schedule Preferences
                      </CardTitle>
                      <CardDescription>Set your availability for sessions</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {Object.entries(scheduleForm).map(([day, schedule]) => (
                        <div key={day} className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={schedule.available}
                              onChange={(e) => setScheduleForm(prev => ({
                                ...prev,
                                [day]: { ...schedule, available: e.target.checked }
                              }))}
                              className="w-4 h-4"
                            />
                            <span className="w-20 text-sm font-medium capitalize">{day}</span>
                          </div>
                          {schedule.available && (
                            <>
                              <Input
                                type="time"
                                value={schedule.start}
                                onChange={(e) => setScheduleForm(prev => ({
                                  ...prev,
                                  [day]: { ...schedule, start: e.target.value }
                                }))}
                                className="w-24"
                              />
                              <span className="text-neutral-500">to</span>
                              <Input
                                type="time"
                                value={schedule.end}
                                onChange={(e) => setScheduleForm(prev => ({
                                  ...prev,
                                  [day]: { ...schedule, end: e.target.value }
                                }))}
                                className="w-24"
                              />
                            </>
                          )}
                        </div>
                      ))}

                      <Button 
                        onClick={handleScheduleSave}
                        disabled={updateScheduleMutation.isPending}
                        variant="outline"
                        className="w-full"
                      >
                        <Calendar className="w-4 h-4 mr-2" />
                        {updateScheduleMutation.isPending ? "Saving..." : "Save Schedule"}
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Banking Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="w-5 h-5 mr-2" />
                    Banking Information
                  </CardTitle>
                  <CardDescription>Secure banking details for payments (encrypted)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <Label htmlFor="accountHolderName">Account Holder Name</Label>
                      <Input
                        id="accountHolderName"
                        value={bankingForm.accountHolderName}
                        onChange={(e) => setBankingForm(prev => ({ ...prev, accountHolderName: e.target.value }))}
                        placeholder="Full name on account"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bankName">Bank Name</Label>
                      <Input
                        id="bankName"
                        value={bankingForm.bankName}
                        onChange={(e) => setBankingForm(prev => ({ ...prev, bankName: e.target.value }))}
                        placeholder="Your bank name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="accountNumber">Account Number</Label>
                      <Input
                        id="accountNumber"
                        type="password"
                        value={bankingForm.accountNumber}
                        onChange={(e) => setBankingForm(prev => ({ ...prev, accountNumber: e.target.value }))}
                        placeholder="••••••••••••"
                      />
                    </div>
                    <div>
                      <Label htmlFor="routingNumber">Routing Number</Label>
                      <Input
                        id="routingNumber"
                        value={bankingForm.routingNumber}
                        onChange={(e) => setBankingForm(prev => ({ ...prev, routingNumber: e.target.value }))}
                        placeholder="9-digit routing number"
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <Label htmlFor="accountType">Account Type</Label>
                    <select
                      id="accountType"
                      value={bankingForm.accountType}
                      onChange={(e) => setBankingForm(prev => ({ ...prev, accountType: e.target.value }))}
                      className="w-full p-2 border rounded-md"
                    >
                      <option value="checking">Checking</option>
                      <option value="savings">Savings</option>
                    </select>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-md mb-4">
                    <p className="text-sm text-yellow-800">
                      <strong>Security Notice:</strong> All banking information is encrypted and stored securely. 
                      This information is only used for processing your therapy session payments.
                    </p>
                  </div>

                  <Button 
                    onClick={handleBankingSave}
                    disabled={updateBankingMutation.isPending}
                    className="w-full"
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    {updateBankingMutation.isPending ? "Saving..." : "Save Banking Information"}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Performance Analytics</CardTitle>
                  <CardDescription>Insights into your therapy sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <TrendingUp className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-neutral-800 mb-2">Analytics Coming Soon</h3>
                    <p className="text-neutral-600">Detailed performance metrics and insights will be available here.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Session Detail Modal */}
      {selectedSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Session Details</h2>
                <Button variant="ghost" onClick={() => setSelectedSession(null)}>
                  ×
                </Button>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-medium mb-2">Patient Info</h3>
                    <p><strong>Name:</strong> {selectedSession.user?.firstName} {selectedSession.user?.lastName}</p>
                    <p><strong>Email:</strong> {selectedSession.user?.email}</p>
                  </div>
                  <div>
                    <h3 className="font-medium mb-2">Session Info</h3>
                    <p><strong>Started:</strong> {formatDate(selectedSession.createdAt)}</p>
                    <p><strong>Duration:</strong> {selectedSession.billing?.duration ? formatDuration(selectedSession.billing.duration) : "0m"}</p>
                    <p><strong>Expected Payout:</strong> {formatCurrency(selectedSession.billing?.calculatedPayout || 0)}</p>
                  </div>
                </div>

                {sessionMessages && (
                  <div>
                    <h3 className="font-medium mb-2">Conversation History</h3>
                    <div className="max-h-60 overflow-y-auto border rounded-lg p-3 space-y-2">
                      {sessionMessages.map((message: any) => (
                        <div key={message.id} className={`p-2 rounded ${
                          message.role === 'user' ? 'bg-blue-50' : 
                          message.role === 'therapist' ? 'bg-green-50' : 'bg-gray-50'
                        }`}>
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-medium text-sm capitalize">{message.role}</span>
                            <span className="text-xs text-neutral-500">{formatDate(message.createdAt)}</span>
                          </div>
                          <p className="text-sm">{message.content}</p>
                          {message.tokensUsed && (
                            <p className="text-xs text-neutral-500 mt-1">Tokens: {message.tokensUsed}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}