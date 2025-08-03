import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { Heart, ArrowLeft, ArrowRight, Check, GraduationCap, Briefcase, Clock, FileText } from "lucide-react";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";

interface OnboardingData {
  // Step 1: Basic Info
  fullName: string;
  professionalEmail: string;
  
  // Step 2: Experience
  yearsOfExperience: string;
  currentlyPracticing: string;
  previousRole: string;
  
  // Step 3: Education & Credentials
  degree: string;
  university: string;
  graduationYear: string;
  licenseNumber: string;
  licenseState: string;
  
  // Step 4: Specializations
  specializations: string[];
  approaches: string[];
  clientTypes: string[];
  
  // Step 5: Availability
  availability: {
    monday: { available: boolean; startTime: string; endTime: string };
    tuesday: { available: boolean; startTime: string; endTime: string };
    wednesday: { available: boolean; startTime: string; endTime: string };
    thursday: { available: boolean; startTime: string; endTime: string };
    friday: { available: boolean; startTime: string; endTime: string };
    saturday: { available: boolean; startTime: string; endTime: string };
    sunday: { available: boolean; startTime: string; endTime: string };
  };
  
  // Step 6: Bio & Final Details
  bio: string;
  motivation: string;
}

export default function TherapistOnboarding() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 6;
  
  const [formData, setFormData] = useState<OnboardingData>({
    fullName: `${(user as any)?.firstName || ""} ${(user as any)?.lastName || ""}`.trim(),
    professionalEmail: (user as any)?.email || "",
    yearsOfExperience: "",
    currentlyPracticing: "",
    previousRole: "",
    degree: "",
    university: "",
    graduationYear: "",
    licenseNumber: "",
    licenseState: "",
    specializations: [],
    approaches: [],
    clientTypes: [],
    availability: {
      monday: { available: false, startTime: "09:00", endTime: "17:00" },
      tuesday: { available: false, startTime: "09:00", endTime: "17:00" },
      wednesday: { available: false, startTime: "09:00", endTime: "17:00" },
      thursday: { available: false, startTime: "09:00", endTime: "17:00" },
      friday: { available: false, startTime: "09:00", endTime: "17:00" },
      saturday: { available: false, startTime: "09:00", endTime: "17:00" },
      sunday: { available: false, startTime: "09:00", endTime: "17:00" },
    },
    bio: "",
    motivation: "",
  });

  const submitOnboarding = useMutation({
    mutationFn: async (data: OnboardingData) => {
      const therapistProfile = {
        name: data.fullName,
        email: data.professionalEmail,
        licenseNumber: data.licenseNumber,
        licenseState: data.licenseState,
        specialty: data.specializations.join(", "),
        approaches: data.approaches.join(", "),
        clientTypes: data.clientTypes.join(", "),
        degree: data.degree,
        university: data.university,
        graduationYear: data.graduationYear,
        yearsOfExperience: data.yearsOfExperience,
        currentlyPracticing: data.currentlyPracticing,
        previousRole: data.previousRole,
        bio: data.bio,
        motivation: data.motivation,
        availability: data.availability,
        status: "pending_review", // Therapist applications need review
      };
      
      return apiRequest("PUT", "/api/therapist/profile", therapistProfile);
    },
    onSuccess: () => {
      toast({
        title: "Application Submitted!",
        description: "Your therapist application has been submitted for review. We'll contact you soon!",
      });
      setLocation("/profile");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      submitOnboarding.mutate(formData);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSpecializationToggle = (specialization: string) => {
    setFormData(prev => ({
      ...prev,
      specializations: prev.specializations.includes(specialization)
        ? prev.specializations.filter(s => s !== specialization)
        : [...prev.specializations, specialization]
    }));
  };

  const handleApproachToggle = (approach: string) => {
    setFormData(prev => ({
      ...prev,
      approaches: prev.approaches.includes(approach)
        ? prev.approaches.filter(a => a !== approach)
        : [...prev.approaches, approach]
    }));
  };

  const handleClientTypeToggle = (clientType: string) => {
    setFormData(prev => ({
      ...prev,
      clientTypes: prev.clientTypes.includes(clientType)
        ? prev.clientTypes.filter(c => c !== clientType)
        : [...prev.clientTypes, clientType]
    }));
  };

  const handleAvailabilityToggle = (day: string, field: string, value: any) => {
    setFormData(prev => ({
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

  const specializations = [
    "Anxiety Disorders", "Depression", "PTSD/Trauma", "Relationship Issues", 
    "Family Therapy", "Addiction/Substance Abuse", "Eating Disorders", 
    "ADHD", "Autism Spectrum", "Grief & Loss", "Stress Management", 
    "Life Transitions", "Career Counseling", "LGBTQ+ Issues"
  ];

  const approaches = [
    "Cognitive Behavioral Therapy (CBT)", "Dialectical Behavior Therapy (DBT)",
    "Psychodynamic Therapy", "Humanistic/Person-Centered", "Mindfulness-Based",
    "Solution-Focused", "Acceptance & Commitment Therapy (ACT)", 
    "Eye Movement Desensitization (EMDR)", "Family Systems", "Narrative Therapy"
  ];

  const clientTypes = [
    "Adults (18+)", "Adolescents (13-17)", "Children (5-12)", 
    "Couples", "Families", "Groups", "LGBTQ+", "Veterans",
    "First Responders", "Healthcare Workers"
  ];

  const dayNames = {
    monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday",
    thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday"
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <GraduationCap className="w-12 h-12 text-primary mx-auto mb-3" />
              <h2 className="text-xl font-bold text-neutral-800">Basic Information</h2>
              <p className="text-sm text-neutral-600">Let's start with your basic details</p>
            </div>
            
            <div>
              <Label htmlFor="fullName">Full Professional Name</Label>
              <Input
                id="fullName"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                placeholder="Dr. Jane Smith"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="professionalEmail">Professional Email</Label>
              <Input
                id="professionalEmail"
                type="email"
                value={formData.professionalEmail}
                onChange={(e) => setFormData({...formData, professionalEmail: e.target.value})}
                placeholder="jane.smith@clinic.com"
                required
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Briefcase className="w-12 h-12 text-primary mx-auto mb-3" />
              <h2 className="text-xl font-bold text-neutral-800">Professional Experience</h2>
              <p className="text-sm text-neutral-600">Tell us about your background</p>
            </div>
            
            <div>
              <Label>How long have you been practicing therapy?</Label>
              <RadioGroup 
                value={formData.yearsOfExperience} 
                onValueChange={(value) => setFormData({...formData, yearsOfExperience: value})}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="0-1" id="exp1" />
                  <Label htmlFor="exp1">Less than 1 year</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="1-3" id="exp2" />
                  <Label htmlFor="exp2">1-3 years</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="3-5" id="exp3" />
                  <Label htmlFor="exp3">3-5 years</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="5-10" id="exp4" />
                  <Label htmlFor="exp4">5-10 years</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="10+" id="exp5" />
                  <Label htmlFor="exp5">More than 10 years</Label>
                </div>
              </RadioGroup>
            </div>
            
            <div>
              <Label>Are you currently practicing?</Label>
              <RadioGroup 
                value={formData.currentlyPracticing} 
                onValueChange={(value) => setFormData({...formData, currentlyPracticing: value})}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes-fulltime" id="practice1" />
                  <Label htmlFor="practice1">Yes, full-time</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes-parttime" id="practice2" />
                  <Label htmlFor="practice2">Yes, part-time</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no-recent" id="practice3" />
                  <Label htmlFor="practice3">No, but recently practiced</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no-break" id="practice4" />
                  <Label htmlFor="practice4">No, taking a break</Label>
                </div>
              </RadioGroup>
            </div>
            
            <div>
              <Label htmlFor="previousRole">Previous/Current Role</Label>
              <Input
                id="previousRole"
                value={formData.previousRole}
                onChange={(e) => setFormData({...formData, previousRole: e.target.value})}
                placeholder="e.g., Clinical Therapist at Mental Health Center"
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <FileText className="w-12 h-12 text-primary mx-auto mb-3" />
              <h2 className="text-xl font-bold text-neutral-800">Education & Credentials</h2>
              <p className="text-sm text-neutral-600">Your educational background and licensing</p>
            </div>
            
            <div>
              <Label htmlFor="degree">Degree</Label>
              <Input
                id="degree"
                value={formData.degree}
                onChange={(e) => setFormData({...formData, degree: e.target.value})}
                placeholder="e.g., Master's in Clinical Psychology"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="university">University/Institution</Label>
              <Input
                id="university"
                value={formData.university}
                onChange={(e) => setFormData({...formData, university: e.target.value})}
                placeholder="e.g., Stanford University"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="graduationYear">Graduation Year</Label>
              <Input
                id="graduationYear"
                value={formData.graduationYear}
                onChange={(e) => setFormData({...formData, graduationYear: e.target.value})}
                placeholder="e.g., 2018"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="licenseNumber">License Number</Label>
              <Input
                id="licenseNumber"
                value={formData.licenseNumber}
                onChange={(e) => setFormData({...formData, licenseNumber: e.target.value})}
                placeholder="Your professional license number"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="licenseState">License State/Country</Label>
              <Input
                id="licenseState"
                value={formData.licenseState}
                onChange={(e) => setFormData({...formData, licenseState: e.target.value})}
                placeholder="e.g., California, USA"
                required
              />
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <Heart className="w-12 h-12 text-primary mx-auto mb-3" />
              <h2 className="text-xl font-bold text-neutral-800">Your Specializations</h2>
              <p className="text-sm text-neutral-600">What areas do you specialize in?</p>
            </div>
            
            <div>
              <Label className="text-base font-medium">Specializations (select all that apply)</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {specializations.map((spec) => (
                  <div key={spec} className="flex items-center space-x-2">
                    <Checkbox
                      id={spec}
                      checked={formData.specializations.includes(spec)}
                      onCheckedChange={() => handleSpecializationToggle(spec)}
                    />
                    <Label htmlFor={spec} className="text-sm">{spec}</Label>
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <Label className="text-base font-medium">Therapeutic Approaches</Label>
              <div className="grid grid-cols-1 gap-2 mt-2">
                {approaches.map((approach) => (
                  <div key={approach} className="flex items-center space-x-2">
                    <Checkbox
                      id={approach}
                      checked={formData.approaches.includes(approach)}
                      onCheckedChange={() => handleApproachToggle(approach)}
                    />
                    <Label htmlFor={approach} className="text-sm">{approach}</Label>
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <Label className="text-base font-medium">Client Types</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {clientTypes.map((type) => (
                  <div key={type} className="flex items-center space-x-2">
                    <Checkbox
                      id={type}
                      checked={formData.clientTypes.includes(type)}
                      onCheckedChange={() => handleClientTypeToggle(type)}
                    />
                    <Label htmlFor={type} className="text-sm">{type}</Label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Clock className="w-12 h-12 text-primary mx-auto mb-3" />
              <h2 className="text-xl font-bold text-neutral-800">Availability</h2>
              <p className="text-sm text-neutral-600">When are you available for sessions?</p>
            </div>
            
            <div className="space-y-3">
              {Object.entries(dayNames).map(([day, displayName]) => (
                <div key={day} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.availability[day as keyof typeof formData.availability].available}
                      onCheckedChange={(checked) => handleAvailabilityToggle(day, 'available', checked)}
                    />
                    <span className="font-medium">{displayName}</span>
                  </div>
                  {formData.availability[day as keyof typeof formData.availability].available && (
                    <div className="flex items-center space-x-2">
                      <Input
                        type="time"
                        value={formData.availability[day as keyof typeof formData.availability].startTime}
                        onChange={(e) => handleAvailabilityToggle(day, 'startTime', e.target.value)}
                        className="w-24 h-8 text-sm"
                      />
                      <span className="text-sm text-neutral-500">to</span>
                      <Input
                        type="time"
                        value={formData.availability[day as keyof typeof formData.availability].endTime}
                        onChange={(e) => handleAvailabilityToggle(day, 'endTime', e.target.value)}
                        className="w-24 h-8 text-sm"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Check className="w-12 h-12 text-primary mx-auto mb-3" />
              <h2 className="text-xl font-bold text-neutral-800">Final Details</h2>
              <p className="text-sm text-neutral-600">Tell us about yourself and your motivation</p>
            </div>
            
            <div>
              <Label htmlFor="bio">Professional Bio</Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => setFormData({...formData, bio: e.target.value})}
                placeholder="Brief description of your approach, experience, and what makes you unique as a therapist..."
                rows={4}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="motivation">Why do you want to join Kind Health?</Label>
              <Textarea
                id="motivation"
                value={formData.motivation}
                onChange={(e) => setFormData({...formData, motivation: e.target.value})}
                placeholder="Share your motivation for joining our platform and helping people through digital therapy..."
                rows={4}
                required
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return formData.fullName.trim() && formData.professionalEmail.trim();
      case 2:
        return formData.yearsOfExperience && formData.currentlyPracticing;
      case 3:
        return formData.degree.trim() && formData.university.trim() && 
               formData.graduationYear.trim() && formData.licenseNumber.trim() && 
               formData.licenseState.trim();
      case 4:
        return formData.specializations.length > 0 && formData.approaches.length > 0 && 
               formData.clientTypes.length > 0;
      case 5:
        return Object.values(formData.availability).some(day => day.available);
      case 6:
        return formData.bio.trim() && formData.motivation.trim();
      default:
        return true;
    }
  };

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-sm mx-auto bg-white shadow-2xl min-h-screen">
        {/* Header */}
        <header className="bg-white border-b border-neutral-200 px-4 py-3 flex items-center space-x-3 sticky top-0 z-10">
          <Link href="/profile">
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
              <h1 className="text-lg font-semibold text-neutral-800">Become a Therapist</h1>
              <p className="text-xs text-neutral-500">Step {currentStep} of {totalSteps}</p>
            </div>
          </div>
        </header>

        {/* Progress Bar */}
        <div className="px-4 py-2">
          <div className="w-full bg-neutral-200 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-primary to-secondary h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="px-4 py-6">
          {renderStep()}
        </div>

        {/* Navigation */}
        <div className="px-4 py-4 border-t border-neutral-200 flex justify-between bg-white sticky bottom-0">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </Button>
          
          <Button
            onClick={handleNext}
            disabled={!isStepValid() || submitOnboarding.isPending}
            className="flex items-center space-x-2 bg-primary hover:bg-primary/90"
          >
            <span>{currentStep === totalSteps ? (submitOnboarding.isPending ? "Submitting..." : "Submit Application") : "Next"}</span>
            {currentStep < totalSteps && <ArrowRight className="w-4 h-4" />}
            {currentStep === totalSteps && <Check className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}