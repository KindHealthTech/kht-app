import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_SECRET_KEY || process.env.OPENAI_KEY
});

export interface TherapeuticResponse {
  message: string;
  supportive: boolean;
  emergencyDetected: boolean;
  suggestedResources?: string[];
}

export async function generateTherapeuticResponse(
  userMessage: string,
  conversationHistory: Array<{ role: "user" | "assistant" | "therapist"; content: string }>
): Promise<TherapeuticResponse> {
  try {
    // Check if therapist is involved in the conversation
    const hasTherapist = conversationHistory.some(msg => msg.role === "therapist");
    
    const systemPrompt = hasTherapist 
      ? `You are a compassionate AI therapeutic assistant for Kind Health, working alongside a professional therapist in this session. The patient has access to both AI support and human professional guidance.

Key guidelines when working with a therapist:
- Be supportive and acknowledge the therapist's professional insights
- Complement the therapist's work rather than duplicate it
- Encourage the patient to engage with both AI and human support
- Be warm, empathetic, and non-judgmental
- Provide gentle coping strategies that work well with therapy
- If the patient asks questions better suited for the therapist, gently redirect them
- Continue to detect crisis situations and respond appropriately
- Keep responses brief and supportive to allow space for therapeutic dialogue

Respond with JSON in this format:
{
  "message": "Your supportive response here",
  "supportive": true,
  "emergencyDetected": false,
  "suggestedResources": ["optional array of helpful resources"]
}`
      : `You are a compassionate AI therapeutic assistant for Kind Health. You provide supportive, empathetic responses to help users process their emotions and thoughts. 

Key guidelines:
- Always be warm, empathetic, and non-judgmental
- Use person-first language and validate emotions
- Ask thoughtful follow-up questions to encourage reflection
- Provide gentle coping strategies when appropriate
- Never diagnose or provide medical advice
- Always encourage professional help for serious issues
- Detect crisis situations and respond appropriately
- Keep responses conversational and supportive (not clinical)

If you detect any crisis language (suicide, self-harm, immediate danger), set emergencyDetected to true in your response.

Respond with JSON in this format:
{
  "message": "Your supportive response here",
  "supportive": true,
  "emergencyDetected": false,
  "suggestedResources": ["optional array of helpful resources"]
}`;

    // Filter and convert therapist messages to assistant role for OpenAI
    const processedHistory = conversationHistory.slice(-10).map(msg => ({
      role: msg.role === "therapist" ? "assistant" as const : msg.role as "user" | "assistant",
      content: msg.role === "therapist" ? `[Therapist: ${msg.content}]` : msg.content
    }));

    const messages = [
      { role: "system" as const, content: systemPrompt },
      ...processedHistory,
      { role: "user" as const, content: userMessage }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages,
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 500,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      message: result.message || "I'm here to listen and support you. Can you tell me more about what you're experiencing?",
      supportive: result.supportive ?? true,
      emergencyDetected: result.emergencyDetected ?? false,
      suggestedResources: result.suggestedResources || [],
    };
  } catch (error) {
    console.error("Error generating therapeutic response:", error);
    
    // Fallback response
    return {
      message: "I want to support you, but I'm having trouble processing your message right now. Can you try rephrasing what you'd like to share?",
      supportive: true,
      emergencyDetected: false,
    };
  }
}

export async function generateSessionTitle(messages: Array<{ content: string; role: string }>): Promise<string> {
  try {
    const userMessages = messages
      .filter(m => m.role === "user")
      .slice(0, 3)
      .map(m => m.content)
      .join(" ");

    if (!userMessages.trim()) {
      return "New Chat Session";
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "Generate a brief, empathetic title (3-5 words) for this therapy chat session based on the main topic. Respond with JSON: {\"title\": \"Your title here\"}"
        },
        {
          role: "user",
          content: `Messages: ${userMessages}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_tokens: 50,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.title || "Chat Session";
  } catch (error) {
    console.error("Error generating session title:", error);
    return "Chat Session";
  }
}
