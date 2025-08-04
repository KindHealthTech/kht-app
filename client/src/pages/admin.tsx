import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Heart, 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  User, 
  Calendar, 
  GraduationCap, 
  FileText, 
  Clock, 
  Eye,
  Shield,
  DollarSign,
  Plus,
  Edit,
  Trash2,
  Database,
  Users,
  MessageSquare,
  CreditCard,
  BarChart3,
  UserPlus
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { TherapistProfile, type User as UserType, type ChatSession as ChatSessionType, type Message as MessageType, type BillingSession as BillingSessionType, type SessionAnalytics as SessionAnalyticsType } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Admin() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedApplication, setSelectedApplication] = useState<TherapistProfile | null>(null);
  const [showApplicationDetails, setShowApplicationDetails] = useState(false);
  const [activeTab, setActiveTab] = useState("therapist-applications");
  const [showCreateUserDialog, setShowCreateUserDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);

  // Redirect to home if not authenticated or not admin
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  // Fetch data for different tabs
  const { data: applications, isLoading: applicationsLoading, error } = useQuery({
    queryKey: ["/api/admin/therapist-applications"],
    retry: false,
    enabled: isAuthenticated && activeTab === "therapist-applications",
  });

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    retry: false,
    enabled: isAuthenticated && activeTab === "users",
  });

  const { data: chatSessions, isLoading: sessionsLoading } = useQuery({
    queryKey: ["/api/admin/chat-sessions"],
    retry: false,
    enabled: isAuthenticated && activeTab === "sessions",
  });

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ["/api/admin/messages"],
    retry: false,
    enabled: isAuthenticated && activeTab === "messages",
  });

  const { data: billing, isLoading: billingLoading } = useQuery({
    queryKey: ["/api/admin/billing"],
    retry: false,
    enabled: isAuthenticated && activeTab === "billing",
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/admin/analytics"],
    retry: false,
    enabled: isAuthenticated && activeTab === "analytics",
  });

  // Handle unauthorized error
  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Access Denied",
        description: "You don't have admin access to view this page.",
        variant: "destructive",
      });
      setTimeout(() => {
        setLocation("/");
      }, 1000);
    }
  }, [error, toast, setLocation]);

  // Update application status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "approved" | "rejected" }) => {
      return apiRequest("PUT", `/api/admin/therapist-applications/${id}/status`, { status });
    },
    onSuccess: (_, { status }) => {
      toast({
        title: status === "approved" ? "Application Approved" : "Application Rejected",
        description: `The therapist application has been ${status}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/therapist-applications"] });
      setSelectedApplication(null);
      setShowApplicationDetails(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update application status. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleViewApplication = (application: TherapistProfile) => {
    setSelectedApplication(application);
    setShowApplicationDetails(true);
  };

  const handleApproveApplication = (application: TherapistProfile) => {
    updateStatusMutation.mutate({ id: application.id, status: "approved" });
  };

  const handleRejectApplication = (application: TherapistProfile) => {
    updateStatusMutation.mutate({ id: application.id, status: "rejected" });
  };

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async (userData: any) => {
      return apiRequest("POST", "/api/admin/users", userData);
    },
    onSuccess: () => {
      toast({
        title: "User Created",
        description: "New user has been successfully created.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setShowCreateUserDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create user. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: async ({ type, id }: { type: string; id: string }) => {
      return apiRequest("DELETE", `/api/admin/${type}/${id}`);
    },
    onSuccess: (_, { type }) => {
      toast({
        title: "Item Deleted",
        description: "Item has been successfully deleted.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/${type}`] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete item. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update item mutation
  const updateItemMutation = useMutation({
    mutationFn: async ({ type, id, data }: { type: string; id: string; data: any }) => {
      return apiRequest("PUT", `/api/admin/${type}/${id}`, data);
    },
    onSuccess: (_, { type }) => {
      toast({
        title: "Item Updated",
        description: "Item has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/${type}`] });
      setShowEditDialog(false);
      setEditingItem(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update item. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getAvailabilityText = (availability: any) => {
    if (!availability) return "Not specified";
    
    const availableDays = Object.entries(availability)
      .filter(([_, dayInfo]) => (dayInfo as any)?.available)
      .map(([day]) => day.charAt(0).toUpperCase() + day.slice(1, 3));
    
    return availableDays.length > 0 ? availableDays.join(", ") : "No availability set";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-neutral-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-6xl mx-auto bg-white shadow-2xl min-h-screen">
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
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-800">Admin Dashboard</h1>
              <p className="text-xs text-neutral-500">System Management</p>
            </div>
          </div>
          <div className="ml-auto flex items-center space-x-2">
            <Badge variant="secondary">Admin Panel</Badge>
          </div>
        </header>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6 bg-neutral-100 m-4">
            <TabsTrigger value="therapist-applications" className="flex items-center space-x-2">
              <GraduationCap className="w-4 h-4" />
              <span className="hidden sm:inline">Applications</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Users</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="flex items-center space-x-2">
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Sessions</span>
            </TabsTrigger>
            <TabsTrigger value="messages" className="flex items-center space-x-2">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Messages</span>
            </TabsTrigger>
            <TabsTrigger value="billing" className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4" />
              <span className="hidden sm:inline">Billing</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center space-x-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
          </TabsList>

          {/* Therapist Applications Tab */}
          <TabsContent value="therapist-applications" className="m-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Therapist Applications</CardTitle>
                    <CardDescription>Review and manage therapist applications</CardDescription>
                  </div>
                  <Badge variant="secondary">{applications?.length || 0} Pending</Badge>
                </div>
              </CardHeader>
              <CardContent>
                {applicationsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-neutral-600">Loading applications...</p>
                  </div>
                ) : error && isUnauthorizedError(error as Error) ? (
                  <div className="text-center py-12">
                    <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-neutral-800 mb-2">Access Denied</h3>
                    <p className="text-neutral-600">You don't have permission to access this admin panel.</p>
                  </div>
                ) : !applications || applications.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-neutral-800 mb-2">No Pending Applications</h3>
                    <p className="text-neutral-600">All therapist applications have been reviewed.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {applications.map((application: TherapistProfile) => (
                <div key={application.id} className="bg-neutral-50 border border-neutral-200 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-neutral-800">{application.name}</h3>
                          <p className="text-sm text-neutral-600">{application.email}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <h4 className="font-medium text-neutral-800 mb-2 flex items-center">
                            <GraduationCap className="w-4 h-4 mr-2" />
                            Education & Credentials
                          </h4>
                          <div className="text-sm text-neutral-600 space-y-1">
                            <p><strong>Degree:</strong> {application.degree || "Not specified"}</p>
                            <p><strong>University:</strong> {application.university || "Not specified"}</p>
                            <p><strong>Graduation:</strong> {application.graduationYear || "Not specified"}</p>
                            <p><strong>License:</strong> {application.licenseNumber || "Not specified"} ({application.licenseState || "N/A"})</p>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium text-neutral-800 mb-2 flex items-center">
                            <Clock className="w-4 h-4 mr-2" />
                            Experience & Practice
                          </h4>
                          <div className="text-sm text-neutral-600 space-y-1">
                            <p><strong>Experience:</strong> {application.yearsOfExperience || "Not specified"}</p>
                            <p><strong>Currently Practicing:</strong> {application.currentlyPracticing || "Not specified"}</p>
                            <p><strong>Previous Role:</strong> {application.previousRole || "Not specified"}</p>
                            <p><strong>Availability:</strong> {getAvailabilityText(application.availability)}</p>
                          </div>
                        </div>
                      </div>

                      {application.specialty && (
                        <div className="mb-4">
                          <h4 className="font-medium text-neutral-800 mb-2">Specializations</h4>
                          <p className="text-sm text-neutral-600">{application.specialty}</p>
                        </div>
                      )}

                      {application.approaches && (
                        <div className="mb-4">
                          <h4 className="font-medium text-neutral-800 mb-2">Therapeutic Approaches</h4>
                          <p className="text-sm text-neutral-600">{application.approaches}</p>
                        </div>
                      )}

                      {application.bio && (
                        <div className="mb-4">
                          <h4 className="font-medium text-neutral-800 mb-2">Professional Bio</h4>
                          <p className="text-sm text-neutral-600">{application.bio}</p>
                        </div>
                      )}

                      {application.motivation && (
                        <div className="mb-4">
                          <h4 className="font-medium text-neutral-800 mb-2">Motivation for Joining</h4>
                          <p className="text-sm text-neutral-600">{application.motivation}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs text-neutral-500">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-3 h-3" />
                          <span>Applied: {formatDate(application.createdAt)}</span>
                        </div>
                        <Badge 
                          variant={application.status === "pending_review" ? "secondary" : "default"}
                        >
                          {application.status?.replace("_", " ")}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex flex-col space-y-2 ml-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewApplication(application)}
                        className="border-blue-200 text-blue-600 hover:bg-blue-50"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View Details
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleApproveApplication(application)}
                        disabled={updateStatusMutation.isPending}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRejectApplication(application)}
                        disabled={updateStatusMutation.isPending}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Users Tab */}
      <TabsContent value="users" className="m-4">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Create, edit, and manage user accounts</CardDescription>
              </div>
              <Button onClick={() => setShowCreateUserDialog(true)} className="flex items-center space-x-2">
                <UserPlus className="w-4 h-4" />
                <span>Create User</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-neutral-600">Loading users...</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.map((user: UserType) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.firstName} {user.lastName}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                          {user.role || 'user'}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(user.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setEditingItem({ type: 'users', data: user });
                              setShowEditDialog(true);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => deleteItemMutation.mutate({ type: 'users', id: user.id })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Chat Sessions Tab */}
      <TabsContent value="sessions" className="m-4">
        <Card>
          <CardHeader>
            <CardTitle>Chat Sessions</CardTitle>
            <CardDescription>Monitor and manage chat sessions</CardDescription>
          </CardHeader>
          <CardContent>
            {sessionsLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-neutral-600">Loading sessions...</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Therapist Active</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {chatSessions?.map((session: ChatSessionType) => (
                    <TableRow key={session.id}>
                      <TableCell className="font-medium">{session.title}</TableCell>
                      <TableCell>{session.userId}</TableCell>
                      <TableCell>
                        <Badge variant={session.isTherapistActive === 'active' ? 'default' : 'secondary'}>
                          {session.isTherapistActive || 'inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(session.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setEditingItem({ type: 'chat-sessions', data: session });
                              setShowEditDialog(true);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => deleteItemMutation.mutate({ type: 'chat-sessions', id: session.id })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Messages Tab */}
      <TabsContent value="messages" className="m-4">
        <Card>
          <CardHeader>
            <CardTitle>Message Management</CardTitle>
            <CardDescription>View and manage chat messages</CardDescription>
          </CardHeader>
          <CardContent>
            {messagesLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-neutral-600">Loading messages...</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Content</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Session</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {messages?.map((message: MessageType) => (
                    <TableRow key={message.id}>
                      <TableCell className="max-w-xs">
                        <div className="truncate">{message.content}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          message.role === 'therapist' ? 'default' : 
                          message.role === 'assistant' ? 'secondary' : 'outline'
                        }>
                          {message.role}
                        </Badge>
                      </TableCell>
                      <TableCell>{message.sessionId.slice(0, 8)}...</TableCell>
                      <TableCell>{formatDate(message.createdAt)}</TableCell>
                      <TableCell>
                        <Button 
                          size="sm" 
                          variant="destructive"
                          onClick={() => deleteItemMutation.mutate({ type: 'messages', id: message.id })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Billing Tab */}
      <TabsContent value="billing" className="m-4">
        <Card>
          <CardHeader>
            <CardTitle>Billing Management</CardTitle>
            <CardDescription>Monitor billing sessions and payments</CardDescription>
          </CardHeader>
          <CardContent>
            {billingLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-neutral-600">Loading billing data...</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Therapist</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead>Payout</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {billing?.map((session: BillingSessionType) => (
                    <TableRow key={session.id}>
                      <TableCell>{session.sessionId.slice(0, 8)}...</TableCell>
                      <TableCell>{session.therapistUserId || 'N/A'}</TableCell>
                      <TableCell>{session.duration || 'N/A'} min</TableCell>
                      <TableCell>${session.therapistRate}</TableCell>
                      <TableCell>${session.calculatedPayout}</TableCell>
                      <TableCell>
                        <Badge variant={
                          session.status === 'completed' ? 'default' : 
                          session.status === 'active' ? 'secondary' : 'outline'
                        }>
                          {session.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setEditingItem({ type: 'billing', data: session });
                            setShowEditDialog(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Analytics Tab */}
      <TabsContent value="analytics" className="m-4">
        <Card>
          <CardHeader>
            <CardTitle>Session Analytics</CardTitle>
            <CardDescription>View session analytics and outcomes</CardDescription>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-neutral-600">Loading analytics...</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Satisfaction</TableHead>
                    <TableHead>AI Quality</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Emergency</TableHead>
                    <TableHead>Follow-up</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analytics?.map((analytic: SessionAnalyticsType) => (
                    <TableRow key={analytic.id}>
                      <TableCell>{analytic.sessionId.slice(0, 8)}...</TableCell>
                      <TableCell>{analytic.userSatisfactionScore || 'N/A'}/5</TableCell>
                      <TableCell>{analytic.aiResponseQuality || 'N/A'}/5</TableCell>
                      <TableCell>
                        <Badge variant={
                          analytic.sessionOutcome === 'resolved' ? 'default' : 
                          analytic.sessionOutcome === 'ongoing' ? 'secondary' : 'outline'
                        }>
                          {analytic.sessionOutcome || 'N/A'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={analytic.emergencyDetected ? 'destructive' : 'secondary'}>
                          {analytic.emergencyDetected ? 'Yes' : 'No'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={analytic.followUpRequired ? 'default' : 'secondary'}>
                          {analytic.followUpRequired ? 'Required' : 'No'}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(analytic.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>

        {/* Create User Dialog */}
        <Dialog open={showCreateUserDialog} onOpenChange={setShowCreateUserDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5" />
                <span>Create New User</span>
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target as HTMLFormElement);
              const userData = {
                email: formData.get('email'),
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                role: formData.get('role'),
              };
              createUserMutation.mutate(userData);
            }}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input name="email" type="email" required />
                </div>
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input name="firstName" required />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input name="lastName" required />
                </div>
                <div>
                  <Label htmlFor="role">Role</Label>
                  <Select name="role" defaultValue="user">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="therapist">Therapist</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setShowCreateUserDialog(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createUserMutation.isPending}>
                    {createUserMutation.isPending ? 'Creating...' : 'Create User'}
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Application Details Dialog */}
        <Dialog open={showApplicationDetails} onOpenChange={setShowApplicationDetails}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <Shield className="w-5 h-5" />
                <span>Therapist Application Details</span>
              </DialogTitle>
            </DialogHeader>
            
            {selectedApplication && (
              <div className="space-y-6">
                {/* Personal Information */}
                <div>
                  <h3 className="font-semibold text-lg mb-3 flex items-center">
                    <User className="w-5 h-5 mr-2" />
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <strong>Name:</strong> {selectedApplication.name}
                    </div>
                    <div>
                      <strong>Email:</strong> {selectedApplication.email}
                    </div>
                    <div>
                      <strong>Phone:</strong> {selectedApplication.phone || "Not provided"}
                    </div>
                    <div>
                      <strong>Address:</strong> {selectedApplication.address || "Not provided"}
                    </div>
                  </div>
                </div>

                {/* Professional Information */}
                <div>
                  <h3 className="font-semibold text-lg mb-3 flex items-center">
                    <FileText className="w-5 h-5 mr-2" />
                    Professional Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <strong>License Number:</strong> {selectedApplication.licenseNumber || "Not provided"}
                    </div>
                    <div>
                      <strong>Specialty:</strong> {selectedApplication.specialty || "Not specified"}
                    </div>
                    <div>
                      <strong>Hourly Rate:</strong> ${selectedApplication.hourlyRate || "Not set"}
                    </div>
                    <div>
                      <strong>Weekly Hours:</strong> {selectedApplication.weeklyHours || "Not specified"}
                    </div>
                  </div>
                </div>

                {/* Professional Bio */}
                {selectedApplication.bio && (
                  <div>
                    <h3 className="font-semibold text-lg mb-3">Professional Bio</h3>
                    <p className="text-sm text-neutral-700 bg-neutral-50 p-3 rounded-lg">
                      {selectedApplication.bio}
                    </p>
                  </div>
                )}

                {/* Banking & Tax Information */}
                <div>
                  <h3 className="font-semibold text-lg mb-3 flex items-center">
                    <DollarSign className="w-5 h-5 mr-2" />
                    Financial Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <strong>Tax ID:</strong> {selectedApplication.taxId || "Not provided"}
                    </div>
                    <div>
                      <strong>Banking Info:</strong> {selectedApplication.bankingInfo ? "Provided" : "Not provided"}
                    </div>
                  </div>
                </div>

                {/* Application Status */}
                <div>
                  <h3 className="font-semibold text-lg mb-3">Application Status</h3>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                      {selectedApplication.applicationStatus || "pending_review"}
                    </Badge>
                    <span className="text-sm text-neutral-600">
                      Applied on {formatDate(selectedApplication.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <Button
                    onClick={() => handleRejectApplication(selectedApplication)}
                    variant="outline"
                    disabled={updateStatusMutation.isPending}
                    className="border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject Application
                  </Button>
                  <Button
                    onClick={() => handleApproveApplication(selectedApplication)}
                    disabled={updateStatusMutation.isPending}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve Application
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}