import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { User, Settings, Heart, Calendar, Clock, Save, ArrowLeft } from "lucide-react";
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

  // Update user profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: typeof profileData) => {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update profile");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update therapist profile mutation
  const updateTherapistMutation = useMutation({
    mutationFn: async (data: typeof therapistData) => {
      const response = await fetch("/api/therapist/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update therapist profile");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Therapist profile updated",
        description: "Your therapist profile has been successfully updated.",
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
    updateProfileMutation.mutate(profileData);
  };

  const handleTherapistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateTherapistMutation.mutate(therapistData);
  };

  const handleAvailabilityChange = (day: string, field: string, value: string | boolean) => {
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
          <p className="text-neutral-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-neutral-600">Please log in to view your profile.</p>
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
        <div className="px-4 py-4">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden mx-2">
          {/* Profile Header */}
          <div className="bg-gradient-to-r from-primary to-secondary p-6 text-white">
            <div className="flex items-center space-x-4">
              <Avatar className="w-20 h-20 border-4 border-white">
                <AvatarImage src={(user as any)?.profileImageUrl || ""} alt={(user as any)?.firstName || "User"} />
                <AvatarFallback className="bg-white text-primary text-xl font-semibold">
                  {((user as any)?.firstName?.[0] || "U") + ((user as any)?.lastName?.[0] || "")}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold">
                  {(user as any)?.firstName} {(user as any)?.lastName}
                </h1>
                <p className="text-primary-foreground/80">{(user as any)?.email}</p>
                <Badge variant="secondary" className="mt-2">
                  <Heart className="w-3 h-3 mr-1" />
                  Kind Health Member
                </Badge>
              </div>
            </div>
          </div>

          {/* Profile Tabs */}
          <div className="p-6">
            <Tabs defaultValue="personal" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="personal" className="flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <span>Personal Profile</span>
                </TabsTrigger>
                <TabsTrigger value="therapist" className="flex items-center space-x-2">
                  <Settings className="w-4 h-4" />
                  <span>Therapist Settings</span>
                </TabsTrigger>
              </TabsList>

              {/* Personal Profile Tab */}
              <TabsContent value="personal" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Personal Information</CardTitle>
                    <CardDescription>
                      Update your personal details and preferences
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleProfileSubmit} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="firstName">First Name</Label>
                          <Input
                            id="firstName"
                            value={profileData.firstName}
                            onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="lastName">Last Name</Label>
                          <Input
                            id="lastName"
                            value={profileData.lastName}
                            onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="bio">Bio</Label>
                        <Textarea
                          id="bio"
                          placeholder="Tell us about yourself..."
                          value={profileData.bio}
                          onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="preferences">Mental Health Preferences</Label>
                        <Textarea
                          id="preferences"
                          placeholder="Any specific preferences for your mental health journey..."
                          value={profileData.preferences}
                          onChange={(e) => setProfileData(prev => ({ ...prev, preferences: e.target.value }))}
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                        className="w-full"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Therapist Settings Tab */}
              <TabsContent value="therapist" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Therapist Profile</CardTitle>
                    <CardDescription>
                      Set up your professional therapist profile and availability
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleTherapistSubmit} className="space-y-6">
                      {/* Professional Details */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Professional Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="therapistName">Professional Name</Label>
                            <Input
                              id="therapistName"
                              value={therapistData.name}
                              onChange={(e) => setTherapistData(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="Dr. Jane Smith"
                            />
                          </div>
                          <div>
                            <Label htmlFor="therapistEmail">Professional Email</Label>
                            <Input
                              id="therapistEmail"
                              type="email"
                              value={therapistData.email}
                              onChange={(e) => setTherapistData(prev => ({ ...prev, email: e.target.value }))}
                              placeholder="jane.smith@clinic.com"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="licenseNumber">License Number</Label>
                            <Input
                              id="licenseNumber"
                              value={therapistData.licenseNumber}
                              onChange={(e) => setTherapistData(prev => ({ ...prev, licenseNumber: e.target.value }))}
                              placeholder="PSY12345"
                            />
                          </div>
                          <div>
                            <Label htmlFor="specialty">Specialty</Label>
                            <Input
                              id="specialty"
                              value={therapistData.specialty}
                              onChange={(e) => setTherapistData(prev => ({ ...prev, specialty: e.target.value }))}
                              placeholder="Anxiety, Depression, PTSD"
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="therapistBio">Professional Bio</Label>
                          <Textarea
                            id="therapistBio"
                            placeholder="Describe your experience and approach to therapy..."
                            value={therapistData.bio}
                            onChange={(e) => setTherapistData(prev => ({ ...prev, bio: e.target.value }))}
                          />
                        </div>
                      </div>

                      {/* Availability Settings */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold flex items-center">
                          <Calendar className="w-5 h-5 mr-2" />
                          Availability Schedule
                        </h3>
                        <div className="space-y-3">
                          {Object.entries(dayNames).map(([day, dayName]) => (
                            <div key={day} className="flex items-center space-x-4 p-3 border rounded-lg">
                              <div className="flex items-center space-x-2 w-24">
                                <input
                                  type="checkbox"
                                  id={`${day}-available`}
                                  checked={therapistData.availability[day as keyof typeof therapistData.availability].available}
                                  onChange={(e) => handleAvailabilityChange(day, 'available', e.target.checked)}
                                  className="rounded"
                                />
                                <Label htmlFor={`${day}-available`} className="text-sm font-medium">
                                  {dayName}
                                </Label>
                              </div>
                              
                              {therapistData.availability[day as keyof typeof therapistData.availability].available && (
                                <div className="flex items-center space-x-2 flex-1">
                                  <Clock className="w-4 h-4 text-neutral-500" />
                                  <Input
                                    type="time"
                                    value={therapistData.availability[day as keyof typeof therapistData.availability].startTime}
                                    onChange={(e) => handleAvailabilityChange(day, 'startTime', e.target.value)}
                                    className="w-24"
                                  />
                                  <span className="text-neutral-500">to</span>
                                  <Input
                                    type="time"
                                    value={therapistData.availability[day as keyof typeof therapistData.availability].endTime}
                                    onChange={(e) => handleAvailabilityChange(day, 'endTime', e.target.value)}
                                    className="w-24"
                                  />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <Button
                        type="submit"
                        disabled={updateTherapistMutation.isPending}
                        className="w-full"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {updateTherapistMutation.isPending ? "Saving..." : "Save Therapist Profile"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}