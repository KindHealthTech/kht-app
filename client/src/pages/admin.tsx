import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  DollarSign
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { TherapistProfile } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Admin() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedApplication, setSelectedApplication] = useState<TherapistProfile | null>(null);
  const [showApplicationDetails, setShowApplicationDetails] = useState(false);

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

  // Fetch pending therapist applications
  const { data: applications, isLoading: applicationsLoading, error } = useQuery({
    queryKey: ["/api/admin/therapist-applications"],
    retry: false,
    enabled: isAuthenticated,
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

  if (isLoading || applicationsLoading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-neutral-600">Loading applications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-4xl mx-auto bg-white shadow-2xl min-h-screen">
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
              <h1 className="text-lg font-semibold text-neutral-800">Super Admin</h1>
              <p className="text-xs text-neutral-500">Therapist Applications</p>
            </div>
          </div>
          <div className="ml-auto">
            <Badge variant="secondary">{applications?.length || 0} Pending</Badge>
          </div>
        </header>

        {/* Content */}
        <div className="p-4">
          {error && isUnauthorizedError(error as Error) ? (
            <div className="text-center py-12">
              <X className="w-16 h-16 text-red-400 mx-auto mb-4" />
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
        </div>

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