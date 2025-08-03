import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { hashPassword, verifyPassword, sendVerificationEmail, sendVerificationSMS } from "./auth-utils";
import { z } from "zod";
import { generateTherapeuticResponse, generateSessionTitle } from "./openai";
import { insertChatSessionSchema, insertMessageSchema, inviteTherapistSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Chat session routes
  app.post('/api/chat/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessionData = insertChatSessionSchema.parse({
        ...req.body,
        userId,
      });
      
      const session = await storage.createChatSession(sessionData);
      res.json(session);
    } catch (error) {
      console.error("Error creating chat session:", error);
      res.status(500).json({ message: "Failed to create chat session" });
    }
  });

  app.get('/api/chat/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessions = await storage.getUserChatSessions(userId);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching chat sessions:", error);
      res.status(500).json({ message: "Failed to fetch chat sessions" });
    }
  });

  app.get('/api/chat/sessions/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessionId = req.params.id;
      
      const session = await storage.getChatSession(sessionId, userId);
      if (!session) {
        return res.status(404).json({ message: "Chat session not found" });
      }
      
      res.json(session);
    } catch (error) {
      console.error("Error fetching chat session:", error);
      res.status(500).json({ message: "Failed to fetch chat session" });
    }
  });

  app.patch('/api/chat/sessions/:id/title', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessionId = req.params.id;
      const { title } = z.object({ title: z.string() }).parse(req.body);
      
      await storage.updateChatSessionTitle(sessionId, userId, title);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating session title:", error);
      res.status(500).json({ message: "Failed to update session title" });
    }
  });

  // Message routes
  app.post('/api/chat/sessions/:id/messages', isAuthenticated, async (req: any, res) => {
    try {
      const sessionId = req.params.id;
      const userId = req.user.claims.sub;
      
      // Verify session belongs to user
      const session = await storage.getChatSession(sessionId, userId);
      if (!session) {
        return res.status(404).json({ message: "Chat session not found" });
      }

      const { content } = z.object({ content: z.string() }).parse(req.body);
      
      // Add user message
      const userMessage = await storage.addMessage({
        sessionId,
        content,
        role: "user",
      });

      // Generate AI response
      const conversationHistory = session.messages.map(m => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      const aiResponse = await generateTherapeuticResponse(content, conversationHistory);
      
      // Add AI message
      const assistantMessage = await storage.addMessage({
        sessionId,
        content: aiResponse.message,
        role: "assistant",
      });

      // Generate session title if this is the first user message
      if (session.messages.filter(m => m.role === "user").length === 0) {
        const title = await generateSessionTitle([
          { content, role: "user" },
          { content: aiResponse.message, role: "assistant" }
        ]);
        await storage.updateChatSessionTitle(sessionId, userId, title);
      }

      res.json({
        userMessage,
        assistantMessage,
        emergencyDetected: aiResponse.emergencyDetected,
        suggestedResources: aiResponse.suggestedResources,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Therapist invitation routes
  app.post('/api/chat/sessions/:id/invite', isAuthenticated, async (req: any, res) => {
    try {
      const sessionId = req.params.id;
      const userId = req.user.claims.sub;
      
      // Verify session belongs to user
      const session = await storage.getChatSession(sessionId, userId);
      if (!session) {
        return res.status(404).json({ message: "Chat session not found" });
      }

      const token = await storage.generateInviteToken(sessionId, userId);
      const inviteLink = `${req.protocol}://${req.hostname}/join/${token}`;
      
      res.json({ 
        inviteToken: token,
        inviteLink,
        message: "Invite link generated successfully"
      });
    } catch (error) {
      console.error("Error generating invite:", error);
      res.status(500).json({ message: "Failed to generate invite" });
    }
  });

  app.get('/api/join/:token', async (req, res) => {
    try {
      const token = req.params.token;
      console.log("Looking up session with token:", token);
      
      const session = await storage.getChatSessionByToken(token);
      console.log("Found session:", session ? session.id : "not found");
      
      if (!session) {
        return res.status(404).json({ message: "Session not found or invalid invite link" });
      }

      // Fetch session with messages for therapist view
      const sessionWithMessages = await storage.getChatSession(session.id, session.userId);

      res.json({
        sessionId: session.id,
        title: session.title || "Chat Session",
        patientName: "Patient", // Keep patient anonymous
        isActive: session.isTherapistActive !== "left",
        messages: sessionWithMessages?.messages || [],
        message: "Valid invite found"
      });
    } catch (error) {
      console.error("Error validating invite:", error);
      res.status(500).json({ message: "Failed to validate invite" });
    }
  });

  app.post('/api/join/:token', async (req, res) => {
    try {
      const token = req.params.token;
      const { name, email, credentials } = z.object({ 
        name: z.string().min(1, "Therapist name is required"),
        email: z.string().email().optional(),
        credentials: z.string().optional(),
      }).parse(req.body);
      
      // First check if session exists
      const existingSession = await storage.getChatSessionByToken(token);
      if (!existingSession) {
        return res.status(404).json({ message: "Session not found or invalid invite link" });
      }

      // Update session to mark therapist as joined
      const session = await storage.joinAsTherapist(token);
      if (!session) {
        return res.status(500).json({ message: "Failed to join session" });
      }

      // Register therapist if email provided
      if (email) {
        try {
          await storage.registerTherapist({
            name,
            email,
            licenseNumber: credentials,
            specialty: "General",
          });
        } catch (error: any) {
          // If therapist already exists, it's fine - they can still join
          if (error.code !== '23505') {
            throw error;
          }
        }
      }

      // Add a system message about therapist joining
      await storage.addMessage({
        sessionId: session.id,
        content: `${name} (Professional Therapist) has joined the conversation. You now have access to professional mental health support.`,
        role: "assistant",
        senderName: "System",
      });

      res.json({
        sessionId: session.id,
        message: "Successfully joined chat session",
        therapistName: name
      });
    } catch (error) {
      console.error("Error joining session:", error);
      res.status(500).json({ message: "Failed to join session" });
    }
  });

  // Therapist message route (accessible with token)
  app.post('/api/therapist/sessions/:sessionId/messages', async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const { content, therapistName, token } = z.object({ 
        content: z.string(),
        therapistName: z.string(),
        token: z.string()
      }).parse(req.body);
      
      // Verify token has access to this session
      const session = await storage.getChatSessionByToken(token);
      if (!session || session.id !== sessionId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const message = await storage.addMessage({
        sessionId,
        content,
        role: "therapist",
        senderName: therapistName,
      });

      res.json(message);
    } catch (error) {
      console.error("Error sending therapist message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Therapist messaging endpoint
  app.post('/api/therapist/sessions/:sessionId/messages', async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { content, therapistName, token } = req.body;

      // Verify therapist token
      const session = await storage.getChatSessionByToken(token);
      if (!session || session.id !== sessionId) {
        return res.status(403).json({ message: "Invalid therapist token" });
      }

      // Add therapist message
      const message = await storage.addMessage({
        sessionId,
        content,
        role: "therapist",
        senderName: therapistName,
      });

      res.json({ message, success: true });
    } catch (error) {
      console.error("Error sending therapist message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Email/Phone registration endpoint
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { firstName, lastName, email, phone, password, type } = z.object({
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        password: z.string().min(8),
        type: z.enum(["email", "phone"]),
      }).parse(req.body);

      // Check if user already exists
      const identifier = type === "email" ? email : phone;
      if (!identifier) {
        return res.status(400).json({ message: `${type} is required` });
      }

      const existingUser = type === "email" 
        ? await storage.getUserByEmail(identifier)
        : await storage.getUserByPhone(identifier);

      if (existingUser) {
        return res.status(409).json({ message: `Account with this ${type} already exists` });
      }

      // Create user account
      const userData = {
        firstName,
        lastName,
        ...(type === "email" ? { email: identifier } : { phone: identifier }),
        passwordHash: await hashPassword(password),
        authType: type,
        isVerified: false,
      };

      const user = await storage.createUserAccount(userData);

      // Send verification (email or SMS)
      if (type === "email") {
        await sendVerificationEmail(user.email!, user.id);
      } else {
        await sendVerificationSMS(user.phone!, user.id);
      }

      res.json({ 
        message: `Account created! Please check your ${type} for verification.`,
        userId: user.id 
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // Email/Phone login endpoint
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { identifier, password, type } = z.object({
        identifier: z.string().min(1),
        password: z.string().min(1),
        type: z.enum(["email", "phone"]),
      }).parse(req.body);

      const user = type === "email" 
        ? await storage.getUserByEmail(identifier)
        : await storage.getUserByPhone(identifier);

      if (!user || !await verifyPassword(password, user.passwordHash!)) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      if (!user.isVerified) {
        return res.status(403).json({ message: "Please verify your account first" });
      }

      // Create session (we'll use simple session for now)
      req.session.userId = user.id;
      req.session.authenticated = true;

      res.json({ 
        message: "Login successful",
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
