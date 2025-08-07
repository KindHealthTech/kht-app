import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface MoodEntry {
  id: string;
  mood: string;
  energy?: string;
  notes?: string;
  date: string;
  createdAt: Date | null;
  userId: string;
}

interface MoodChartProps {
  entries: MoodEntry[];
}

const MOOD_VALUES = {
  very_sad: 1,
  sad: 2,
  neutral: 3,
  happy: 4,
  very_happy: 5,
};

const ENERGY_VALUES = {
  very_low: 1,
  low: 2,
  moderate: 3,
  high: 4,
  very_high: 5,
};

const MOOD_LABELS = {
  1: '😢 Very Sad',
  2: '😞 Sad', 
  3: '😐 Neutral',
  4: '😊 Happy',
  5: '😄 Very Happy',
};

const ENERGY_LABELS = {
  1: 'Very Low',
  2: 'Low',
  3: 'Moderate', 
  4: 'High',
  5: 'Very High',
};

export default function MoodChart({ entries }: MoodChartProps) {
  // Transform entries for chart display
  const chartData = entries
    .slice(-30) // Last 30 entries
    .map(entry => ({
      date: new Date(entry.date).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      }),
      mood: MOOD_VALUES[entry.mood as keyof typeof MOOD_VALUES] || 3,
      energy: entry.energy ? ENERGY_VALUES[entry.energy as keyof typeof ENERGY_VALUES] || 3 : 3,
      fullDate: entry.date,
    }))
    .sort((a, b) => new Date(a.fullDate).getTime() - new Date(b.fullDate).getTime());

  // Mood distribution data
  const moodDistribution = Object.entries(MOOD_VALUES).map(([mood, value]) => {
    const count = entries.filter(entry => entry.mood === mood).length;
    return {
      mood: MOOD_LABELS[value as keyof typeof MOOD_LABELS],
      count,
      value,
    };
  }).filter(item => item.count > 0);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-foreground">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.dataKey === 'mood' 
                ? `Mood: ${MOOD_LABELS[entry.value as keyof typeof MOOD_LABELS]}`
                : `Energy: ${ENERGY_LABELS[entry.value as keyof typeof ENERGY_LABELS]}`
              }
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (entries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Mood Charts</CardTitle>
          <CardDescription>
            Charts will appear here once you start tracking your mood
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            No mood data available yet
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mood Analytics</CardTitle>
        <CardDescription>
          Visual insights into your mood patterns over time
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="timeline" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="distribution">Distribution</TabsTrigger>
          </TabsList>
          
          <TabsContent value="timeline" className="space-y-4">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis 
                    dataKey="date" 
                    className="text-muted-foreground text-xs"
                  />
                  <YAxis 
                    domain={[0.5, 5.5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tickFormatter={(value) => MOOD_LABELS[value as keyof typeof MOOD_LABELS]?.split(' ')[0] || ''}
                    className="text-muted-foreground text-xs"
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="mood" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                    name="Mood"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="energy" 
                    stroke="hsl(var(--secondary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--secondary))' }}
                    name="Energy"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center space-x-6 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-primary rounded-full"></div>
                <span>Mood</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-secondary rounded-full"></div>
                <span>Energy</span>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="distribution" className="space-y-4">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moodDistribution}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis 
                    dataKey="mood" 
                    className="text-muted-foreground text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis className="text-muted-foreground text-xs" />
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
                            <p className="font-medium text-foreground">{label}</p>
                            <p style={{ color: payload[0].color }}>
                              Count: {payload[0].value}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar 
                    dataKey="count" 
                    fill="hsl(var(--primary))" 
                    name="Days"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-center text-sm text-muted-foreground">
              Distribution of your mood entries over time
            </p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}