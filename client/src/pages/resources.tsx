import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type WellnessResource, type UserResourceInteraction } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { BookOpen, Star, Clock, Eye, Filter, ExternalLink, Heart } from "lucide-react";

export default function Resources() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedResource, setSelectedResource] = useState<WellnessResource | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: resources = [], isLoading } = useQuery<WellnessResource[]>({
    queryKey: ["/api/wellness/resources", selectedCategory === "all" ? undefined : selectedCategory],
    queryFn: () => {
      const params = selectedCategory === "all" ? "" : `?category=${selectedCategory}`;
      return apiRequest("GET", `/api/wellness/resources${params}`);
    },
  });

  const { data: interactions = [] } = useQuery<UserResourceInteraction[]>({
    queryKey: ["/api/wellness/interactions"],
  });

  const interactionMutation = useMutation({
    mutationFn: async (data: { resourceId: string; interactionType: string; rating?: string }) => {
      return apiRequest("POST", "/api/wellness/interactions", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wellness/interactions"] });
      toast({
        title: "Success",
        description: "Resource interaction saved",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredResources = resources.filter(resource => {
    const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const categories = [
    { value: "all", label: "All Categories" },
    { value: "anxiety", label: "🧠 Anxiety" },
    { value: "stress", label: "😰 Stress" },
    { value: "mindfulness", label: "🧘 Mindfulness" },
    { value: "sleep", label: "😴 Sleep" },
    { value: "gratitude", label: "🙏 Gratitude" },
    { value: "depression", label: "💙 Depression" },
    { value: "relationships", label: "❤️ Relationships" },
    { value: "self-care", label: "🌱 Self-Care" },
  ];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'advanced': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const getResourceTypeIcon = (type: string) => {
    switch (type) {
      case 'article': return '📄';
      case 'exercise': return '🏃';
      case 'tool': return '🔧';
      case 'video': return '🎥';
      case 'audio': return '🎵';
      default: return '📖';
    }
  };

  const handleLike = (resourceId: string) => {
    interactionMutation.mutate({
      resourceId,
      interactionType: 'liked',
    });
  };

  const handleRate = (resourceId: string, rating: string) => {
    interactionMutation.mutate({
      resourceId,
      interactionType: 'rated',
      rating,
    });
  };

  const getUserInteraction = (resourceId: string, type: string) => {
    return interactions.find(i => i.resourceId === resourceId && i.interactionType === type);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (selectedResource) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <Button 
          variant="outline" 
          onClick={() => setSelectedResource(null)}
          className="mb-6"
        >
          ← Back to Resources
        </Button>
        
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{selectedResource.title}</CardTitle>
                <CardDescription className="text-base">{selectedResource.description}</CardDescription>
                <div className="flex items-center gap-4 mt-4">
                  <Badge className={getDifficultyColor(selectedResource.difficulty)}>
                    {selectedResource.difficulty}
                  </Badge>
                  <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                    <Clock className="h-4 w-4" />
                    {selectedResource.duration}
                  </div>
                  <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                    <Eye className="h-4 w-4" />
                    {parseInt(selectedResource.viewCount) + 1} views
                  </div>
                  <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    {parseFloat(selectedResource.rating).toFixed(1)}
                  </div>
                </div>
              </div>
              <div className="text-4xl">
                {getResourceTypeIcon(selectedResource.resourceType)}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="prose dark:prose-invert max-w-none">
              <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300 leading-relaxed">
                {selectedResource.content}
              </div>
            </div>
            
            {selectedResource.author && (
              <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Author:</strong> {selectedResource.author}
                </p>
              </div>
            )}

            {selectedResource.externalUrl && (
              <div className="mt-4">
                <Button asChild variant="outline">
                  <a href={selectedResource.externalUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View External Resource
                  </a>
                </Button>
              </div>
            )}

            {/* Interaction Buttons */}
            <div className="flex items-center gap-4 mt-6 pt-6 border-t">
              <Button
                variant={getUserInteraction(selectedResource.id, 'liked') ? "default" : "outline"}
                onClick={() => handleLike(selectedResource.id)}
                className="flex items-center gap-2"
              >
                <Heart className="h-4 w-4" />
                {getUserInteraction(selectedResource.id, 'liked') ? "Liked" : "Like"}
              </Button>
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">Rate:</span>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <Button
                    key={rating}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRate(selectedResource.id, rating.toString())}
                    className="p-1"
                  >
                    <Star 
                      className={`h-4 w-4 ${
                        getUserInteraction(selectedResource.id, 'rated')?.rating &&
                        parseInt(getUserInteraction(selectedResource.id, 'rated')!.rating!) >= rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <BookOpen className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Wellness Resources</h1>
          <p className="text-gray-600 dark:text-gray-400">Discover articles, exercises, and tools for your mental health journey</p>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search resources..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="md:w-64">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredResources.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No resources found
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              Try adjusting your search terms or category filters
            </p>
          </div>
        ) : (
          filteredResources.map((resource) => (
            <Card 
              key={resource.id} 
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedResource(resource)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-2">{resource.title}</CardTitle>
                    <CardDescription className="line-clamp-3 mt-2">
                      {resource.description}
                    </CardDescription>
                  </div>
                  <div className="text-2xl ml-2">
                    {getResourceTypeIcon(resource.resourceType)}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge className={getDifficultyColor(resource.difficulty)}>
                      {resource.difficulty}
                    </Badge>
                    <Badge variant="secondary">
                      {resource.category}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {resource.duration}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        {parseFloat(resource.rating).toFixed(1)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        {resource.viewCount}
                      </div>
                    </div>
                  </div>

                  {resource.author && (
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      By {resource.author}
                    </p>
                  )}

                  <Button className="w-full" onClick={() => setSelectedResource(resource)}>
                    Read More
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}