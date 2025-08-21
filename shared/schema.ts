import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, date, boolean, jsonb, decimal } from "drizzle-orm/pg-core";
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
  status: varchar("status").notNull().default('verified'), // 'verified' immediately - no verification period
  reward: integer("reward").notNull().default(500),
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
  riskType: varchar("risk_type").notNull(), // 'ip_limit', 'device_limit', 'suspicious_activity', 'referral_abuse', 'rapid_earning'
  riskLevel: varchar("risk_level").notNull(), // 'low', 'medium', 'high', 'critical'
  details: jsonb("details"),
  action: varchar("action"), // 'warning', 'temporary_ban', 'permanent_ban', 'coins_frozen', 'account_review'
  actionTaken: boolean("action_taken").notNull().default(false),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"), // admin user id
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Fraud patterns tracking
export const fraudPatterns = pgTable("fraud_patterns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patternType: varchar("pattern_type").notNull(), // 'ip_cluster', 'device_cluster', 'referral_ring', 'rapid_completion'
  identifiers: jsonb("identifiers").notNull(), // IPs, device IDs, user IDs involved
  severity: varchar("severity").notNull(), // 'low', 'medium', 'high', 'critical'
  affectedUsers: integer("affected_users").notNull().default(0),
  totalCoinsInvolved: integer("total_coins_involved").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  detectedAt: timestamp("detected_at").notNull().default(sql`now()`),
  resolvedAt: timestamp("resolved_at")
});

// Account verification logs
export const accountVerification = pgTable("account_verification", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  verificationType: varchar("verification_type").notNull(), // 'telegram_check', 'ip_verification', 'device_verification', 'activity_verification'
  verificationStatus: varchar("verification_status").notNull(), // 'pending', 'verified', 'failed', 'suspicious'
  verificationData: jsonb("verification_data"),
  riskScore: integer("risk_score").notNull().default(0), // 0-100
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

// SOCIAL CONNECTION NETWORK SCHEMA
// ================================

// Social connections table for friend requests and connections
export const socialConnections = pgTable("social_connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requesterId: varchar("requester_id").notNull().references(() => users.id),
  receiverId: varchar("receiver_id").notNull().references(() => users.id),
  status: varchar("status").notNull().default('pending'), // 'pending', 'accepted', 'rejected', 'blocked'
  connectionType: varchar("connection_type").notNull().default('friend'), // 'friend', 'challenge_partner'
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`)
});

// Social challenges table for group competitions
export const socialChallenges = pgTable("social_challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  creatorId: varchar("creator_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  challengeType: varchar("challenge_type").notNull(), // 'spin_count', 'daily_streak', 'task_completion', 'rc_earning'
  goalTarget: integer("goal_target").notNull(), // Target number (spins, days, tasks, RC)
  duration: integer("duration").notNull(), // Duration in days
  reward: integer("reward").notNull(), // RC reward for winner
  maxParticipants: integer("max_participants").notNull().default(10),
  isPrivate: boolean("is_private").notNull().default(false), // Private challenges only for friends
  status: varchar("status").notNull().default('active'), // 'active', 'completed', 'cancelled'
  startDate: timestamp("start_date").notNull().default(sql`now()`),
  endDate: timestamp("end_date").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`)
});

// Challenge participants table
export const challengeParticipants = pgTable("challenge_participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  challengeId: varchar("challenge_id").notNull().references(() => socialChallenges.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  progress: integer("progress").notNull().default(0), // Current progress towards goal
  isCompleted: boolean("is_completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  rank: integer("rank"), // Final rank when challenge completes
  rewardClaimed: boolean("reward_claimed").notNull().default(false),
  joinedAt: timestamp("joined_at").notNull().default(sql`now()`)
});

// Challenge progress tracking for real-time leaderboards
export const challengeProgress = pgTable("challenge_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  challengeId: varchar("challenge_id").notNull().references(() => socialChallenges.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  progressType: varchar("progress_type").notNull(), // 'spin', 'task', 'daily_check', 'rc_earned'
  amount: integer("amount").notNull(), // Amount added to progress
  recordedAt: timestamp("recorded_at").notNull().default(sql`now()`)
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
  accountVerifications: many(accountVerification),
  chatMessages: many(chatMessages),
  communityPosts: many(communityPosts),
  postLikes: many(postLikes),
  postReplies: many(postReplies),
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

export const accountVerificationRelations = relations(accountVerification, ({ one }) => ({
  user: one(users, {
    fields: [accountVerification.userId],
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

// Chat Messages Schema
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  username: text("username").notNull(),
  message: text("message").notNull(),
  messageType: varchar("message_type").notNull().default('text'), // 'text', 'system', 'achievement'
  isGlobal: boolean("is_global").notNull().default(true),
  roomId: varchar("room_id").notNull().default('global'),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Community Posts Schema
export const communityPosts = pgTable("community_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  username: text("username").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  postType: varchar("post_type").notNull().default('tip'), // 'tip', 'achievement', 'question', 'celebration'
  likes: integer("likes").notNull().default(0),
  replies: integer("replies").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Post Likes Schema
export const postLikes = pgTable("post_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => communityPosts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Post Replies Schema
export const postReplies = pgTable("post_replies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => communityPosts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  username: text("username").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Relations for chat and community
export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id]
  })
}));

export const communityPostsRelations = relations(communityPosts, ({ one, many }) => ({
  user: one(users, {
    fields: [communityPosts.userId],
    references: [users.id]
  }),
  likes: many(postLikes),
  replies: many(postReplies)
}));

export const postLikesRelations = relations(postLikes, ({ one }) => ({
  post: one(communityPosts, {
    fields: [postLikes.postId],
    references: [communityPosts.id]
  }),
  user: one(users, {
    fields: [postLikes.userId],
    references: [users.id]
  })
}));

export const postRepliesRelations = relations(postReplies, ({ one }) => ({
  post: one(communityPosts, {
    fields: [postReplies.postId],
    references: [communityPosts.id]
  }),
  user: one(users, {
    fields: [postReplies.userId],
    references: [users.id]
  })
}));

// Insert schemas for chat and community
export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true
});

export const insertCommunityPostSchema = createInsertSchema(communityPosts).omit({
  id: true,
  createdAt: true,
  likes: true,
  replies: true
});

export const insertPostReplySchema = createInsertSchema(postReplies).omit({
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

// Chat and Community Types
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type CommunityPost = typeof communityPosts.$inferSelect;
export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type PostLike = typeof postLikes.$inferSelect;
export type PostReply = typeof postReplies.$inferSelect;
export type InsertPostReply = z.infer<typeof insertPostReplySchema>;

// Anti-Fraud Types
export type FraudPattern = typeof fraudPatterns.$inferSelect;
export type AccountVerification = typeof accountVerification.$inferSelect;

// Redemption Audit Trail Schema
export const redemptionAudit = pgTable("redemption_audit", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  redemptionId: varchar("redemption_id").notNull().references(() => redemptions.id),
  previousStatus: varchar("previous_status").notNull(),
  newStatus: varchar("new_status").notNull(),
  adminNotes: text("admin_notes"),
  updatedBy: varchar("updated_by"), // admin user ID or system
  paymentReference: text("payment_reference"), // transaction ID, UPI ref, etc.
  failureReason: text("failure_reason"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

export const redemptionAuditRelations = relations(redemptionAudit, ({ one }) => ({
  redemption: one(redemptions, {
    fields: [redemptionAudit.redemptionId],
    references: [redemptions.id]
  })
}));

export const insertRedemptionAuditSchema = createInsertSchema(redemptionAudit).omit({
  id: true,
  createdAt: true
});

export type RedemptionAudit = typeof redemptionAudit.$inferSelect;
export type InsertRedemptionAudit = z.infer<typeof insertRedemptionAuditSchema>;

// SPONSORED TASK MARKETPLACE SCHEMA
// ================================

// Brand Management for Sponsored Task Marketplace
export const brands = pgTable("brands", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: varchar("company_name").notNull(),
  businessEmail: varchar("business_email").notNull().unique(),
  contactPerson: varchar("contact_person").notNull(),
  phone: varchar("phone"),
  website: varchar("website"),
  industry: varchar("industry"),
  companySize: varchar("company_size"), // startup, small, medium, large, enterprise
  logoUrl: varchar("logo_url"),
  description: text("description"),
  
  // Verification and Status
  isVerified: boolean("is_verified").default(false),
  verificationStatus: varchar("verification_status").default("pending"), // pending, approved, rejected
  verificationNotes: text("verification_notes"),
  
  // Billing and Limits
  accountBalance: integer("account_balance").default(0), // in cents
  creditLimit: integer("credit_limit").default(0),
  totalSpent: integer("total_spent").default(0),
  
  // Access and Permissions
  isActive: boolean("is_active").default(true),
  tier: varchar("tier").default("basic"), // basic, premium, enterprise
  
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const brandUsers = pgTable("brand_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  brandId: varchar("brand_id").notNull().references(() => brands.id),
  email: varchar("email").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  role: varchar("role").default("admin"), // admin, manager, viewer
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Sponsored Campaigns and Tasks
export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  brandId: varchar("brand_id").notNull().references(() => brands.id),
  name: varchar("name").notNull(),
  description: text("description"),
  
  // Campaign Settings
  budget: integer("budget").notNull(), // Total budget in cents
  spentAmount: integer("spent_amount").default(0),
  costPerCompletion: integer("cost_per_completion").notNull(), // Price per task completion
  
  // Targeting
  targetAudience: jsonb("target_audience").default({}), // demographics, interests, etc.
  maxCompletions: integer("max_completions"), // Total completions allowed
  maxCompletionsPerUser: integer("max_completions_per_user").default(1),
  
  // Timing
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  
  // Status and Approval
  status: varchar("status").default("draft"), // draft, pending_approval, active, paused, completed, cancelled
  approvalStatus: varchar("approval_status").default("pending"), // pending, approved, rejected
  approvalNotes: text("approval_notes"),
  
  // Performance Tracking
  totalCompletions: integer("total_completions").default(0),
  totalViews: integer("total_views").default(0),
  conversionRate: decimal("conversion_rate", { precision: 5, scale: 2 }).default("0.00"),
  
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sponsoredTasks = pgTable("sponsored_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  
  // Task Details (extending regular tasks for sponsored content)
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  instructions: text("instructions"),
  
  // Task Type and Requirements
  taskType: varchar("task_type").notNull(), // social_follow, app_download, survey, website_visit, video_watch
  platform: varchar("platform"), // instagram, youtube, telegram, website, etc.
  targetUrl: varchar("target_url"),
  
  // Verification Requirements
  verificationMethod: varchar("verification_method").notNull(), // automatic, screenshot, manual_review
  verificationData: jsonb("verification_data").default({}),
  
  // Rewards and Completion
  rewardCoins: integer("reward_coins").notNull(),
  timeToComplete: integer("time_to_complete"), // in seconds
  difficultyLevel: varchar("difficulty_level").default("easy"), // easy, medium, hard
  
  // Creative Assets
  imageUrl: varchar("image_url"),
  videoUrl: varchar("video_url"),
  additionalAssets: jsonb("additional_assets").default({}),
  
  // Status
  isActive: boolean("is_active").default(true),
  priority: integer("priority").default(0), // Higher number = higher priority
  
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Campaign Performance and Analytics
export const campaignAnalytics = pgTable("campaign_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  date: date("date").notNull(),
  
  // Daily Performance Metrics
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  completions: integer("completions").default(0),
  uniqueUsers: integer("unique_users").default(0),
  
  // Financial Metrics
  dailySpend: integer("daily_spend").default(0),
  costPerClick: decimal("cost_per_click", { precision: 8, scale: 2 }).default("0.00"),
  costPerCompletion: decimal("cost_per_completion", { precision: 8, scale: 2 }).default("0.00"),
  
  // Quality Metrics
  completionRate: decimal("completion_rate", { precision: 5, scale: 2 }).default("0.00"),
  userSatisfactionScore: decimal("user_satisfaction_score", { precision: 3, scale: 2 }).default("0.00"),
  
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

// User interactions with sponsored content
export const sponsoredTaskCompletions = pgTable("sponsored_task_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  sponsoredTaskId: varchar("sponsored_task_id").notNull().references(() => sponsoredTasks.id),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  
  // Completion Details
  status: varchar("status").default("pending"), // pending, verified, rejected, failed
  verificationData: jsonb("verification_data").default({}),
  rewardClaimed: boolean("reward_claimed").default(false),
  coinsAwarded: integer("coins_awarded").default(0),
  
  // Quality and Fraud Detection
  qualityScore: decimal("quality_score", { precision: 3, scale: 2 }).default("0.00"),
  suspiciousActivity: boolean("suspicious_activity").default(false),
  
  // Timing
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  verifiedAt: timestamp("verified_at"),
  
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

// Brand billing and transactions
export const brandTransactions = pgTable("brand_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  brandId: varchar("brand_id").notNull().references(() => brands.id),
  campaignId: varchar("campaign_id").references(() => campaigns.id),
  
  // Transaction Details
  type: varchar("type").notNull(), // credit, debit, refund, fee
  amount: integer("amount").notNull(), // in cents
  description: text("description").notNull(),
  
  // Payment Integration
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  stripeInvoiceId: varchar("stripe_invoice_id"),
  
  // Status
  status: varchar("status").default("pending"), // pending, completed, failed, refunded
  
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  processedAt: timestamp("processed_at"),
});

// Advanced Task Verification Schema
export const taskSubmissions = pgTable("task_submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  taskId: varchar("task_id").notNull().references(() => tasks.id),
  submissionType: varchar("submission_type").notNull(), // 'auto', 'proof', 'quiz', 'social_verify'
  submissionData: jsonb("submission_data"), // Screenshots, answers, social handles
  verificationStatus: varchar("verification_status").notNull().default('pending'), // 'pending', 'verified', 'rejected', 'requires_review'
  verificationNotes: text("verification_notes"),
  verifiedBy: varchar("verified_by"), // admin or 'system'
  rewardClaimed: boolean("reward_claimed").notNull().default(false),
  submittedAt: timestamp("submitted_at").notNull().default(sql`now()`),
  verifiedAt: timestamp("verified_at")
});

export const taskVerificationRules = pgTable("task_verification_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id),
  verificationType: varchar("verification_type").notNull(), // 'telegram_join', 'social_follow', 'website_visit', 'quiz', 'time_based'
  verificationConfig: jsonb("verification_config").notNull(), // Configuration for each type
  isRequired: boolean("is_required").notNull().default(true),
  weight: integer("weight").notNull().default(100), // Importance for partial verification
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

export const quizQuestions = pgTable("quiz_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id),
  question: text("question").notNull(),
  questionType: varchar("question_type").notNull(), // 'multiple_choice', 'text', 'true_false'
  options: jsonb("options"), // For multiple choice
  correctAnswer: text("correct_answer").notNull(),
  points: integer("points").notNull().default(10),
  orderIndex: integer("order_index").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true)
});

export const socialVerifications = pgTable("social_verifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  taskId: varchar("task_id").notNull().references(() => tasks.id),
  platform: varchar("platform").notNull(), // 'twitter', 'youtube', 'instagram', 'facebook'
  action: varchar("action").notNull(), // 'follow', 'like', 'subscribe', 'share'
  targetHandle: text("target_handle").notNull(),
  userHandle: text("user_handle"),
  verificationMethod: varchar("verification_method").notNull(), // 'api_check', 'screenshot', 'manual'
  verificationData: jsonb("verification_data"),
  status: varchar("status").notNull().default('pending'), // 'pending', 'verified', 'failed'
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  verifiedAt: timestamp("verified_at")
});

// Relations for advanced verification
export const taskSubmissionsRelations = relations(taskSubmissions, ({ one }) => ({
  user: one(users, {
    fields: [taskSubmissions.userId],
    references: [users.id]
  }),
  task: one(tasks, {
    fields: [taskSubmissions.taskId],
    references: [tasks.id]
  })
}));

export const taskVerificationRulesRelations = relations(taskVerificationRules, ({ one }) => ({
  task: one(tasks, {
    fields: [taskVerificationRules.taskId],
    references: [tasks.id]
  })
}));

export const quizQuestionsRelations = relations(quizQuestions, ({ one }) => ({
  task: one(tasks, {
    fields: [quizQuestions.taskId],
    references: [tasks.id]
  })
}));

export const socialVerificationsRelations = relations(socialVerifications, ({ one }) => ({
  user: one(users, {
    fields: [socialVerifications.userId],
    references: [users.id]
  }),
  task: one(tasks, {
    fields: [socialVerifications.taskId],
    references: [tasks.id]
  })
}));

// Insert schemas for advanced verification
export const insertTaskSubmissionSchema = createInsertSchema(taskSubmissions).omit({
  id: true,
  submittedAt: true
});

export const insertTaskVerificationRuleSchema = createInsertSchema(taskVerificationRules).omit({
  id: true,
  createdAt: true
});

export const insertQuizQuestionSchema = createInsertSchema(quizQuestions).omit({
  id: true
});

export const insertSocialVerificationSchema = createInsertSchema(socialVerifications).omit({
  id: true,
  createdAt: true
});

// Advanced verification types
export type TaskSubmission = typeof taskSubmissions.$inferSelect;
export type InsertTaskSubmission = z.infer<typeof insertTaskSubmissionSchema>;
export type TaskVerificationRule = typeof taskVerificationRules.$inferSelect;
export type InsertTaskVerificationRule = z.infer<typeof insertTaskVerificationRuleSchema>;
export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type InsertQuizQuestion = z.infer<typeof insertQuizQuestionSchema>;
export type SocialVerification = typeof socialVerifications.$inferSelect;
export type InsertSocialVerification = z.infer<typeof insertSocialVerificationSchema>;

// Social Connection Network Types
export const insertSocialConnectionSchema = createInsertSchema(socialConnections).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertSocialChallengeSchema = createInsertSchema(socialChallenges).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertChallengeParticipantSchema = createInsertSchema(challengeParticipants).omit({
  id: true,
  joinedAt: true
});

export const insertChallengeProgressSchema = createInsertSchema(challengeProgress).omit({
  id: true,
  recordedAt: true
});

export type SocialConnection = typeof socialConnections.$inferSelect;
export type InsertSocialConnection = z.infer<typeof insertSocialConnectionSchema>;
export type SocialChallenge = typeof socialChallenges.$inferSelect;
export type InsertSocialChallenge = z.infer<typeof insertSocialChallengeSchema>;
export type ChallengeParticipant = typeof challengeParticipants.$inferSelect;
export type InsertChallengeParticipant = z.infer<typeof insertChallengeParticipantSchema>;
export type ChallengeProgress = typeof challengeProgress.$inferSelect;
export type InsertChallengeProgress = z.infer<typeof insertChallengeProgressSchema>;

// Analytics Schema
export const analyticsEvents = pgTable("analytics_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  eventType: varchar("event_type").notNull(), // 'spin', 'task_complete', 'daily_checkin', 'referral', 'redemption', 'login'
  eventData: jsonb("event_data"), // Additional event metadata
  coinValue: integer("coin_value").default(0), // Coins gained/spent in this event
  platform: varchar("platform").default('telegram'), // 'telegram', 'web'
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

export const dailyStats = pgTable("daily_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: date("date").notNull(),
  activeUsers: integer("active_users").notNull().default(0),
  newUsers: integer("new_users").notNull().default(0),
  totalSpins: integer("total_spins").notNull().default(0),
  totalTaskCompletions: integer("total_task_completions").notNull().default(0),
  totalReferrals: integer("total_referrals").notNull().default(0),
  totalRedemptions: integer("total_redemptions").notNull().default(0),
  coinsIssued: integer("coins_issued").notNull().default(0),
  coinsRedeemed: integer("coins_redeemed").notNull().default(0),
  revenue: decimal("revenue").default('0'), // In platform currency
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

export const userRetention = pgTable("user_retention", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  registrationDate: date("registration_date").notNull(),
  day1: boolean("day1").default(false),
  day3: boolean("day3").default(false),
  day7: boolean("day7").default(false),
  day30: boolean("day30").default(false),
  lastActiveDate: date("last_active_date"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Analytics Relations
export const analyticsEventsRelations = relations(analyticsEvents, ({ one }) => ({
  user: one(users, {
    fields: [analyticsEvents.userId],
    references: [users.id]
  })
}));

export const userRetentionRelations = relations(userRetention, ({ one }) => ({
  user: one(users, {
    fields: [userRetention.userId],
    references: [users.id]
  })
}));

// Analytics Insert Schemas
export const insertAnalyticsEventSchema = createInsertSchema(analyticsEvents).omit({
  id: true,
  createdAt: true
});

export const insertDailyStatsSchema = createInsertSchema(dailyStats).omit({
  id: true,
  createdAt: true
});

export const insertUserRetentionSchema = createInsertSchema(userRetention).omit({
  id: true,
  createdAt: true
});

// Analytics Types
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsEvent = z.infer<typeof insertAnalyticsEventSchema>;
export type DailyStats = typeof dailyStats.$inferSelect;
export type InsertDailyStats = z.infer<typeof insertDailyStatsSchema>;
export type UserRetention = typeof userRetention.$inferSelect;
export type InsertUserRetention = z.infer<typeof insertUserRetentionSchema>;

// SPONSORED MARKETPLACE RELATIONS
// ===============================

export const brandsRelations = relations(brands, ({ many }) => ({
  campaigns: many(campaigns),
  brandUsers: many(brandUsers),
  transactions: many(brandTransactions)
}));

export const brandUsersRelations = relations(brandUsers, ({ one }) => ({
  brand: one(brands, {
    fields: [brandUsers.brandId],
    references: [brands.id]
  })
}));

export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  brand: one(brands, {
    fields: [campaigns.brandId],
    references: [brands.id]
  }),
  sponsoredTasks: many(sponsoredTasks),
  completions: many(sponsoredTaskCompletions),
  analytics: many(campaignAnalytics),
  transactions: many(brandTransactions)
}));

export const sponsoredTasksRelations = relations(sponsoredTasks, ({ one, many }) => ({
  campaign: one(campaigns, {
    fields: [sponsoredTasks.campaignId],
    references: [campaigns.id]
  }),
  completions: many(sponsoredTaskCompletions)
}));

export const sponsoredTaskCompletionsRelations = relations(sponsoredTaskCompletions, ({ one }) => ({
  user: one(users, {
    fields: [sponsoredTaskCompletions.userId],
    references: [users.id]
  }),
  sponsoredTask: one(sponsoredTasks, {
    fields: [sponsoredTaskCompletions.sponsoredTaskId],
    references: [sponsoredTasks.id]
  }),
  campaign: one(campaigns, {
    fields: [sponsoredTaskCompletions.campaignId],
    references: [campaigns.id]
  })
}));

export const campaignAnalyticsRelations = relations(campaignAnalytics, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [campaignAnalytics.campaignId],
    references: [campaigns.id]
  })
}));

export const brandTransactionsRelations = relations(brandTransactions, ({ one }) => ({
  brand: one(brands, {
    fields: [brandTransactions.brandId],
    references: [brands.id]
  }),
  campaign: one(campaigns, {
    fields: [brandTransactions.campaignId],
    references: [campaigns.id]
  })
}));

// SPONSORED MARKETPLACE INSERT SCHEMAS
// ====================================

export const insertBrandSchema = createInsertSchema(brands).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertBrandUserSchema = createInsertSchema(brandUsers).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertSponsoredTaskSchema = createInsertSchema(sponsoredTasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertSponsoredTaskCompletionSchema = createInsertSchema(sponsoredTaskCompletions).omit({
  id: true,
  createdAt: true
});

export const insertCampaignAnalyticsSchema = createInsertSchema(campaignAnalytics).omit({
  id: true,
  createdAt: true
});

export const insertBrandTransactionSchema = createInsertSchema(brandTransactions).omit({
  id: true,
  createdAt: true
});

// SPONSORED MARKETPLACE TYPES
// ===========================

export type Brand = typeof brands.$inferSelect;
export type InsertBrand = z.infer<typeof insertBrandSchema>;
export type BrandUser = typeof brandUsers.$inferSelect;
export type InsertBrandUser = z.infer<typeof insertBrandUserSchema>;
export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type SponsoredTask = typeof sponsoredTasks.$inferSelect;
export type InsertSponsoredTask = z.infer<typeof insertSponsoredTaskSchema>;
export type SponsoredTaskCompletion = typeof sponsoredTaskCompletions.$inferSelect;
export type InsertSponsoredTaskCompletion = z.infer<typeof insertSponsoredTaskCompletionSchema>;
export type CampaignAnalytics = typeof campaignAnalytics.$inferSelect;
export type InsertCampaignAnalytics = z.infer<typeof insertCampaignAnalyticsSchema>;
export type BrandTransaction = typeof brandTransactions.$inferSelect;
export type InsertBrandTransaction = z.infer<typeof insertBrandTransactionSchema>;
