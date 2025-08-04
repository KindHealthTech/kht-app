import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { User, Settings, Heart, Save, ArrowLeft, Briefcase } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";

export default function Profile() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // User profile form state
  const [profileData, setProfileData] = useState({
    firstName: (user as any)?.firstName || "",
    lastName: (user as any)?.lastName || "",
    bio: "",
    preferences: "",
  });

  // Therapist profile form state
  const [therapistData, setTherapistData] = useState({
    name: "",
    email: "",
    licenseNumber: "",
    specialty: "",
    bio: "",
    availability: {
      monday: { available: false, startTime: "09:00", endTime: "17:00" },
      tuesday: { available: false, startTime: "09:00", endTime: "17:00" },
      wednesday: { available: false, startTime: "09:00", endTime: "17:00" },
      thursday: { available: false, startTime: "09:00", endTime: "17:00" },
      friday: { available: false, startTime: "09:00", endTime: "17:00" },
      saturday: { available: false, startTime: "09:00", endTime: "17:00" },
      sunday: { available: false, startTime: "09:00", endTime: "17:00" },
    },
  });

  // Fetch user profile
  const { data: userProfile } = useQuery({
    queryKey: ["/api/profile"],
    enabled: !!user,
  });

  // Fetch therapist profile
  const { data: therapistProfile } = useQuery({
    queryKey: ["/api/therapist/profile"],
    enabled: !!user,
  });

  // Check if therapist application is pending
  const isTherapistApplicationPending = therapistProfile?.applicationStatus === "pending_review";

  // Update form data when profiles load
  useEffect(() => {
    if (userProfile) {
      setProfileData(prev => ({
        ...prev,
        bio: userProfile.bio || "",
        preferences: userProfile.preferences || "",
      }));
    }
  }, [userProfile]);

  useEffect(() => {
    if (therapistProfile) {
      setTherapistData(prev => ({
        ...prev,
        name: therapistProfile.name || "",
        email: therapistProfile.email || "",
        licenseNumber: therapistProfile.licenseNumber || "",
        specialty: therapistProfile.specialty || "",
        bio: therapistProfile.bio || "",
        availability: therapistProfile.availability || prev.availability,
      }));
    }
  }, [therapistProfile]);

  // Profile update mutation
  const profileMutation = useMutation({
    mutationFn: async (data: any) => {
      // Update user info first
      await apiRequest("PUT", "/api/auth/user", {
        firstName: data.firstName,
        lastName: data.lastName,
      });
      
      // Then update profile
      return apiRequest("PUT", "/api/profile", {
        bio: data.bio,
        preferences: data.preferences,
      });
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Therapist profile update mutation
  const therapistMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("PUT", "/api/therapist/profile", data);
    },
    onSuccess: () => {
      toast({
        title: "Therapist profile updated",
        description: "Your therapist profile has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/therapist/profile"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update therapist profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    profileMutation.mutate(profileData);
  };

  const handleTherapistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    therapistMutation.mutate(therapistData);
  };

  const handleAvailabilityToggle = (day: string, field: string, value: any) => {
    setTherapistData(prev => ({
      ...prev,
      availability: {
        ...prev.availability,
        [day]: {
          ...prev.availability[day as keyof typeof prev.availability],
          [field]: value,
        },
      },
    }));
  };

  if (authLoading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-neutral-600">Loading...</p>
        </div>
      </div>
    );
  }

  const dayNames = {
    monday: "Monday",
    tuesday: "Tuesday", 
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
  };

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-sm mx-auto bg-white shadow-2xl min-h-screen">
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
              <h1 className="text-lg font-semibold text-neutral-800">Profile Settings</h1>
              <p className="text-xs text-neutral-500">Manage your account</p>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="px-4 py-4 space-y-4">
          {/* Profile Header */}
          <div className="bg-gradient-to-r from-primary to-secondary p-4 rounded-lg text-white">
            <div className="flex items-center space-x-3">
              <Avatar className="w-12 h-12 border-2 border-white">
                <AvatarImage 
                  src={(user as any)?.profileImageUrl || ""} 
                  alt={(user as any)?.firstName || "User"} 
                />
                <AvatarFallback className="bg-white text-primary font-bold">
                  {((user as any)?.firstName?.[0] || "U") + ((user as any)?.lastName?.[0] || "")}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="font-bold">{(user as any)?.firstName} {(user as any)?.lastName}</h2>
                <p className="text-white/90 text-sm">{(user as any)?.email}</p>
                <Badge variant="secondary" className="mt-1 bg-white/20 text-white border-white/30 text-xs">
                  <Heart className="w-3 h-3 mr-1" />
                  Kind Health Member
                </Badge>
              </div>
            </div>
          </div>

          {/* Profile Tabs */}
          <Tabs defaultValue="personal" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="personal" className="flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span>Personal</span>
              </TabsTrigger>
              <TabsTrigger value="therapist" className="flex items-center space-x-2">
                <Settings className="w-4 h-4" />
                <span>Therapist</span>
              </TabsTrigger>
            </TabsList>

            {/* Personal Profile Tab */}
            <TabsContent value="personal" className="space-y-4 mt-4">
              {/* Become a Therapist CTA */}
              <div className="bg-gradient-to-r from-secondary/10 to-primary/10 p-4 rounded-lg border border-secondary/20">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-secondary to-primary rounded-full flex items-center justify-center">
                    <Briefcase className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-800">Make a Living</h3>
                    <p className="text-sm text-neutral-600">Start earning as a therapist on Kind Health</p>
                  </div>
                </div>
                {isTherapistApplicationPending ? (
                  <Button 
                    disabled 
                    className="w-full bg-orange-400 text-white cursor-not-allowed opacity-70"
                  >
                    <Briefcase className="w-4 h-4 mr-2" />
                    Application Under Review
                  </Button>
                ) : (
                  <Link href="/therapist-onboarding">
                    <Button className="w-full bg-gradient-to-r from-secondary to-primary hover:opacity-90 text-white">
                      <Briefcase className="w-4 h-4 mr-2" />
                      Become a Therapist
                    </Button>
                  </Link>
                )}
              </div>

              <div>
                <h3 className="font-semibold text-neutral-800 mb-3">Personal Information</h3>
                <form onSubmit={handleProfileSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={profileData.firstName}
                        onChange={(e) => setProfileData({...profileData, firstName: e.target.value})}
                        placeholder="Enter first name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={profileData.lastName}
                        onChange={(e) => setProfileData({...profileData, lastName: e.target.value})}
                        placeholder="Enter last name"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={profileData.bio}
                      onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
                      placeholder="Tell us about yourself..."
                      rows={3}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="preferences">Mental Health Preferences</Label>
                    <Textarea
                      id="preferences"
                      value={profileData.preferences}
                      onChange={(e) => setProfileData({...profileData, preferences: e.target.value})}
                      placeholder="Any specific preferences for your mental health journey..."
                      rows={3}
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-primary hover:bg-primary/90"
                    disabled={profileMutation.isPending}
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {profileMutation.isPending ? "Saving..." : "Save Profile"}
                  </Button>
                </form>
              </div>
            </TabsContent>

            {/* Therapist Settings Tab */}
            <TabsContent value="therapist" className="space-y-4 mt-4">
              <div>
                <h3 className="font-semibold text-neutral-800 mb-3">Professional Details</h3>
                <form onSubmit={handleTherapistSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="therapistName">Full Name</Label>
                    <Input
                      id="therapistName"
                      value={therapistData.name}
                      onChange={(e) => setTherapistData({...therapistData, name: e.target.value})}
                      placeholder="Your professional name"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="therapistEmail">Professional Email</Label>
                    <Input
                      id="therapistEmail"
                      type="email"
                      value={therapistData.email}
                      onChange={(e) => setTherapistData({...therapistData, email: e.target.value})}
                      placeholder="your.name@clinic.com"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="licenseNumber">License Number</Label>
                    <Input
                      id="licenseNumber"
                      value={therapistData.licenseNumber}
                      onChange={(e) => setTherapistData({...therapistData, licenseNumber: e.target.value})}
                      placeholder="Your license number"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="specialty">Specialty</Label>
                    <Input
                      id="specialty"
                      value={therapistData.specialty}
                      onChange={(e) => setTherapistData({...therapistData, specialty: e.target.value})}
                      placeholder="e.g., Anxiety, Depression, PTSD"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="therapistBio">Professional Bio</Label>
                    <Textarea
                      id="therapistBio"
                      value={therapistData.bio}
                      onChange={(e) => setTherapistData({...therapistData, bio: e.target.value})}
                      placeholder="Brief description of your approach and experience..."
                      rows={3}
                    />
                  </div>

                  <div>
                    <h4 className="font-medium text-neutral-800 mb-2">Weekly Availability</h4>
                    <div className="space-y-2">
                      {Object.entries(dayNames).map(([day, displayName]) => (
                        <div key={day} className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={therapistData.availability[day as keyof typeof therapistData.availability].available}
                              onChange={(e) => handleAvailabilityToggle(day, 'available', e.target.checked)}
                              className="rounded"
                            />
                            <span className="text-sm font-medium">{displayName}</span>
                          </div>
                          {therapistData.availability[day as keyof typeof therapistData.availability].available && (
                            <div className="flex items-center space-x-2">
                              <Input
                                type="time"
                                value={therapistData.availability[day as keyof typeof therapistData.availability].startTime}
                                onChange={(e) => handleAvailabilityToggle(day, 'startTime', e.target.value)}
                                className="w-20 h-8 text-xs"
                              />
                              <span className="text-xs text-neutral-500">to</span>
                              <Input
                                type="time"
                                value={therapistData.availability[day as keyof typeof therapistData.availability].endTime}
                                onChange={(e) => handleAvailabilityToggle(day, 'endTime', e.target.value)}
                                className="w-20 h-8 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-secondary hover:bg-secondary/90"
                    disabled={therapistMutation.isPending}
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {therapistMutation.isPending ? "Saving..." : "Save Therapist Profile"}
                  </Button>
                </form>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}