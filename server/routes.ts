import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { hashPassword, verifyPassword, sendVerificationEmail, sendVerificationSMS } from "./auth-utils";
import { z } from "zod";
import { generateTherapeuticResponse, generateSessionTitle } from "./openai";
import Stripe from "stripe";
import { 
  insertChatSessionSchema, 
  insertMessageSchema, 
  inviteTherapistSchema, 
  insertMoodEntrySchema, 
  insertMoodGoalSchema,
  insertJournalEntrySchema,
  insertHabitEntrySchema,
  insertBreathingSessionSchema,
  insertUserResourceInteractionSchema,
  insertPaymentTransactionSchema
} from "@shared/schema";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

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

      const { content, imageData } = z.object({ 
        content: z.string(),
        imageData: z.string().optional()
      }).parse(req.body);
      
      // Add user message
      const userMessage = await storage.addMessage({
        sessionId,
        content,
        role: "user",
        imageData,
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
      const { content, therapistName, token, imageData } = z.object({ 
        content: z.string(),
        therapistName: z.string(),
        token: z.string(),
        imageData: z.string().optional()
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
        imageData,
      });

      res.json(message);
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
      (req.session as any).userId = user.id;
      (req.session as any).authenticated = true;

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

  // Profile management routes
  app.get('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      res.json(profile || { bio: "", preferences: "" });
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.put('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { firstName, lastName, bio, preferences } = z.object({
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        bio: z.string().optional(),
        preferences: z.string().optional(),
      }).parse(req.body);

      // Update user basic info if provided
      if (firstName !== undefined || lastName !== undefined) {
        await storage.updateUser(userId, { firstName, lastName });
      }

      // Upsert profile data
      const profile = await storage.upsertUserProfile({
        userId,
        bio: bio || "",
        preferences: preferences || "",
      });

      res.json(profile);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Therapist profile routes
  app.get('/api/therapist/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      let profile = await storage.getTherapistProfile(userId);
      
      if (!profile) {
        // Create a default profile
        const defaultProfile = {
          userId,
          name: req.user.claims.first_name || "",
          email: req.user.claims.email || "",
          licenseNumber: "", // Default empty string instead of null
          hourlyRate: "75.00",
          weeklyHours: "40",
          bio: "",
          specialty: "",
          phone: "",
          address: "",
          taxId: "",
          preferredSchedule: "",
          bankingInfo: "",
          emergencyContact: ""
        };
        
        profile = await storage.createTherapistProfile(defaultProfile);
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching therapist profile:", error);
      res.status(500).json({ message: "Failed to fetch therapist profile" });
    }
  });

  app.put('/api/therapist/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const therapistData = z.object({
        name: z.string().optional(),
        email: z.string().optional(),
        licenseNumber: z.string().optional(),
        specialty: z.string().optional(),
        bio: z.string().optional(),
        hourlyRate: z.string().optional(),
        weeklyHours: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        taxId: z.string().optional(),
        preferredSchedule: z.string().optional(),
        bankingInfo: z.string().optional(),
        emergencyContact: z.string().optional(),
        applicationStatus: z.string().optional(),
      }).parse(req.body);

      // Check if this is the first time submitting complete application data
      const existingProfile = await storage.getTherapistProfile(userId);
      let updateData = { ...therapistData };
      
      // If they're providing license info for the first time, mark as pending review
      if (therapistData.licenseNumber && 
          (!existingProfile || !existingProfile.licenseNumber)) {
        updateData.applicationStatus = "pending_review";
      }
      
      const profile = await storage.updateTherapistProfile(userId, updateData);
      res.json(profile);
    } catch (error) {
      console.error("Error updating therapist profile:", error);
      res.status(500).json({ message: "Failed to update therapist profile" });
    }
  });

  // Mood tracking routes
  app.post('/api/mood', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const moodData = insertMoodEntrySchema.parse({
        ...req.body,
        userId,
      });
      
      const entry = await storage.addMoodEntry(moodData);
      res.json(entry);
    } catch (error) {
      console.error("Error adding mood entry:", error);
      res.status(500).json({ message: "Failed to add mood entry" });
    }
  });

  app.get('/api/mood', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 30;
      
      const entries = await storage.getUserMoodEntries(userId, limit);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching mood entries:", error);
      res.status(500).json({ message: "Failed to fetch mood entries" });
    }
  });

  app.get('/api/mood/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const days = req.query.days ? parseInt(req.query.days as string) : 30;
      
      const stats = await storage.getMoodStats(userId, days);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching mood stats:", error);
      res.status(500).json({ message: "Failed to fetch mood stats" });
    }
  });

  app.get('/api/mood/today', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      
      const entry = await storage.getMoodEntryByDate(userId, today);
      res.json(entry || null);
    } catch (error) {
      console.error("Error fetching today's mood:", error);
      res.status(500).json({ message: "Failed to fetch today's mood" });
    }
  });

  // Mood goals routes
  app.post('/api/mood-goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const goalData = insertMoodGoalSchema.parse({
        ...req.body,
        userId,
      });
      const goal = await storage.addMoodGoal(goalData);
      res.json(goal);
    } catch (error) {
      console.error("Error adding mood goal:", error);
      res.status(500).json({ message: "Failed to add mood goal" });
    }
  });

  app.get('/api/mood-goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const goals = await storage.getUserMoodGoals(userId);
      res.json(goals);
    } catch (error) {
      console.error("Error fetching mood goals:", error);
      res.status(500).json({ message: "Failed to fetch mood goals" });
    }
  });

  app.patch('/api/mood-goals/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const goalId = req.params.id;
      
      // Validate that the goal belongs to the user
      const goals = await storage.getUserMoodGoals(userId);
      const goalExists = goals.some(goal => goal.id === goalId);
      
      if (!goalExists) {
        return res.status(404).json({ message: "Goal not found" });
      }
      
      const updatedGoal = await storage.updateMoodGoal(goalId, req.body);
      res.json(updatedGoal);
    } catch (error) {
      console.error("Error updating mood goal:", error);
      res.status(500).json({ message: "Failed to update mood goal" });
    }
  });

  app.delete('/api/mood-goals/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const goalId = req.params.id;
      
      const deleted = await storage.deleteMoodGoal(goalId, userId);
      if (!deleted) {
        return res.status(404).json({ message: "Goal not found" });
      }
      
      res.json({ message: "Goal deleted successfully" });
    } catch (error) {
      console.error("Error deleting mood goal:", error);
      res.status(500).json({ message: "Failed to delete mood goal" });
    }
  });

  // Admin routes
  app.get("/api/admin/therapist-applications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Check if user is admin
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const applications = await storage.getPendingTherapistApplications();
      res.json(applications);
    } catch (error) {
      console.error("Error fetching therapist applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  app.put("/api/admin/therapist-applications/:id/status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Check if user is admin
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      const { status } = req.body;
      
      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      
      const updatedProfile = await storage.updateTherapistStatus(id, status);
      res.json(updatedProfile);
    } catch (error) {
      console.error("Error updating therapist status:", error);
      res.status(500).json({ message: "Failed to update status" });
    }
  });

  // Admin CRUD endpoints for all system entities
  
  // Users management
  app.get("/api/admin/users", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const userData = req.body;
      const newUser = await storage.createUser(userData);
      res.json(newUser);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/admin/users/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      const userData = req.body;
      const updatedUser = await storage.updateUser(id, userData);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/admin/users/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      await storage.deleteUser(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Chat sessions management
  app.get("/api/admin/chat-sessions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const sessions = await storage.getAllChatSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching chat sessions:", error);
      res.status(500).json({ message: "Failed to fetch chat sessions" });
    }
  });

  app.put("/api/admin/chat-sessions/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      const sessionData = req.body;
      const updatedSession = await storage.updateChatSession(id, sessionData);
      res.json(updatedSession);
    } catch (error) {
      console.error("Error updating chat session:", error);
      res.status(500).json({ message: "Failed to update chat session" });
    }
  });

  app.delete("/api/admin/chat-sessions/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      await storage.deleteChatSession(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting chat session:", error);
      res.status(500).json({ message: "Failed to delete chat session" });
    }
  });

  // Messages management
  app.get("/api/admin/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const messages = await storage.getAllMessages();
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.delete("/api/admin/messages/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      await storage.deleteMessage(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting message:", error);
      res.status(500).json({ message: "Failed to delete message" });
    }
  });

  // Billing sessions management
  app.get("/api/admin/billing", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const billing = await storage.getAllBillingSessions();
      res.json(billing);
    } catch (error) {
      console.error("Error fetching billing sessions:", error);
      res.status(500).json({ message: "Failed to fetch billing sessions" });
    }
  });

  app.put("/api/admin/billing/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      const billingData = req.body;
      const updatedBilling = await storage.updateBillingSession(id, billingData);
      res.json(updatedBilling);
    } catch (error) {
      console.error("Error updating billing session:", error);
      res.status(500).json({ message: "Failed to update billing session" });
    }
  });

  app.delete("/api/admin/billing/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      await storage.deleteBillingSession(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting billing session:", error);
      res.status(500).json({ message: "Failed to delete billing session" });
    }
  });

  // Session analytics management
  app.get("/api/admin/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const analytics = await storage.getAllSessionAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching session analytics:", error);
      res.status(500).json({ message: "Failed to fetch session analytics" });
    }
  });

  app.put("/api/admin/analytics/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      const analyticsData = req.body;
      const updatedAnalytics = await storage.updateSessionAnalytics(id, analyticsData);
      res.json(updatedAnalytics);
    } catch (error) {
      console.error("Error updating session analytics:", error);
      res.status(500).json({ message: "Failed to update session analytics" });
    }
  });

  app.delete("/api/admin/analytics/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const { id } = req.params;
      await storage.deleteSessionAnalytics(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting session analytics:", error);
      res.status(500).json({ message: "Failed to delete session analytics" });
    }
  });

  // Therapist admin routes
  app.get("/api/therapist/admin/sessions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessions = await storage.getActiveTherapistSessions(userId);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching therapist sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  app.get("/api/therapist/admin/billing-summary", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const summary = await storage.getTherapistBillingSummary(userId);
      res.json(summary);
    } catch (error) {
      console.error("Error fetching billing summary:", error);
      res.status(500).json({ message: "Failed to fetch billing summary" });
    }
  });

  app.get("/api/therapist/admin/session/:sessionId/messages", isAuthenticated, async (req: any, res) => {
    try {
      const { sessionId } = req.params;
      const messages = await storage.getSessionMessagesWithAnalytics(sessionId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching session messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/therapist/admin/billing-session", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sessionId } = req.body;
      
      const billingSession = await storage.createBillingSession({
        sessionId,
        therapistUserId: userId,
      });
      
      res.json(billingSession);
    } catch (error) {
      console.error("Error creating billing session:", error);
      res.status(500).json({ message: "Failed to create billing session" });
    }
  });

  app.put("/api/therapist/admin/billing-session/:sessionId", isAuthenticated, async (req: any, res) => {
    try {
      const { sessionId } = req.params;
      const updateData = req.body;
      
      const billingSession = await storage.updateBillingSession(sessionId, updateData);
      res.json(billingSession);
    } catch (error) {
      console.error("Error updating billing session:", error);
      res.status(500).json({ message: "Failed to update billing session" });
    }
  });

  // Therapist profile management routes
  app.get("/api/therapist/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getTherapistProfile(userId);
      res.json(profile);
    } catch (error) {
      console.error("Error fetching therapist profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.put("/api/therapist/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const updateData = req.body;
      
      const profile = await storage.updateTherapistProfile(userId, updateData);
      res.json(profile);
    } catch (error) {
      console.error("Error updating therapist profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.put("/api/therapist/schedule", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { schedule } = req.body;
      
      const profile = await storage.updateTherapistSchedule(userId, schedule);
      res.json(profile);
    } catch (error) {
      console.error("Error updating therapist schedule:", error);
      res.status(500).json({ message: "Failed to update schedule" });
    }
  });

  app.put("/api/therapist/banking", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bankingInfo } = req.body;
      
      const profile = await storage.updateTherapistBanking(userId, bankingInfo);
      res.json(profile);
    } catch (error) {
      console.error("Error updating therapist banking:", error);
      res.status(500).json({ message: "Failed to update banking info" });
    }
  });

  // Journal API routes
  app.post('/api/journal/entries', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const entryData = insertJournalEntrySchema.parse({
        ...req.body,
        userId,
      });
      
      const entry = await storage.addJournalEntry(entryData);
      res.json(entry);
    } catch (error) {
      console.error("Error creating journal entry:", error);
      res.status(500).json({ message: "Failed to create journal entry" });
    }
  });

  app.get('/api/journal/entries', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const entries = await storage.getUserJournalEntries(userId, limit);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching journal entries:", error);
      res.status(500).json({ message: "Failed to fetch journal entries" });
    }
  });

  app.get('/api/journal/entries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const entryId = req.params.id;
      
      const entry = await storage.getJournalEntry(entryId, userId);
      if (!entry) {
        return res.status(404).json({ message: "Journal entry not found" });
      }
      
      res.json(entry);
    } catch (error) {
      console.error("Error fetching journal entry:", error);
      res.status(500).json({ message: "Failed to fetch journal entry" });
    }
  });

  app.put('/api/journal/entries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const entryId = req.params.id;
      
      const entry = await storage.updateJournalEntry(entryId, userId, req.body);
      res.json(entry);
    } catch (error) {
      console.error("Error updating journal entry:", error);
      res.status(500).json({ message: "Failed to update journal entry" });
    }
  });

  app.delete('/api/journal/entries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const entryId = req.params.id;
      
      await storage.deleteJournalEntry(entryId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting journal entry:", error);
      res.status(500).json({ message: "Failed to delete journal entry" });
    }
  });

  // Habits API routes
  app.post('/api/habits/entries', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const habitData = insertHabitEntrySchema.parse({
        ...req.body,
        userId,
      });
      
      const habit = await storage.addHabitEntry(habitData);
      res.json(habit);
    } catch (error) {
      console.error("Error creating habit entry:", error);
      res.status(500).json({ message: "Failed to create habit entry" });
    }
  });

  app.get('/api/habits/entries', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const habits = await storage.getUserHabitEntries(userId);
      res.json(habits);
    } catch (error) {
      console.error("Error fetching habit entries:", error);
      res.status(500).json({ message: "Failed to fetch habit entries" });
    }
  });

  app.get('/api/habits/entries/date/:date', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const date = req.params.date;
      
      const habits = await storage.getHabitsByDate(userId, date);
      res.json(habits);
    } catch (error) {
      console.error("Error fetching habits by date:", error);
      res.status(500).json({ message: "Failed to fetch habits by date" });
    }
  });

  app.put('/api/habits/entries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const entryId = req.params.id;
      
      const habit = await storage.updateHabitEntry(entryId, userId, req.body);
      res.json(habit);
    } catch (error) {
      console.error("Error updating habit entry:", error);
      res.status(500).json({ message: "Failed to update habit entry" });
    }
  });

  app.put('/api/habits/entries/:id/streak', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const habitId = req.params.id;
      const { currentStreak, longestStreak } = req.body;
      
      await storage.updateHabitStreak(habitId, userId, { currentStreak, longestStreak });
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating habit streak:", error);
      res.status(500).json({ message: "Failed to update habit streak" });
    }
  });

  // Breathing exercises API routes
  app.get('/api/breathing/exercises', async (req, res) => {
    try {
      const exercises = await storage.getBreathingExercises();
      res.json(exercises);
    } catch (error) {
      console.error("Error fetching breathing exercises:", error);
      res.status(500).json({ message: "Failed to fetch breathing exercises" });
    }
  });

  app.get('/api/breathing/exercises/:id', async (req, res) => {
    try {
      const exerciseId = req.params.id;
      const exercise = await storage.getBreathingExercise(exerciseId);
      
      if (!exercise) {
        return res.status(404).json({ message: "Breathing exercise not found" });
      }
      
      res.json(exercise);
    } catch (error) {
      console.error("Error fetching breathing exercise:", error);
      res.status(500).json({ message: "Failed to fetch breathing exercise" });
    }
  });

  app.post('/api/breathing/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessionData = insertBreathingSessionSchema.parse({
        ...req.body,
        userId,
      });
      
      const session = await storage.addBreathingSession(sessionData);
      res.json(session);
    } catch (error) {
      console.error("Error creating breathing session:", error);
      res.status(500).json({ message: "Failed to create breathing session" });
    }
  });

  app.get('/api/breathing/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const sessions = await storage.getUserBreathingSessions(userId, limit);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching breathing sessions:", error);
      res.status(500).json({ message: "Failed to fetch breathing sessions" });
    }
  });

  // Wellness resources API routes
  app.get('/api/wellness/resources', async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const resources = await storage.getWellnessResources(category, limit);
      res.json(resources);
    } catch (error) {
      console.error("Error fetching wellness resources:", error);
      res.status(500).json({ message: "Failed to fetch wellness resources" });
    }
  });

  app.get('/api/wellness/resources/:id', async (req, res) => {
    try {
      const resourceId = req.params.id;
      const resource = await storage.getWellnessResource(resourceId);
      
      if (!resource) {
        return res.status(404).json({ message: "Wellness resource not found" });
      }
      
      res.json(resource);
    } catch (error) {
      console.error("Error fetching wellness resource:", error);
      res.status(500).json({ message: "Failed to fetch wellness resource" });
    }
  });

  app.post('/api/wellness/interactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const interactionData = insertUserResourceInteractionSchema.parse({
        ...req.body,
        userId,
      });
      
      const interaction = await storage.addUserResourceInteraction(interactionData);
      res.json(interaction);
    } catch (error) {
      console.error("Error creating resource interaction:", error);
      res.status(500).json({ message: "Failed to create resource interaction" });
    }
  });

  app.get('/api/wellness/interactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const resourceId = req.query.resourceId as string | undefined;
      const interactions = await storage.getUserResourceInteractions(userId, resourceId);
      res.json(interactions);
    } catch (error) {
      console.error("Error fetching resource interactions:", error);
      res.status(500).json({ message: "Failed to fetch resource interactions" });
    }
  });

  // Stripe payment routes
  app.post("/api/payments/create-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { amount, sessionId, therapistUserId } = req.body;

      if (!amount || !sessionId) {
        return res.status(400).json({ message: "Amount and session ID are required" });
      }

      // Create Stripe payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          userId,
          sessionId,
          therapistUserId: therapistUserId || "",
        },
      });

      // Create payment transaction record
      const transactionData = insertPaymentTransactionSchema.parse({
        userId,
        sessionId,
        therapistUserId,
        stripePaymentIntentId: paymentIntent.id,
        amount: String(amount),
        currency: "usd",
        status: "pending",
        description: `Therapy session payment`,
      });

      await storage.createPaymentTransaction(transactionData);

      res.json({ 
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id
      });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Handle Stripe webhook events
  app.post("/api/payments/webhook", async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
    } catch (err: any) {
      console.error(`Webhook signature verification failed: ${err.message}`);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      switch (event.type) {
        case 'payment_intent.succeeded':
          const paymentIntent = event.data.object;
          
          // Update payment transaction status
          const transaction = await storage.getPaymentTransactionByStripeId(paymentIntent.id);
          if (transaction) {
            await storage.updatePaymentTransaction(transaction.id, {
              status: "completed",
              processedAt: new Date(),
            });

            // Create therapist payout if needed
            if (transaction.therapistUserId) {
              const therapistAmount = parseFloat(transaction.amount) * 0.8; // 80% to therapist
              await storage.createTherapistPayout({
                therapistUserId: transaction.therapistUserId,
                paymentTransactionId: transaction.id,
                amount: String(therapistAmount),
                currency: transaction.currency,
                status: "pending",
              });
            }
          }
          break;

        case 'payment_intent.payment_failed':
          const failedPayment = event.data.object;
          
          // Update payment transaction status
          const failedTransaction = await storage.getPaymentTransactionByStripeId(failedPayment.id);
          if (failedTransaction) {
            await storage.updatePaymentTransaction(failedTransaction.id, {
              status: "failed",
              processedAt: new Date(),
            });
          }
          break;

        default:
          console.log(`Unhandled event type ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      console.error("Error processing webhook:", error);
      res.status(500).json({ message: "Error processing webhook" });
    }
  });

  // Therapist setup Stripe Connect account
  app.post("/api/payments/setup-therapist-account", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Create Stripe Connect account for therapist
      const account = await stripe.accounts.create({
        type: 'express',
        country: 'US',
        email: user.email || undefined,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        business_type: 'individual',
      });

      // Update user with Stripe account ID
      await storage.updateStripeAccountId(userId, account.id);

      // Create account link for onboarding
      const accountLink = await stripe.accountLinks.create({
        account: account.id,
        refresh_url: `${req.protocol}://${req.hostname}/api/payments/setup-therapist-account`,
        return_url: `${req.protocol}://${req.hostname}/therapist-admin`,
        type: 'account_onboarding',
      });

      res.json({ accountLinkUrl: accountLink.url });
    } catch (error: any) {
      console.error("Error setting up therapist account:", error);
      res.status(500).json({ message: "Error setting up account: " + error.message });
    }
  });

  // Get therapist payment transactions
  app.get("/api/payments/therapist-transactions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getTherapistPaymentTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching therapist transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Get user payment transactions
  app.get("/api/payments/user-transactions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getUserPaymentTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching user transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Get therapist payouts
  app.get("/api/payments/therapist-payouts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const payouts = await storage.getTherapistPayouts(userId);
      res.json(payouts);
    } catch (error) {
      console.error("Error fetching therapist payouts:", error);
      res.status(500).json({ message: "Failed to fetch payouts" });
    }
  });

  // Admin: Process pending payouts
  app.post("/api/admin/payments/process-payouts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }

      const pendingPayouts = await storage.getPendingPayouts();
      const processedPayouts = [];

      for (const payout of pendingPayouts) {
        try {
          // Get therapist's Stripe account
          const therapist = await storage.getUser(payout.therapistUserId);
          if (!therapist?.stripeAccountId) {
            console.error(`Therapist ${payout.therapistUserId} doesn't have Stripe account`);
            continue;
          }

          // Create Stripe transfer
          const transfer = await stripe.transfers.create({
            amount: Math.round(parseFloat(payout.amount) * 100), // Convert to cents
            currency: payout.currency,
            destination: therapist.stripeAccountId,
          });

          // Update payout status
          await storage.updateTherapistPayout(payout.id, {
            status: "completed",
            stripeTransferId: transfer.id,
            processedAt: new Date(),
          });

          processedPayouts.push({
            payoutId: payout.id,
            transferId: transfer.id,
            amount: payout.amount,
          });
        } catch (error) {
          console.error(`Error processing payout ${payout.id}:`, error);
          await storage.updateTherapistPayout(payout.id, {
            status: "failed",
            processedAt: new Date(),
          });
        }
      }

      res.json({ processedPayouts });
    } catch (error) {
      console.error("Error processing payouts:", error);
      res.status(500).json({ message: "Failed to process payouts" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
