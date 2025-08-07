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

export const moodGoalsRelations = relations(moodGoals, ({ one }) => ({
  user: one(users, {
    fields: [moodGoals.userId],
    references: [users.id],
  }),
}));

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

// Mood tracking types
export type MoodEntry = typeof moodEntries.$inferSelect;
export type InsertMoodEntry = typeof moodEntries.$inferInsert;
export const insertMoodEntrySchema = createInsertSchema(moodEntries).omit({
  id: true,
  createdAt: true,
});
