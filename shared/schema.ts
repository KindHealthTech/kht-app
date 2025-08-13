import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  phone: varchar("phone").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  passwordHash: varchar("password_hash"),
  isVerified: boolean("is_verified").default(false),
  authType: varchar("auth_type", { enum: ["replit", "email", "phone"] }).default("replit"),
  role: varchar("role", { enum: ["user", "admin"] }).default("user"),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeAccountId: varchar("stripe_account_id"), // For therapist Connect accounts
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat sessions table
export const chatSessions = pgTable("chat_sessions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title"),
  inviteToken: varchar("invite_token").unique(),
  therapistInvited: timestamp("therapist_invited"),
  therapistJoined: timestamp("therapist_joined"),
  isTherapistActive: varchar("is_therapist_active", { enum: ["pending", "active", "left"] }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messages table
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: uuid("session_id").notNull().references(() => chatSessions.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  role: varchar("role", { enum: ["user", "assistant", "therapist"] }).notNull(),
  senderName: varchar("sender_name"), // For therapist messages
  imageData: text("image_data"), // Base64 encoded image data
  tokensUsed: varchar("tokens_used"), // AI tokens consumed
  responseTime: varchar("response_time"), // Response time in ms
  createdAt: timestamp("created_at").defaultNow(),
});

// Billing sessions table
export const billingSessions = pgTable("billing_sessions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: uuid("session_id").notNull().references(() => chatSessions.id, { onDelete: "cascade" }),
  therapistUserId: varchar("therapist_user_id").references(() => users.id),
  startTime: timestamp("start_time").defaultNow(),
  endTime: timestamp("end_time"),
  duration: varchar("duration"), // in minutes
  messageCount: varchar("message_count").default("0"),
  aiTokensUsed: varchar("ai_tokens_used").default("0"),
  therapistRate: varchar("therapist_rate").default("75.00"), // per hour rate
  calculatedPayout: varchar("calculated_payout").default("0.00"),
  status: varchar("status", { enum: ["active", "completed", "billed"] }).default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Session analytics table
export const sessionAnalytics = pgTable("session_analytics", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: uuid("session_id").notNull().references(() => chatSessions.id, { onDelete: "cascade" }),
  userSatisfactionScore: varchar("user_satisfaction_score"), // 1-5 rating
  aiResponseQuality: varchar("ai_response_quality"), // 1-5 rating
  therapistEngagement: varchar("therapist_engagement"), // 1-5 rating
  sessionOutcome: varchar("session_outcome", { enum: ["resolved", "ongoing", "escalated", "abandoned"] }),
  emergencyDetected: boolean("emergency_detected").default(false),
  crisisInterventions: varchar("crisis_interventions").default("0"),
  followUpRequired: boolean("follow_up_required").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Mood tracking table
export const moodEntries = pgTable("mood_entries", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  mood: varchar("mood", { enum: ["very_sad", "sad", "neutral", "happy", "very_happy"] }).notNull(),
  energy: varchar("energy", { enum: ["very_low", "low", "moderate", "high", "very_high"] }),
  notes: text("notes"),
  date: varchar("date").notNull(), // YYYY-MM-DD format
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  chatSessions: many(chatSessions),
  moodEntries: many(moodEntries),
}));

export const chatSessionsRelations = relations(chatSessions, ({ one, many }) => ({
  user: one(users, {
    fields: [chatSessions.userId],
    references: [users.id],
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  session: one(chatSessions, {
    fields: [messages.sessionId],
    references: [chatSessions.id],
  }),
}));

export const billingSessionsRelations = relations(billingSessions, ({ one }) => ({
  session: one(chatSessions, {
    fields: [billingSessions.sessionId],
    references: [chatSessions.id],
  }),
  therapist: one(users, {
    fields: [billingSessions.therapistUserId],
    references: [users.id],
  }),
}));

export const sessionAnalyticsRelations = relations(sessionAnalytics, ({ one }) => ({
  session: one(chatSessions, {
    fields: [sessionAnalytics.sessionId],
    references: [chatSessions.id],
  }),
}));

export const moodEntriesRelations = relations(moodEntries, ({ one }) => ({
  user: one(users, {
    fields: [moodEntries.userId],
    references: [users.id],
  }),
}));

// Mood goals table
export const moodGoals = pgTable("mood_goals", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  goalType: varchar("goal_type", { length: 100 }).notNull(),
  targetValue: varchar("target_value"),
  currentProgress: varchar("current_progress").default("0"),
  status: varchar("status", { enum: ["active", "completed", "paused"] }).default("active"),
  targetDate: varchar("target_date"), // YYYY-MM-DD format
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});



// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const insertChatSessionSchema = createInsertSchema(chatSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertMoodGoalSchema = createInsertSchema(moodGoals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const inviteTherapistSchema = z.object({
  therapistName: z.string().min(1, "Therapist name is required"),
  therapistEmail: z.string().email("Valid email is required").optional(),
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type MoodGoal = typeof moodGoals.$inferSelect;
export type InsertMoodGoal = typeof moodGoals.$inferInsert;

// User profiles table
export const userProfiles = pgTable("user_profiles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio"),
  preferences: text("preferences"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Therapist profiles table  
export const therapistProfiles = pgTable("therapist_profiles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 255 }),
  licenseNumber: varchar("license_number", { length: 100 }),
  specialty: varchar("specialty", { length: 500 }),
  bio: text("bio"),
  availability: jsonb("availability"),
  hourlyRate: varchar("hourly_rate").default("75.00"),
  weeklyHours: varchar("weekly_hours").default("40"),
  preferredSchedule: text("preferred_schedule"), // JSON string for schedule preferences
  emergencyContact: text("emergency_contact"), // JSON string for emergency contact info
  bankingInfo: text("banking_info"), // JSON string for payout information
  taxId: varchar("tax_id"), // For tax purposes
  phone: varchar("phone"),
  address: text("address"),
  applicationStatus: varchar("application_status", { 
    enum: ["not_started", "pending_review", "approved", "rejected"] 
  }).default("not_started"),
  isVerified: boolean("is_verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Therapist table for registration (keeping for backward compatibility)
export const therapists = pgTable("therapists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  email: varchar("email").unique(),
  licenseNumber: varchar("license_number"),
  specialty: varchar("specialty"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Journal entries table
export const journalEntries = pgTable("journal_entries", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  mood: varchar("mood", { enum: ["very_sad", "sad", "neutral", "happy", "very_happy"] }),
  tags: text("tags").array(), // Array of tags
  isPrivate: boolean("is_private").default(true),
  date: varchar("date").notNull(), // YYYY-MM-DD format
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Habit tracking table
export const habitEntries = pgTable("habit_entries", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  habitName: varchar("habit_name", { length: 255 }).notNull(),
  habitType: varchar("habit_type", { enum: ["daily", "weekly", "custom"] }).default("daily"),
  description: text("description"),
  targetFrequency: varchar("target_frequency").default("1"), // times per day/week
  currentStreak: varchar("current_streak").default("0"),
  longestStreak: varchar("longest_streak").default("0"),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  date: varchar("date").notNull(), // YYYY-MM-DD format
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Breathing exercises table
export const breathingExercises = pgTable("breathing_exercises", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  duration: varchar("duration").notNull(), // in seconds
  inhaleTime: varchar("inhale_time").default("4"), // seconds
  holdTime: varchar("hold_time").default("4"), // seconds
  exhaleTime: varchar("exhale_time").default("4"), // seconds
  cycles: varchar("cycles").default("4"), // number of breath cycles
  difficulty: varchar("difficulty", { enum: ["beginner", "intermediate", "advanced"] }).default("beginner"),
  category: varchar("category", { length: 100 }).default("relaxation"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Breathing exercise sessions table
export const breathingSessions = pgTable("breathing_sessions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  exerciseId: uuid("exercise_id").notNull().references(() => breathingExercises.id, { onDelete: "cascade" }),
  duration: varchar("duration").notNull(), // actual duration in seconds
  completedCycles: varchar("completed_cycles").default("0"),
  satisfaction: varchar("satisfaction", { enum: ["1", "2", "3", "4", "5"] }), // 1-5 rating
  notes: text("notes"),
  date: varchar("date").notNull(), // YYYY-MM-DD format
  createdAt: timestamp("created_at").defaultNow(),
});

// Wellness resources table
export const wellnessResources = pgTable("wellness_resources", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  content: text("content").notNull(),
  category: varchar("category", { length: 100 }).notNull(), // anxiety, depression, stress, etc.
  resourceType: varchar("resource_type", { enum: ["article", "exercise", "video", "audio", "tool"] }).notNull(),
  tags: text("tags").array(),
  difficulty: varchar("difficulty", { enum: ["beginner", "intermediate", "advanced"] }).default("beginner"),
  duration: varchar("duration"), // estimated reading/completion time
  author: varchar("author", { length: 255 }),
  externalUrl: varchar("external_url", { length: 500 }), // optional external link
  isPublished: boolean("is_published").default(true),
  viewCount: varchar("view_count").default("0"),
  rating: varchar("rating").default("0"), // average rating
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User resource interactions table
export const userResourceInteractions = pgTable("user_resource_interactions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  resourceId: uuid("resource_id").notNull().references(() => wellnessResources.id, { onDelete: "cascade" }),
  interactionType: varchar("interaction_type", { enum: ["view", "like", "bookmark", "complete"] }).notNull(),
  rating: varchar("rating", { enum: ["1", "2", "3", "4", "5"] }), // user rating
  notes: text("notes"),
  progress: varchar("progress").default("0"), // completion percentage
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment transactions table
export const paymentTransactions = pgTable("payment_transactions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  therapistUserId: varchar("therapist_user_id").references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").references(() => chatSessions.id, { onDelete: "cascade" }),
  stripePaymentIntentId: varchar("stripe_payment_intent_id").unique(),
  amount: varchar("amount").notNull(), // in cents
  currency: varchar("currency").default("usd"),
  therapistPayout: varchar("therapist_payout"), // amount for therapist in cents
  platformFee: varchar("platform_fee"), // platform commission in cents
  status: varchar("status", { enum: ["pending", "processing", "succeeded", "failed", "canceled"] }).default("pending"),
  paymentMethod: varchar("payment_method"),
  description: text("description"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Therapist payout tracking table
export const therapistPayouts = pgTable("therapist_payouts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  therapistUserId: varchar("therapist_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  stripeTransferId: varchar("stripe_transfer_id").unique(),
  amount: varchar("amount").notNull(), // in cents
  currency: varchar("currency").default("usd"),
  sessionIds: text("session_ids").array(), // sessions included in this payout
  payoutPeriodStart: timestamp("payout_period_start"),
  payoutPeriodEnd: timestamp("payout_period_end"),
  status: varchar("status", { enum: ["pending", "processing", "paid", "failed"] }).default("pending"),
  failureReason: text("failure_reason"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Add the missing relations after all tables are defined
export const moodGoalsRelations = relations(moodGoals, ({ one }) => ({
  user: one(users, {
    fields: [moodGoals.userId],
    references: [users.id],
  }),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one }) => ({
  user: one(users, {
    fields: [journalEntries.userId],
    references: [users.id],
  }),
}));

export const habitEntriesRelations = relations(habitEntries, ({ one }) => ({
  user: one(users, {
    fields: [habitEntries.userId],
    references: [users.id],
  }),
}));

export const breathingSessionsRelations = relations(breathingSessions, ({ one }) => ({
  user: one(users, {
    fields: [breathingSessions.userId],
    references: [users.id],
  }),
  exercise: one(breathingExercises, {
    fields: [breathingSessions.exerciseId],
    references: [breathingExercises.id],
  }),
}));

export const userResourceInteractionsRelations = relations(userResourceInteractions, ({ one }) => ({
  user: one(users, {
    fields: [userResourceInteractions.userId],
    references: [users.id],
  }),
  resource: one(wellnessResources, {
    fields: [userResourceInteractions.resourceId],
    references: [wellnessResources.id],
  }),
}));

// All types at the end after tables are defined
export type Therapist = typeof therapists.$inferSelect;
export type InsertTherapist = typeof therapists.$inferInsert;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = typeof userProfiles.$inferInsert;
export type TherapistProfile = typeof therapistProfiles.$inferSelect;
export type InsertTherapistProfile = typeof therapistProfiles.$inferInsert;
export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;
export type ChatSession = typeof chatSessions.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type BillingSession = typeof billingSessions.$inferSelect;
export type InsertBillingSession = typeof billingSessions.$inferInsert;
export type SessionAnalytics = typeof sessionAnalytics.$inferSelect;
export type InsertSessionAnalytics = typeof sessionAnalytics.$inferInsert;

// Extended types for UI
export type ChatSessionWithMessages = ChatSession & {
  messages: Message[];
};

export type InviteTherapist = z.infer<typeof inviteTherapistSchema>;

// New wellness feature types
export type JournalEntry = typeof journalEntries.$inferSelect;
export type InsertJournalEntry = typeof journalEntries.$inferInsert;
export type HabitEntry = typeof habitEntries.$inferSelect;
export type InsertHabitEntry = typeof habitEntries.$inferInsert;
export type BreathingExercise = typeof breathingExercises.$inferSelect;
export type InsertBreathingExercise = typeof breathingExercises.$inferInsert;
export type BreathingSession = typeof breathingSessions.$inferSelect;
export type InsertBreathingSession = typeof breathingSessions.$inferInsert;
export type WellnessResource = typeof wellnessResources.$inferSelect;
export type InsertWellnessResource = typeof wellnessResources.$inferInsert;
export type UserResourceInteraction = typeof userResourceInteractions.$inferSelect;
export type InsertUserResourceInteraction = typeof userResourceInteractions.$inferInsert;

// Insert schemas for new features
export const insertJournalEntrySchema = createInsertSchema(journalEntries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHabitEntrySchema = createInsertSchema(habitEntries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBreathingSessionSchema = createInsertSchema(breathingSessions).omit({
  id: true,
  createdAt: true,
});

export const insertWellnessResourceSchema = createInsertSchema(wellnessResources).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserResourceInteractionSchema = createInsertSchema(userResourceInteractions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Mood tracking types
export type MoodEntry = typeof moodEntries.$inferSelect;
export type InsertMoodEntry = typeof moodEntries.$inferInsert;
export const insertMoodEntrySchema = createInsertSchema(moodEntries).omit({
  id: true,
  createdAt: true,
});

// Payment and payout types
export type PaymentTransaction = typeof paymentTransactions.$inferSelect;
export type InsertPaymentTransaction = typeof paymentTransactions.$inferInsert;
export type TherapistPayout = typeof therapistPayouts.$inferSelect;
export type InsertTherapistPayout = typeof therapistPayouts.$inferInsert;

export const insertPaymentTransactionSchema = createInsertSchema(paymentTransactions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTherapistPayoutSchema = createInsertSchema(therapistPayouts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
