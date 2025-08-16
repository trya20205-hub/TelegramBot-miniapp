import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, jsonb, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  telegramId: varchar("telegram_id").notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  coins: integer("coins").notNull().default(0),
  level: integer("level").notNull().default(1),
  referralCode: varchar("referral_code").notNull().unique(),
  referredBy: varchar("referred_by"),
  ipAddress: text("ip_address"),
  deviceId: text("device_id"),
  dailyStreak: integer("daily_streak").notNull().default(0),
  lastDailyCheck: timestamp("last_daily_check"),
  totalReferrals: integer("total_referrals").notNull().default(0),
  pendingReferrals: integer("pending_referrals").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  isBanned: boolean("is_banned").notNull().default(false),
  banReason: text("ban_reason"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`)
});

// Spins table
export const spins = pgTable("spins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  reward: integer("reward").notNull(),
  rewardType: varchar("reward_type").notNull(), // 'coins', 'bonus_spin'
  spinDate: timestamp("spin_date").notNull().default(sql`now()`),
  isBonus: boolean("is_bonus").notNull().default(false)
});

// Tasks table
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  taskType: varchar("task_type").notNull(), // 'telegram_join', 'daily_checkin', 'referral'
  reward: integer("reward").notNull(),
  bonusSpins: integer("bonus_spins").notNull().default(0),
  channelUsername: text("channel_username"), // For telegram join tasks
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// User tasks completion
export const userTasks = pgTable("user_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  taskId: varchar("task_id").notNull().references(() => tasks.id),
  completedAt: timestamp("completed_at").notNull().default(sql`now()`),
  verified: boolean("verified").notNull().default(false),
  verifiedAt: timestamp("verified_at")
});

// Referrals table
export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerId: varchar("referrer_id").notNull().references(() => users.id),
  referredId: varchar("referred_id").notNull().references(() => users.id),
  status: varchar("status").notNull().default('pending'), // 'pending', 'verified', 'rejected'
  reward: integer("reward").notNull().default(1500),
  bonusSpins: integer("bonus_spins").notNull().default(1),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  verifiedAt: timestamp("verified_at")
});

// Daily check-ins
export const dailyCheckins = pgTable("daily_checkins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  streak: integer("streak").notNull().default(1),
  checkinDate: timestamp("checkin_date").notNull().default(sql`now()`),
  reward: integer("reward").notNull()
});

// Redemptions table
export const redemptions = pgTable("redemptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: varchar("type").notNull(), // 'mobile', 'gift_card', 'crypto'
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  coinsCost: integer("coins_cost").notNull(),
  status: varchar("status").notNull().default('pending'), // 'pending', 'processing', 'completed', 'rejected'
  details: jsonb("details"), // Mobile number, gift card preference, crypto wallet
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  processedAt: timestamp("processed_at")
});

// Anti-fraud tracking
export const fraudDetection = pgTable("fraud_detection", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  riskType: varchar("risk_type").notNull(), // 'ip_limit', 'device_limit', 'suspicious_activity'
  riskLevel: varchar("risk_level").notNull(), // 'low', 'medium', 'high'
  details: jsonb("details"),
  action: varchar("action"), // 'warning', 'temporary_ban', 'permanent_ban'
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Contest/Leaderboard tracking
export const contests = pgTable("contests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  prizes: jsonb("prizes"), // Array of prize objects
  isActive: boolean("is_active").notNull().default(true)
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  spins: many(spins),
  userTasks: many(userTasks),
  referralsMade: many(referrals, { relationName: "referrer" }),
  referralsReceived: many(referrals, { relationName: "referred" }),
  dailyCheckins: many(dailyCheckins),
  redemptions: many(redemptions),
  fraudDetections: many(fraudDetection),
  referrer: one(users, {
    fields: [users.referredBy],
    references: [users.referralCode]
  })
}));

export const spinsRelations = relations(spins, ({ one }) => ({
  user: one(users, {
    fields: [spins.userId],
    references: [users.id]
  })
}));

export const tasksRelations = relations(tasks, ({ many }) => ({
  userTasks: many(userTasks)
}));

export const userTasksRelations = relations(userTasks, ({ one }) => ({
  user: one(users, {
    fields: [userTasks.userId],
    references: [users.id]
  }),
  task: one(tasks, {
    fields: [userTasks.taskId],
    references: [tasks.id]
  })
}));

export const referralsRelations = relations(referrals, ({ one }) => ({
  referrer: one(users, {
    fields: [referrals.referrerId],
    references: [users.id],
    relationName: "referrer"
  }),
  referred: one(users, {
    fields: [referrals.referredId],
    references: [users.id],
    relationName: "referred"
  })
}));

export const dailyCheckinsRelations = relations(dailyCheckins, ({ one }) => ({
  user: one(users, {
    fields: [dailyCheckins.userId],
    references: [users.id]
  })
}));

export const redemptionsRelations = relations(redemptions, ({ one }) => ({
  user: one(users, {
    fields: [redemptions.userId],
    references: [users.id]
  })
}));

export const fraudDetectionRelations = relations(fraudDetection, ({ one }) => ({
  user: one(users, {
    fields: [fraudDetection.userId],
    references: [users.id]
  })
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertSpinSchema = createInsertSchema(spins).omit({
  id: true,
  spinDate: true
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true
});

export const insertUserTaskSchema = createInsertSchema(userTasks).omit({
  id: true,
  completedAt: true
});

export const insertReferralSchema = createInsertSchema(referrals).omit({
  id: true,
  createdAt: true
});

export const insertRedemptionSchema = createInsertSchema(redemptions).omit({
  id: true,
  createdAt: true
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Spin = typeof spins.$inferSelect;
export type InsertSpin = z.infer<typeof insertSpinSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type UserTask = typeof userTasks.$inferSelect;
export type InsertUserTask = z.infer<typeof insertUserTaskSchema>;
export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type DailyCheckin = typeof dailyCheckins.$inferSelect;
export type Redemption = typeof redemptions.$inferSelect;
export type InsertRedemption = z.infer<typeof insertRedemptionSchema>;
export type FraudDetection = typeof fraudDetection.$inferSelect;
export type Contest = typeof contests.$inferSelect;
