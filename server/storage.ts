import {
  users,
  chatSessions,
  messages,
  therapists,
  userProfiles,
  therapistProfiles,
  billingSessions,
  sessionAnalytics,
  moodEntries,
  moodGoals,
  journalEntries,
  habitEntries,
  breathingExercises,
  breathingSessions,
  wellnessResources,
  userResourceInteractions,
  paymentTransactions,
  therapistPayouts,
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
  type BillingSession,
  type InsertBillingSession,
  type SessionAnalytics,
  type InsertSessionAnalytics,
  type MoodEntry,
  type InsertMoodEntry,
  type MoodGoal,
  type InsertMoodGoal,
  type JournalEntry,
  type InsertJournalEntry,
  type HabitEntry,
  type InsertHabitEntry,
  type BreathingExercise,
  type InsertBreathingExercise,
  type BreathingSession,
  type InsertBreathingSession,
  type WellnessResource,
  type InsertWellnessResource,
  type UserResourceInteraction,
  type InsertUserResourceInteraction,
  type PaymentTransaction,
  type InsertPaymentTransaction,
  type TherapistPayout,
  type InsertTherapistPayout,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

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
  
  // Mood tracking operations
  addMoodEntry(moodData: InsertMoodEntry): Promise<MoodEntry>;
  getUserMoodEntries(userId: string, limit?: number): Promise<MoodEntry[]>;
  getMoodEntryByDate(userId: string, date: string): Promise<MoodEntry | undefined>;
  updateMoodEntry(entryId: string, moodData: Partial<InsertMoodEntry>): Promise<MoodEntry>;
  getMoodStats(userId: string, days: number): Promise<any>;

  // Mood goals operations
  addMoodGoal(goalData: InsertMoodGoal): Promise<MoodGoal>;
  getUserMoodGoals(userId: string): Promise<MoodGoal[]>;

  // Journal operations
  addJournalEntry(entryData: InsertJournalEntry): Promise<JournalEntry>;
  getUserJournalEntries(userId: string, limit?: number): Promise<JournalEntry[]>;
  getJournalEntry(entryId: string, userId: string): Promise<JournalEntry | undefined>;
  updateJournalEntry(entryId: string, userId: string, data: Partial<InsertJournalEntry>): Promise<JournalEntry>;
  deleteJournalEntry(entryId: string, userId: string): Promise<void>;

  // Habit tracking operations
  addHabitEntry(habitData: InsertHabitEntry): Promise<HabitEntry>;
  getUserHabitEntries(userId: string): Promise<HabitEntry[]>;
  updateHabitEntry(entryId: string, userId: string, data: Partial<InsertHabitEntry>): Promise<HabitEntry>;
  getHabitsByDate(userId: string, date: string): Promise<HabitEntry[]>;
  updateHabitStreak(habitId: string, userId: string, streakData: { currentStreak: string, longestStreak: string }): Promise<void>;

  // Breathing exercises operations
  getBreathingExercises(): Promise<BreathingExercise[]>;
  getBreathingExercise(exerciseId: string): Promise<BreathingExercise | undefined>;
  addBreathingSession(sessionData: InsertBreathingSession): Promise<BreathingSession>;
  getUserBreathingSessions(userId: string, limit?: number): Promise<BreathingSession[]>;

  // Wellness resources operations
  getWellnessResources(category?: string, limit?: number): Promise<WellnessResource[]>;
  getWellnessResource(resourceId: string): Promise<WellnessResource | undefined>;
  addUserResourceInteraction(interactionData: InsertUserResourceInteraction): Promise<UserResourceInteraction>;
  getUserResourceInteractions(userId: string, resourceId?: string): Promise<UserResourceInteraction[]>;
  updateMoodGoal(goalId: string, goalData: Partial<InsertMoodGoal>): Promise<MoodGoal>;
  deleteMoodGoal(goalId: string, userId: string): Promise<boolean>;

  // Payment operations
  updateStripeCustomerId(userId: string, customerId: string): Promise<User>;
  updateStripeAccountId(userId: string, accountId: string): Promise<User>;
  createPaymentTransaction(transactionData: InsertPaymentTransaction): Promise<PaymentTransaction>;
  updatePaymentTransaction(transactionId: string, data: Partial<InsertPaymentTransaction>): Promise<PaymentTransaction>;
  getPaymentTransaction(transactionId: string): Promise<PaymentTransaction | undefined>;
  getPaymentTransactionByStripeId(stripePaymentIntentId: string): Promise<PaymentTransaction | undefined>;
  getUserPaymentTransactions(userId: string): Promise<PaymentTransaction[]>;
  getTherapistPaymentTransactions(therapistUserId: string): Promise<PaymentTransaction[]>;
  
  // Therapist payout operations
  createTherapistPayout(payoutData: InsertTherapistPayout): Promise<TherapistPayout>;
  updateTherapistPayout(payoutId: string, data: Partial<InsertTherapistPayout>): Promise<TherapistPayout>;
  getTherapistPayouts(therapistUserId: string): Promise<TherapistPayout[]>;
  getPendingPayouts(): Promise<TherapistPayout[]>;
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
          specialty: profileData.specialty,
          bio: profileData.bio,
          availability: profileData.availability,
          hourlyRate: profileData.hourlyRate,
          weeklyHours: profileData.weeklyHours,
          preferredSchedule: profileData.preferredSchedule,
          emergencyContact: profileData.emergencyContact,
          bankingInfo: profileData.bankingInfo,
          taxId: profileData.taxId,
          phone: profileData.phone,
          address: profileData.address,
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
      .where(eq(therapistProfiles.applicationStatus, "pending_review"))
      .orderBy(therapistProfiles.createdAt);
    return applications;
  }

  async updateTherapistStatus(therapistId: string, status: "approved" | "rejected"): Promise<TherapistProfile> {
    const [profile] = await db
      .update(therapistProfiles)
      .set({ 
        applicationStatus: status,
        updatedAt: new Date(),
      })
      .where(eq(therapistProfiles.id, therapistId))
      .returning();
    return profile;
  }

  // Comprehensive admin CRUD operations
  
  // Users management
  async getAllUsers(): Promise<User[]> {
    const allUsers = await db.select().from(users).orderBy(users.createdAt);
    return allUsers;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  }

  async updateUser(userId: string, userData: Partial<UpsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async deleteUser(userId: string): Promise<void> {
    await db.delete(users).where(eq(users.id, userId));
  }

  // Chat sessions management
  async getAllChatSessions(): Promise<ChatSession[]> {
    const sessions = await db.select().from(chatSessions).orderBy(chatSessions.createdAt);
    return sessions;
  }

  async updateChatSession(sessionId: string, sessionData: Partial<InsertChatSession>): Promise<ChatSession> {
    const [session] = await db
      .update(chatSessions)
      .set({ ...sessionData, updatedAt: new Date() })
      .where(eq(chatSessions.id, sessionId))
      .returning();
    return session;
  }

  async deleteChatSession(sessionId: string): Promise<void> {
    await db.delete(chatSessions).where(eq(chatSessions.id, sessionId));
  }

  // Messages management
  async getAllMessages(): Promise<Message[]> {
    const allMessages = await db.select().from(messages).orderBy(messages.createdAt);
    return allMessages;
  }

  async deleteMessage(messageId: string): Promise<void> {
    await db.delete(messages).where(eq(messages.id, messageId));
  }

  // Billing sessions management
  async getAllBillingSessions(): Promise<BillingSession[]> {
    const sessions = await db.select().from(billingSessions).orderBy(billingSessions.createdAt);
    return sessions;
  }

  async updateBillingSession(sessionId: string, sessionData: Partial<InsertBillingSession>): Promise<BillingSession> {
    const [session] = await db
      .update(billingSessions)
      .set({ ...sessionData, updatedAt: new Date() })
      .where(eq(billingSessions.id, sessionId))
      .returning();
    return session;
  }

  async deleteBillingSession(sessionId: string): Promise<void> {
    await db.delete(billingSessions).where(eq(billingSessions.id, sessionId));
  }

  // Session analytics management
  async getAllSessionAnalytics(): Promise<SessionAnalytics[]> {
    const analytics = await db.select().from(sessionAnalytics).orderBy(sessionAnalytics.createdAt);
    return analytics;
  }

  async updateSessionAnalytics(analyticsId: string, analyticsData: Partial<InsertSessionAnalytics>): Promise<SessionAnalytics> {
    const [analytics] = await db
      .update(sessionAnalytics)
      .set({ ...analyticsData, updatedAt: new Date() })
      .where(eq(sessionAnalytics.id, analyticsId))
      .returning();
    return analytics;
  }

  async deleteSessionAnalytics(analyticsId: string): Promise<void> {
    await db.delete(sessionAnalytics).where(eq(sessionAnalytics.id, analyticsId));
  }

  // Therapist admin functions
  async getActiveTherapistSessions(therapistUserId: string): Promise<any[]> {
    const sessions = await db
      .select({
        id: chatSessions.id,
        title: chatSessions.title,
        createdAt: chatSessions.createdAt,
        updatedAt: chatSessions.updatedAt,
        isTherapistActive: chatSessions.isTherapistActive,
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
        billing: {
          id: billingSessions.id,
          startTime: billingSessions.startTime,
          duration: billingSessions.duration,
          messageCount: billingSessions.messageCount,
          calculatedPayout: billingSessions.calculatedPayout,
          status: billingSessions.status,
        },
        analytics: {
          userSatisfactionScore: sessionAnalytics.userSatisfactionScore,
          emergencyDetected: sessionAnalytics.emergencyDetected,
          sessionOutcome: sessionAnalytics.sessionOutcome,
        }
      })
      .from(chatSessions)
      .leftJoin(users, eq(chatSessions.userId, users.id))
      .leftJoin(billingSessions, 
        and(
          eq(billingSessions.sessionId, chatSessions.id),
          eq(billingSessions.therapistUserId, therapistUserId)
        )
      )
      .leftJoin(sessionAnalytics, eq(sessionAnalytics.sessionId, chatSessions.id))
      .where(eq(chatSessions.isTherapistActive, "active"))
      .orderBy(chatSessions.updatedAt);
    
    return sessions;
  }

  async getTherapistBillingSummary(therapistUserId: string): Promise<any> {
    const summary = await db
      .select({
        totalSessions: sql<number>`count(${billingSessions.id})`,
        totalPayout: sql<number>`sum(cast(${billingSessions.calculatedPayout} as decimal))`,
        totalDuration: sql<number>`sum(cast(${billingSessions.duration} as decimal))`,
        activeSessions: sql<number>`count(case when ${billingSessions.status} = 'active' then 1 end)`,
        completedSessions: sql<number>`count(case when ${billingSessions.status} = 'completed' then 1 end)`,
      })
      .from(billingSessions)
      .where(eq(billingSessions.therapistUserId, therapistUserId));

    return summary[0] || {
      totalSessions: 0,
      totalPayout: 0,
      totalDuration: 0,
      activeSessions: 0,
      completedSessions: 0,
    };
  }

  async getSessionMessagesWithAnalytics(sessionId: string): Promise<any[]> {
    const messagesWithAnalytics = await db
      .select({
        id: messages.id,
        content: messages.content,
        role: messages.role,
        senderName: messages.senderName,
        tokensUsed: messages.tokensUsed,
        responseTime: messages.responseTime,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(messages.createdAt);

    return messagesWithAnalytics;
  }

  async createBillingSession(data: InsertBillingSession): Promise<BillingSession> {
    const [billingSession] = await db
      .insert(billingSessions)
      .values(data)
      .returning();
    return billingSession;
  }

  async updateBillingSession(sessionId: string, data: Partial<BillingSession>): Promise<BillingSession> {
    const [billingSession] = await db
      .update(billingSessions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(billingSessions.sessionId, sessionId))
      .returning();
    return billingSession;
  }

  async updateSessionAnalytics(sessionId: string, data: Partial<SessionAnalytics>): Promise<SessionAnalytics> {
    const [analytics] = await db
      .insert(sessionAnalytics)
      .values({ sessionId, ...data })
      .onConflictDoUpdate({
        target: sessionAnalytics.sessionId,
        set: { ...data, updatedAt: new Date() },
      })
      .returning();
    return analytics;
  }

  // Therapist profile management
  async getTherapistProfile(userId: string): Promise<TherapistProfile | undefined> {
    const [profile] = await db
      .select()
      .from(therapistProfiles)
      .where(eq(therapistProfiles.userId, userId));
    return profile;
  }

  async createTherapistProfile(data: any): Promise<TherapistProfile> {
    const [profile] = await db
      .insert(therapistProfiles)
      .values(data)
      .returning();
    return profile;
  }

  async updateTherapistProfile(userId: string, data: Partial<TherapistProfile>): Promise<TherapistProfile> {
    const [profile] = await db
      .update(therapistProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(therapistProfiles.userId, userId))
      .returning();
    return profile;
  }

  async updateTherapistSchedule(userId: string, schedule: any): Promise<TherapistProfile> {
    const [profile] = await db
      .update(therapistProfiles)
      .set({ 
        preferredSchedule: JSON.stringify(schedule),
        updatedAt: new Date() 
      })
      .where(eq(therapistProfiles.userId, userId))
      .returning();
    return profile;
  }

  async updateTherapistBanking(userId: string, bankingInfo: any): Promise<TherapistProfile> {
    const [profile] = await db
      .update(therapistProfiles)
      .set({ 
        bankingInfo: JSON.stringify(bankingInfo),
        updatedAt: new Date() 
      })
      .where(eq(therapistProfiles.userId, userId))
      .returning();
    return profile;
  }

  // Mood tracking operations
  async addMoodEntry(moodData: InsertMoodEntry): Promise<MoodEntry> {
    const [entry] = await db
      .insert(moodEntries)
      .values(moodData)
      .onConflictDoUpdate({
        target: [moodEntries.userId, moodEntries.date],
        set: {
          mood: moodData.mood,
          energy: moodData.energy,
          notes: moodData.notes,
        },
      })
      .returning();
    return entry;
  }

  async getUserMoodEntries(userId: string, limit = 30): Promise<MoodEntry[]> {
    return await db
      .select()
      .from(moodEntries)
      .where(eq(moodEntries.userId, userId))
      .orderBy(desc(moodEntries.date))
      .limit(limit);
  }

  async getMoodEntryByDate(userId: string, date: string): Promise<MoodEntry | undefined> {
    const [entry] = await db
      .select()
      .from(moodEntries)
      .where(and(eq(moodEntries.userId, userId), eq(moodEntries.date, date)));
    return entry;
  }

  async updateMoodEntry(entryId: string, moodData: Partial<InsertMoodEntry>): Promise<MoodEntry> {
    const [entry] = await db
      .update(moodEntries)
      .set(moodData)
      .where(eq(moodEntries.id, entryId))
      .returning();
    return entry;
  }

  async getMoodStats(userId: string, days: number): Promise<any> {
    const entries = await db
      .select()
      .from(moodEntries)
      .where(eq(moodEntries.userId, userId))
      .orderBy(desc(moodEntries.date))
      .limit(days);

    const moodCounts = entries.reduce((acc, entry) => {
      acc[entry.mood] = (acc[entry.mood] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const avgMood = entries.length > 0 ? 
      entries.reduce((sum, entry) => {
        const moodValue = { very_sad: 1, sad: 2, neutral: 3, happy: 4, very_happy: 5 }[entry.mood] || 3;
        return sum + moodValue;
      }, 0) / entries.length : 3;

    return {
      totalEntries: entries.length,
      moodCounts,
      averageMood: Math.round(avgMood * 10) / 10,
      recentEntries: entries.slice(0, 7),
    };
  }

  // Mood goals operations
  async addMoodGoal(goalData: InsertMoodGoal): Promise<MoodGoal> {
    const [goal] = await db
      .insert(moodGoals)
      .values(goalData)
      .returning();
    return goal;
  }

  async getUserMoodGoals(userId: string): Promise<MoodGoal[]> {
    return await db
      .select()
      .from(moodGoals)
      .where(eq(moodGoals.userId, userId))
      .orderBy(desc(moodGoals.createdAt));
  }

  async updateMoodGoal(goalId: string, goalData: Partial<InsertMoodGoal>): Promise<MoodGoal> {
    const [updatedGoal] = await db
      .update(moodGoals)
      .set({ ...goalData, updatedAt: new Date() })
      .where(eq(moodGoals.id, goalId))
      .returning();
    return updatedGoal;
  }

  async deleteMoodGoal(goalId: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(moodGoals)
      .where(and(eq(moodGoals.id, goalId), eq(moodGoals.userId, userId)));
    return result.rowCount > 0;
  }

  // Journal operations
  async addJournalEntry(entryData: InsertJournalEntry): Promise<JournalEntry> {
    const [entry] = await db
      .insert(journalEntries)
      .values(entryData)
      .returning();
    return entry;
  }

  async getUserJournalEntries(userId: string, limit = 20): Promise<JournalEntry[]> {
    return await db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.userId, userId))
      .orderBy(desc(journalEntries.date))
      .limit(limit);
  }

  async getJournalEntry(entryId: string, userId: string): Promise<JournalEntry | undefined> {
    const [entry] = await db
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)));
    return entry;
  }

  async updateJournalEntry(entryId: string, userId: string, data: Partial<InsertJournalEntry>): Promise<JournalEntry> {
    const [entry] = await db
      .update(journalEntries)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)))
      .returning();
    return entry;
  }

  async deleteJournalEntry(entryId: string, userId: string): Promise<void> {
    await db.delete(journalEntries)
      .where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)));
  }

  // Habit tracking operations
  async addHabitEntry(habitData: InsertHabitEntry): Promise<HabitEntry> {
    const [habit] = await db
      .insert(habitEntries)
      .values(habitData)
      .returning();
    return habit;
  }

  async getUserHabitEntries(userId: string): Promise<HabitEntry[]> {
    return await db
      .select()
      .from(habitEntries)
      .where(eq(habitEntries.userId, userId))
      .orderBy(desc(habitEntries.createdAt));
  }

  async updateHabitEntry(entryId: string, userId: string, data: Partial<InsertHabitEntry>): Promise<HabitEntry> {
    const [habit] = await db
      .update(habitEntries)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(habitEntries.id, entryId), eq(habitEntries.userId, userId)))
      .returning();
    return habit;
  }

  async getHabitsByDate(userId: string, date: string): Promise<HabitEntry[]> {
    return await db
      .select()
      .from(habitEntries)
      .where(and(eq(habitEntries.userId, userId), eq(habitEntries.date, date)));
  }

  async updateHabitStreak(habitId: string, userId: string, streakData: { currentStreak: string, longestStreak: string }): Promise<void> {
    await db
      .update(habitEntries)
      .set({
        currentStreak: streakData.currentStreak,
        longestStreak: streakData.longestStreak,
        updatedAt: new Date()
      })
      .where(and(eq(habitEntries.id, habitId), eq(habitEntries.userId, userId)));
  }

  // Breathing exercises operations
  async getBreathingExercises(): Promise<BreathingExercise[]> {
    return await db
      .select()
      .from(breathingExercises)
      .where(eq(breathingExercises.isActive, true))
      .orderBy(breathingExercises.difficulty, breathingExercises.name);
  }

  async getBreathingExercise(exerciseId: string): Promise<BreathingExercise | undefined> {
    const [exercise] = await db
      .select()
      .from(breathingExercises)
      .where(eq(breathingExercises.id, exerciseId));
    return exercise;
  }

  async addBreathingSession(sessionData: InsertBreathingSession): Promise<BreathingSession> {
    const [session] = await db
      .insert(breathingSessions)
      .values(sessionData)
      .returning();
    return session;
  }

  async getUserBreathingSessions(userId: string, limit = 20): Promise<BreathingSession[]> {
    return await db
      .select()
      .from(breathingSessions)
      .where(eq(breathingSessions.userId, userId))
      .orderBy(desc(breathingSessions.createdAt))
      .limit(limit);
  }

  // Wellness resources operations
  async getWellnessResources(category?: string, limit = 50): Promise<WellnessResource[]> {
    let query = db
      .select()
      .from(wellnessResources)
      .where(eq(wellnessResources.isPublished, true));

    if (category) {
      query = query.where(eq(wellnessResources.category, category));
    }

    return await query
      .orderBy(desc(wellnessResources.rating), desc(wellnessResources.createdAt))
      .limit(limit);
  }

  async getWellnessResource(resourceId: string): Promise<WellnessResource | undefined> {
    const [resource] = await db
      .select()
      .from(wellnessResources)
      .where(eq(wellnessResources.id, resourceId));
    
    // Increment view count
    if (resource) {
      await db
        .update(wellnessResources)
        .set({ 
          viewCount: String(parseInt(resource.viewCount) + 1),
          updatedAt: new Date()
        })
        .where(eq(wellnessResources.id, resourceId));
    }
    
    return resource;
  }

  async addUserResourceInteraction(interactionData: InsertUserResourceInteraction): Promise<UserResourceInteraction> {
    const [interaction] = await db
      .insert(userResourceInteractions)
      .values(interactionData)
      .onConflictDoUpdate({
        target: [userResourceInteractions.userId, userResourceInteractions.resourceId, userResourceInteractions.interactionType],
        set: {
          rating: interactionData.rating,
          notes: interactionData.notes,
          progress: interactionData.progress,
          updatedAt: new Date()
        }
      })
      .returning();
    return interaction;
  }

  async getUserResourceInteractions(userId: string, resourceId?: string): Promise<UserResourceInteraction[]> {
    let query = db
      .select()
      .from(userResourceInteractions)
      .where(eq(userResourceInteractions.userId, userId));

    if (resourceId) {
      query = query.where(eq(userResourceInteractions.resourceId, resourceId));
    }

    return await query.orderBy(desc(userResourceInteractions.createdAt));
  }

  // Payment operations
  async updateStripeCustomerId(userId: string, customerId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ stripeCustomerId: customerId, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateStripeAccountId(userId: string, accountId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ stripeAccountId: accountId, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async createPaymentTransaction(transactionData: InsertPaymentTransaction): Promise<PaymentTransaction> {
    const [transaction] = await db
      .insert(paymentTransactions)
      .values(transactionData)
      .returning();
    return transaction;
  }

  async updatePaymentTransaction(transactionId: string, data: Partial<InsertPaymentTransaction>): Promise<PaymentTransaction> {
    const [transaction] = await db
      .update(paymentTransactions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(paymentTransactions.id, transactionId))
      .returning();
    return transaction;
  }

  async getPaymentTransaction(transactionId: string): Promise<PaymentTransaction | undefined> {
    const [transaction] = await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.id, transactionId));
    return transaction;
  }

  async getPaymentTransactionByStripeId(stripePaymentIntentId: string): Promise<PaymentTransaction | undefined> {
    const [transaction] = await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.stripePaymentIntentId, stripePaymentIntentId));
    return transaction;
  }

  async getUserPaymentTransactions(userId: string): Promise<PaymentTransaction[]> {
    return await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.userId, userId))
      .orderBy(desc(paymentTransactions.createdAt));
  }

  async getTherapistPaymentTransactions(therapistUserId: string): Promise<PaymentTransaction[]> {
    return await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.therapistUserId, therapistUserId))
      .orderBy(desc(paymentTransactions.createdAt));
  }

  // Therapist payout operations
  async createTherapistPayout(payoutData: InsertTherapistPayout): Promise<TherapistPayout> {
    const [payout] = await db
      .insert(therapistPayouts)
      .values(payoutData)
      .returning();
    return payout;
  }

  async updateTherapistPayout(payoutId: string, data: Partial<InsertTherapistPayout>): Promise<TherapistPayout> {
    const [payout] = await db
      .update(therapistPayouts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(therapistPayouts.id, payoutId))
      .returning();
    return payout;
  }

  async getTherapistPayouts(therapistUserId: string): Promise<TherapistPayout[]> {
    return await db
      .select()
      .from(therapistPayouts)
      .where(eq(therapistPayouts.therapistUserId, therapistUserId))
      .orderBy(desc(therapistPayouts.createdAt));
  }

  async getPendingPayouts(): Promise<TherapistPayout[]> {
    return await db
      .select()
      .from(therapistPayouts)
      .where(eq(therapistPayouts.status, "pending"))
      .orderBy(desc(therapistPayouts.createdAt));
  }
}

export const storage = new DatabaseStorage();
