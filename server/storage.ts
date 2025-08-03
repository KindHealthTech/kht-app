import {
  users,
  chatSessions,
  messages,
  therapists,
  userProfiles,
  therapistProfiles,
  type User,
  type UpsertUser,
  type ChatSession,
  type InsertChatSession,
  type Message,
  type InsertMessage,
  type ChatSessionWithMessages,
  type Therapist,
  type InsertTherapist,
  type UserProfile,
  type InsertUserProfile,
  type TherapistProfile,
  type InsertTherapistProfile,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Chat session operations
  createChatSession(session: InsertChatSession): Promise<ChatSession>;
  getChatSession(id: string, userId: string): Promise<ChatSessionWithMessages | undefined>;
  getChatSessionByToken(token: string): Promise<ChatSessionWithMessages | undefined>;
  getUserChatSessions(userId: string): Promise<ChatSession[]>;
  updateChatSessionTitle(id: string, userId: string, title: string): Promise<void>;
  generateInviteToken(sessionId: string, userId: string): Promise<string>;
  joinAsTherapist(token: string): Promise<ChatSession | undefined>;
  updateTherapistStatus(sessionId: string, status: "pending" | "active" | "left"): Promise<void>;
  
  // Message operations
  addMessage(message: InsertMessage): Promise<Message>;
  getSessionMessages(sessionId: string): Promise<Message[]>;
  
  // Therapist operations
  registerTherapist(therapist: InsertTherapist): Promise<Therapist>;
  
  // Profile operations
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  upsertUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUser(userId: string, data: Partial<UpsertUser>): Promise<User>;
  getTherapistProfile(userId: string): Promise<TherapistProfile | undefined>;
  upsertTherapistProfile(profile: InsertTherapistProfile): Promise<TherapistProfile>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Chat session operations
  async createChatSession(sessionData: InsertChatSession): Promise<ChatSession> {
    const [session] = await db
      .insert(chatSessions)
      .values(sessionData)
      .returning();
    return session;
  }

  async getChatSession(id: string, userId: string): Promise<ChatSessionWithMessages | undefined> {
    const [session] = await db
      .select()
      .from(chatSessions)
      .where(and(eq(chatSessions.id, id), eq(chatSessions.userId, userId)));
    
    if (!session) return undefined;

    const sessionMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, id))
      .orderBy(messages.createdAt);

    return {
      ...session,
      messages: sessionMessages,
    };
  }

  async getChatSessionByToken(token: string): Promise<ChatSessionWithMessages | undefined> {
    const [session] = await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.inviteToken, token));
    
    if (!session) return undefined;

    const sessionMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, session.id))
      .orderBy(messages.createdAt);

    return {
      ...session,
      messages: sessionMessages,
    };
  }

  async getUserChatSessions(userId: string): Promise<ChatSession[]> {
    return await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.userId, userId))
      .orderBy(desc(chatSessions.updatedAt));
  }

  async updateChatSessionTitle(id: string, userId: string, title: string): Promise<void> {
    await db
      .update(chatSessions)
      .set({ title, updatedAt: new Date() })
      .where(and(eq(chatSessions.id, id), eq(chatSessions.userId, userId)));
  }

  async generateInviteToken(sessionId: string, userId: string): Promise<string> {
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    await db
      .update(chatSessions)
      .set({ 
        inviteToken: token, 
        therapistInvited: new Date(), 
        isTherapistActive: "pending",
        updatedAt: new Date() 
      })
      .where(and(eq(chatSessions.id, sessionId), eq(chatSessions.userId, userId)));
    
    return token;
  }

  async joinAsTherapist(token: string): Promise<ChatSession | undefined> {
    const [session] = await db
      .update(chatSessions)
      .set({ 
        therapistJoined: new Date(), 
        isTherapistActive: "active",
        updatedAt: new Date() 
      })
      .where(eq(chatSessions.inviteToken, token))
      .returning();
    
    return session;
  }

  async updateTherapistStatus(sessionId: string, status: "pending" | "active" | "left"): Promise<void> {
    await db
      .update(chatSessions)
      .set({ isTherapistActive: status, updatedAt: new Date() })
      .where(eq(chatSessions.id, sessionId));
  }

  // Message operations
  async addMessage(messageData: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(messageData)
      .returning();
    
    // Update session timestamp
    await db
      .update(chatSessions)
      .set({ updatedAt: new Date() })
      .where(eq(chatSessions.id, messageData.sessionId));
    
    return message;
  }

  async getSessionMessages(sessionId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(messages.createdAt);
  }

  // Therapist operations
  async registerTherapist(therapistData: InsertTherapist): Promise<Therapist> {
    const [therapist] = await db
      .insert(therapists)
      .values(therapistData)
      .returning();
    return therapist;
  }

  // Email/Phone registration methods
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.phone, phone));
    return user;
  }

  async createUserAccount(userData: any): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async getTherapistByEmail(email: string): Promise<Therapist | undefined> {
    const [therapist] = await db
      .select()
      .from(therapists)
      .where(eq(therapists.email, email));
    return therapist;
  }

  async upsertTherapist(therapistData: InsertTherapist): Promise<Therapist> {
    const [therapist] = await db
      .insert(therapists)
      .values(therapistData)
      .onConflictDoUpdate({
        target: therapists.email,
        set: {
          name: therapistData.name,
          licenseNumber: therapistData.licenseNumber,
          specialty: therapistData.specialty,
          updatedAt: new Date(),
        },
      })
      .returning();
    return therapist;
  }

  // Profile operations
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId));
    return profile;
  }

  async upsertUserProfile(profileData: InsertUserProfile): Promise<UserProfile> {
    const [profile] = await db
      .insert(userProfiles)
      .values(profileData)
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          bio: profileData.bio,
          preferences: profileData.preferences,
          updatedAt: new Date(),
        },
      })
      .returning();
    return profile;
  }

  async updateUser(userId: string, data: Partial<UpsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getTherapistProfile(userId: string): Promise<TherapistProfile | undefined> {
    const [profile] = await db
      .select()
      .from(therapistProfiles)
      .where(eq(therapistProfiles.userId, userId));
    return profile;
  }

  async upsertTherapistProfile(profileData: InsertTherapistProfile): Promise<TherapistProfile> {
    const [profile] = await db
      .insert(therapistProfiles)
      .values(profileData)
      .onConflictDoUpdate({
        target: therapistProfiles.userId,
        set: {
          name: profileData.name,
          email: profileData.email,
          licenseNumber: profileData.licenseNumber,
          licenseState: profileData.licenseState,
          specialty: profileData.specialty,
          approaches: profileData.approaches,
          clientTypes: profileData.clientTypes,
          degree: profileData.degree,
          university: profileData.university,
          graduationYear: profileData.graduationYear,
          yearsOfExperience: profileData.yearsOfExperience,
          currentlyPracticing: profileData.currentlyPracticing,
          previousRole: profileData.previousRole,
          bio: profileData.bio,
          motivation: profileData.motivation,
          availability: profileData.availability,
          status: profileData.status,
          updatedAt: new Date(),
        },
      })
      .returning();
    return profile;
  }

  // Admin functions
  async getAllTherapistApplications(): Promise<TherapistProfile[]> {
    const applications = await db
      .select()
      .from(therapistProfiles)
      .orderBy(therapistProfiles.createdAt);
    return applications;
  }

  async getPendingTherapistApplications(): Promise<TherapistProfile[]> {
    const applications = await db
      .select()
      .from(therapistProfiles)
      .where(eq(therapistProfiles.status, "pending_review"))
      .orderBy(therapistProfiles.createdAt);
    return applications;
  }

  async updateTherapistStatus(therapistId: string, status: "approved" | "rejected"): Promise<TherapistProfile> {
    const [profile] = await db
      .update(therapistProfiles)
      .set({ 
        status,
        updatedAt: new Date(),
      })
      .where(eq(therapistProfiles.id, therapistId))
      .returning();
    return profile;
  }
}

export const storage = new DatabaseStorage();
