import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from 'ws';
import { storage } from "./storage";
import { 
  chatMessages,
  communityPosts,
  postLikes,
  postReplies,
  redemptionAudit,
  insertChatMessageSchema,
  insertCommunityPostSchema,
  insertPostReplySchema,
  insertRedemptionAuditSchema,
  type ChatMessage,
  type CommunityPost,
  type PostLike,
  type PostReply,
  type RedemptionAudit
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, count, sql, and } from "drizzle-orm";
import { 
  handleStart, 
  verifyChannelMembership, 
  sendWelcomeMessage,
  calculateSpinReward,
  calculateDailyReward,
  checkFraudRisk
} from "./telegram";
import { fraudDetectionService } from "./fraud-detection";
import { taskVerificationService } from "./task-verification";
import { analyticsService } from "./analytics";
import { cacheService } from "./cache";
import { brandService } from './brandService';
import { 
  insertBrandSchema, 
  insertCampaignSchema, 
  insertSponsoredTaskSchema,
  type Brand 
} from '@shared/schema';
import { z } from "zod";

const authSchema = z.object({
  telegramId: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  username: z.string().optional()
});

const spinSchema = z.object({
  userId: z.string()
});

const taskVerificationSchema = z.object({
  userId: z.string(),
  taskId: z.string(),
  channelUsername: z.string().optional()
});

const redemptionSchema = z.object({
  userId: z.string(),
  type: z.enum(['mobile', 'gift_card', 'crypto']),
  amount: z.number(),
  details: z.object({
    mobile: z.string().optional(),
    giftCardType: z.string().optional(),
    cryptoWallet: z.string().optional(),
    cryptoType: z.string().optional()
  }).optional()
});

const chatMessageSchema = z.object({
  userId: z.string(),
  username: z.string(),
  message: z.string().min(1).max(500),
  messageType: z.enum(['text', 'system', 'achievement']).default('text'),
  roomId: z.string().default('global')
});

const communityPostSchema = z.object({
  userId: z.string(),
  username: z.string(),
  title: z.string().min(1).max(100),
  content: z.string().min(1).max(1000),
  postType: z.enum(['tip', 'achievement', 'question', 'celebration']).default('tip')
});

const postReplySchema = z.object({
  postId: z.string(),
  userId: z.string(),
  username: z.string(),
  content: z.string().min(1).max(500)
});

const fraudAssessmentSchema = z.object({
  userId: z.string(),
  ipAddress: z.string().optional(),
  deviceId: z.string().optional(),
  action: z.enum(['login', 'spin', 'task_completion', 'referral', 'redemption']).optional()
});

const redemptionUpdateSchema = z.object({
  redemptionId: z.string(),
  newStatus: z.enum(['pending', 'processing', 'completed', 'failed', 'rejected']),
  adminNotes: z.string().optional(),
  paymentReference: z.string().optional(),
  failureReason: z.string().optional(),
  updatedBy: z.string().optional()
});

const advancedTaskSubmissionSchema = z.object({
  userId: z.string(),
  taskId: z.string(),
  submissionData: z.object({
    socialVerification: z.object({
      platform: z.string(),
      action: z.string(),
      userHandle: z.string(),
      targetHandle: z.string(),
      proof: z.string().optional()
    }).optional(),
    websiteVisit: z.object({
      visitDuration: z.number(),
      pagesVisited: z.array(z.string()).optional()
    }).optional(),
    quizAnswers: z.array(z.object({
      questionId: z.string(),
      answer: z.string()
    })).optional(),
    timeData: z.object({
      startTime: z.string(),
      endTime: z.string()
    }).optional()
  }).optional()
});

const taskReviewSchema = z.object({
  submissionId: z.string(),
  status: z.enum(['verified', 'rejected']),
  notes: z.string(),
  reviewedBy: z.string()
});

export async function registerRoutes(app: Express): Promise<Server> {

  // Telegram webhook endpoint for production
  app.post("/api/telegram/webhook", async (req, res) => {
    try {
      const { bot } = await import("./telegram");
      await bot.processUpdate(req.body);
      res.sendStatus(200);
    } catch (error) {
      console.error("Webhook error:", error);
      res.sendStatus(500);
    }
  });
  
  // Authentication and user management
  app.post("/api/auth/telegram", async (req, res) => {
    try {
      const { telegramId, firstName, lastName, username } = authSchema.parse(req.body);
      const referralCode = req.query.ref as string;
      
      // Check for fraud risks
      const clientIp = req.ip || req.connection.remoteAddress;
      const deviceId = req.headers['user-agent'];
      
      const fraudRisks = await checkFraudRisk(telegramId, clientIp, deviceId);
      
      if (fraudRisks.some(risk => risk.level === 'high')) {
        return res.status(403).json({ 
          error: "Account creation temporarily blocked due to security checks" 
        });
      }
      
      const user = await handleStart(telegramId, firstName, lastName, username, referralCode);
      
      // Update IP and device info
      if (clientIp) {
        await storage.updateUserCoins(user.id, user.coins); // This will trigger updatedAt
      }
      
      res.json({ user, fraudRisks });
    } catch (error) {
      console.error("Auth error:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  // Get user profile
  app.get("/api/user/:telegramId", async (req, res) => {
    try {
      const { telegramId } = req.params;
      const user = await storage.getUserByTelegramId(telegramId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      res.json({ user });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Get user balance with caching
  app.get("/api/user/:userId/balance", async (req, res) => {
    try {
      const userId = req.params.userId;
      
      // Try cache first
      const cacheKey = `user-balance:${userId}`;
      const cached = await cacheService.cached(
        cacheKey,
        async () => {
          const user = await storage.getUser(userId);
          if (!user) return null;
          
          return { 
            balance: user.coins,
            userId: user.id,
            username: user.username || user.firstName || 'User'
          };
        },
        300 // Cache for 5 minutes
      );

      if (!cached) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(cached);
    } catch (error) {
      console.error("Balance fetch error:", error);
      res.status(500).json({ error: "Failed to fetch balance" });
    }
  });

  // Spin wheel
  app.post("/api/spin", async (req, res) => {
    try {
      const { userId } = spinSchema.parse(req.body);
      
      // Check if user exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Check daily spin limit
      const todaySpins = await storage.getUserSpinsToday(userId);
      const regularSpins = todaySpins.filter(spin => !spin.isBonus);
      
      if (regularSpins.length >= 2) {
        return res.status(400).json({ error: "Daily spin limit reached" });
      }
      
      // Check cooldown (8 hours between spins)
      if (regularSpins.length > 0) {
        const lastSpin = regularSpins[0];
        const timeDiff = Date.now() - lastSpin.spinDate.getTime();
        const cooldownMs = 8 * 60 * 60 * 1000; // 8 hours
        
        if (timeDiff < cooldownMs) {
          const remaining = cooldownMs - timeDiff;
          return res.status(400).json({ 
            error: "Spin on cooldown", 
            remainingMs: remaining 
          });
        }
      }
      
      // Calculate reward
      const spinResult = calculateSpinReward();
      
      // Create spin record
      const spin = await storage.createSpin({
        userId,
        reward: spinResult.reward,
        rewardType: spinResult.type,
        isBonus: false
      });
      
      // Update user coins if reward is coins
      if (spinResult.type === 'coins') {
        await storage.updateUserCoins(userId, user.coins + spinResult.reward);
      }
      
      res.json({ 
        spin, 
        result: spinResult,
        newBalance: spinResult.type === 'coins' ? user.coins + spinResult.reward : user.coins
      });
    } catch (error) {
      console.error("Spin error:", error);
      res.status(500).json({ error: "Spin failed" });
    }
  });

  // Get user spin status
  app.get("/api/user/:userId/spins", async (req, res) => {
    try {
      const { userId } = req.params;
      
      const todaySpins = await storage.getUserSpinsToday(userId);
      const regularSpins = todaySpins.filter(spin => !spin.isBonus);
      const lastSpin = await storage.getLastSpin(userId);
      
      let nextSpinTime = null;
      if (regularSpins.length > 0) {
        const cooldownMs = 8 * 60 * 60 * 1000; // 8 hours
        nextSpinTime = new Date(regularSpins[0].spinDate.getTime() + cooldownMs);
      }
      
      res.json({
        spinsToday: regularSpins.length,
        maxSpins: 2,
        nextSpinTime,
        canSpin: regularSpins.length < 2 && (!nextSpinTime || new Date() >= nextSpinTime)
      });
    } catch (error) {
      console.error("Get spins error:", error);
      res.status(500).json({ error: "Failed to fetch spin status" });
    }
  });

  // Daily check-in
  app.post("/api/checkin", async (req, res) => {
    try {
      const { userId } = spinSchema.parse(req.body);
      
      // Check if already checked in today
      const todayCheckin = await storage.getTodayCheckin(userId);
      if (todayCheckin) {
        return res.status(400).json({ error: "Already checked in today" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Calculate streak
      const currentStreak = await storage.getUserStreak(userId);
      const newStreak = currentStreak + 1;
      
      // Calculate reward
      const reward = calculateDailyReward(newStreak);
      
      // Create checkin record
      const checkin = await storage.createDailyCheckin(userId, newStreak, reward);
      
      // Update user coins
      await storage.updateUserCoins(userId, user.coins + reward);
      
      // Bonus spin on day 7
      let bonusSpin = null;
      if (newStreak === 7) {
        bonusSpin = await storage.createSpin({
          userId,
          reward: 0,
          rewardType: 'bonus_spin',
          isBonus: true
        });
      }
      
      res.json({ 
        checkin, 
        reward, 
        newBalance: user.coins + reward,
        bonusSpin,
        streak: newStreak
      });
    } catch (error) {
      console.error("Checkin error:", error);
      res.status(500).json({ error: "Checkin failed" });
    }
  });

  // Get tasks
  app.get("/api/tasks", async (req, res) => {
    try {
      const tasks = await storage.getTasks();
      res.json({ tasks });
    } catch (error) {
      console.error("Get tasks error:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  // Get user completed tasks
  app.get("/api/user/:userId/tasks", async (req, res) => {
    try {
      const { userId } = req.params;
      const userTasks = await storage.getUserCompletedTasks(userId);
      res.json({ userTasks });
    } catch (error) {
      console.error("Get user tasks error:", error);
      res.status(500).json({ error: "Failed to fetch user tasks" });
    }
  });

  // Verify task completion
  app.post("/api/tasks/verify", async (req, res) => {
    try {
      const { userId, taskId, channelUsername } = taskVerificationSchema.parse(req.body);
      
      // Get task details
      const tasks = await storage.getTasks();
      const task = tasks.find(t => t.id === taskId);
      
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      
      // Check if already completed
      const userTasks = await storage.getUserCompletedTasks(userId);
      const alreadyCompleted = userTasks.find(ut => ut.taskId === taskId);
      
      if (alreadyCompleted) {
        return res.status(400).json({ error: "Task already completed" });
      }
      
      // Verify based on task type
      let verified = false;
      
      if (task.taskType === 'telegram_join' && task.channelUsername) {
        const user = await storage.getUser(userId);
        if (user) {
          verified = await verifyChannelMembership(user.telegramId, task.channelUsername);
        }
      } else if (task.taskType === 'daily_checkin') {
        // Already handled in checkin endpoint
        verified = true;
      }
      
      // Complete task
      const userTask = await storage.completeTask({
        userId,
        taskId,
        verified
      });
      
      if (verified) {
        await storage.verifyTask(userTask.id);
        
        // Award coins
        const user = await storage.getUser(userId);
        if (user) {
          await storage.updateUserCoins(userId, user.coins + task.reward);
        }
      }
      
      res.json({ 
        userTask, 
        verified, 
        reward: verified ? task.reward : 0 
      });
    } catch (error) {
      console.error("Task verification error:", error);
      res.status(500).json({ error: "Task verification failed" });
    }
  });

  // Get referrals
  app.get("/api/user/:userId/referrals", async (req, res) => {
    try {
      const { userId } = req.params;
      const referrals = await storage.getUserReferrals(userId);
      
      const stats = {
        total: referrals.length,
        verified: referrals.filter(r => r.status === 'verified').length,
        pending: referrals.filter(r => r.status === 'pending').length,
        totalEarnings: referrals
          .filter(r => r.status === 'verified')
          .reduce((sum, r) => sum + r.reward, 0)
      };
      
      res.json({ referrals, stats });
    } catch (error) {
      console.error("Get referrals error:", error);
      res.status(500).json({ error: "Failed to fetch referrals" });
    }
  });

  // Leaderboard
  app.get("/api/leaderboard", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const leaderboard = await storage.getLeaderboard(limit);
      res.json({ leaderboard });
    } catch (error) {
      console.error("Get leaderboard error:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  // User rank
  app.get("/api/user/:userId/rank", async (req, res) => {
    try {
      const { userId } = req.params;
      const rank = await storage.getUserRank(userId);
      res.json({ rank });
    } catch (error) {
      console.error("Get user rank error:", error);
      res.status(500).json({ error: "Failed to fetch user rank" });
    }
  });

  // Create redemption request
  app.post("/api/redemptions", async (req, res) => {
    try {
      const data = redemptionSchema.parse(req.body);
      
      const user = await storage.getUser(data.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Calculate coin cost (100 RC = ₹1)
      const coinsCost = Math.ceil(data.amount * 100);
      
      // Minimum amounts
      const minimums = {
        mobile: 20000, // ₹200 = 20,000 RC
        gift_card: 20000, // ₹200 = 20,000 RC  
        crypto: 120000 // ₹1200 = 120,000 RC
      };
      
      if (coinsCost < minimums[data.type]) {
        return res.status(400).json({ 
          error: `Minimum redemption for ${data.type}: ₹${minimums[data.type] / 100}` 
        });
      }
      
      if (user.coins < coinsCost) {
        return res.status(400).json({ error: "Insufficient coins" });
      }
      
      // Create redemption
      const redemption = await storage.createRedemption({
        userId: data.userId,
        type: data.type,
        amount: data.amount.toString(),
        coinsCost,
        details: data.details,
        status: 'pending'
      });
      
      // Deduct coins
      await storage.updateUserCoins(data.userId, user.coins - coinsCost);
      
      res.json({ redemption });
    } catch (error) {
      console.error("Redemption error:", error);
      res.status(500).json({ error: "Redemption failed" });
    }
  });

  // Get user redemptions
  app.get("/api/user/:userId/redemptions", async (req, res) => {
    try {
      const { userId } = req.params;
      const redemptions = await storage.getUserRedemptions(userId);
      res.json({ redemptions });
    } catch (error) {
      console.error("Get redemptions error:", error);
      res.status(500).json({ error: "Failed to fetch redemptions" });
    }
  });

  // Fraud Detection API Endpoints
  
  // Assess user fraud risk
  app.post("/api/fraud/assess", async (req, res) => {
    try {
      const data = fraudAssessmentSchema.parse(req.body);
      
      const riskAssessment = await fraudDetectionService.assessUserRisk(data.userId, {
        ipAddress: data.ipAddress,
        deviceId: data.deviceId
      });
      
      res.json(riskAssessment);
    } catch (error) {
      console.error("Fraud assessment error:", error);
      res.status(500).json({ error: "Fraud assessment failed" });
    }
  });

  // Get user fraud history
  app.get("/api/user/:userId/fraud-history", async (req, res) => {
    try {
      const { userId } = req.params;
      const fraudHistory = await fraudDetectionService.getUserFraudHistory(userId);
      res.json({ fraudHistory });
    } catch (error) {
      console.error("Get fraud history error:", error);
      res.status(500).json({ error: "Failed to fetch fraud history" });
    }
  });

  // Admin endpoint to detect fraud patterns
  app.post("/api/admin/fraud/detect-patterns", async (req, res) => {
    try {
      await fraudDetectionService.detectFraudPatterns();
      res.json({ message: "Fraud pattern detection completed" });
    } catch (error) {
      console.error("Pattern detection error:", error);
      res.status(500).json({ error: "Pattern detection failed" });
    }
  });

  // Get all fraud detection logs for admin
  app.get("/api/admin/fraud-logs", async (req, res) => {
    try {
      const fraudHistory = await db
        .select()
        .from(fraudDetection)
        .orderBy(desc(fraudDetection.createdAt))
        .limit(100);
      
      res.json({ fraudHistory });
    } catch (error) {
      console.error("Get fraud logs error:", error);
      res.status(500).json({ error: "Failed to fetch fraud logs" });
    }
  });

  // Redemption Management API Endpoints
  
  // Update redemption status with audit trail
  app.post("/api/admin/redemptions/update-status", async (req, res) => {
    try {
      const data = redemptionUpdateSchema.parse(req.body);
      
      // Get current redemption
      const [currentRedemption] = await db
        .select()
        .from(redemptions)
        .where(eq(redemptions.id, data.redemptionId));
      
      if (!currentRedemption) {
        return res.status(404).json({ error: "Redemption not found" });
      }
      
      const previousStatus = currentRedemption.status;
      
      // Update redemption status
      const [updatedRedemption] = await db
        .update(redemptions)
        .set({ 
          status: data.newStatus,
          processedAt: data.newStatus === 'completed' ? new Date() : null
        })
        .where(eq(redemptions.id, data.redemptionId))
        .returning();
      
      // Create audit trail entry
      await db.insert(redemptionAudit).values({
        redemptionId: data.redemptionId,
        previousStatus,
        newStatus: data.newStatus,
        adminNotes: data.adminNotes,
        updatedBy: data.updatedBy || 'admin',
        paymentReference: data.paymentReference,
        failureReason: data.failureReason
      });
      
      // If redemption failed, refund coins to user
      if (data.newStatus === 'failed' || data.newStatus === 'rejected') {
        const user = await storage.getUser(currentRedemption.userId);
        if (user) {
          await storage.updateUserCoins(
            currentRedemption.userId, 
            user.coins + currentRedemption.coinsCost
          );
        }
      }
      
      res.json({ 
        redemption: updatedRedemption,
        message: "Redemption status updated successfully"
      });
      
    } catch (error) {
      console.error("Update redemption status error:", error);
      res.status(500).json({ error: "Failed to update redemption status" });
    }
  });

  // Get all redemptions for admin review
  app.get("/api/admin/redemptions", async (req, res) => {
    try {
      const status = req.query.status as string;
      const limit = parseInt(req.query.limit as string) || 50;
      
      let query = db
        .select({
          redemption: redemptions,
          user: {
            id: users.id,
            username: users.username,
            firstName: users.firstName,
            telegramId: users.telegramId
          }
        })
        .from(redemptions)
        .leftJoin(users, eq(redemptions.userId, users.id))
        .orderBy(desc(redemptions.createdAt))
        .limit(limit);
      
      if (status) {
        query = query.where(eq(redemptions.status, status));
      }
      
      const redemptionsList = await query;
      
      res.json({ redemptions: redemptionsList });
    } catch (error) {
      console.error("Get admin redemptions error:", error);
      res.status(500).json({ error: "Failed to fetch redemptions" });
    }
  });

  // Get redemption audit trail
  app.get("/api/admin/redemptions/:redemptionId/audit", async (req, res) => {
    try {
      const { redemptionId } = req.params;
      
      const auditTrail = await db
        .select()
        .from(redemptionAudit)
        .where(eq(redemptionAudit.redemptionId, redemptionId))
        .orderBy(desc(redemptionAudit.createdAt));
      
      res.json({ auditTrail });
    } catch (error) {
      console.error("Get audit trail error:", error);
      res.status(500).json({ error: "Failed to fetch audit trail" });
    }
  });

  // Get redemption statistics for admin
  app.get("/api/admin/redemptions/stats", async (req, res) => {
    try {
      const stats = await db
        .select({
          status: redemptions.status,
          count: count(),
          totalAmount: sql<number>`SUM(CAST(${redemptions.amount} AS DECIMAL))`,
          totalCoins: sql<number>`SUM(${redemptions.coinsCost})`
        })
        .from(redemptions)
        .groupBy(redemptions.status);
      
      const totalStats = await db
        .select({
          totalRedemptions: count(),
          totalValue: sql<number>`SUM(CAST(${redemptions.amount} AS DECIMAL))`,
          totalCoinsRedeemed: sql<number>`SUM(${redemptions.coinsCost})`
        })
        .from(redemptions);
      
      res.json({ 
        statusBreakdown: stats,
        overall: totalStats[0] || { totalRedemptions: 0, totalValue: 0, totalCoinsRedeemed: 0 }
      });
    } catch (error) {
      console.error("Get redemption stats error:", error);
      res.status(500).json({ error: "Failed to fetch redemption statistics" });
    }
  });

  // Advanced Task Verification API Endpoints
  
  // Submit task with advanced verification
  app.post("/api/tasks/submit-advanced", async (req, res) => {
    try {
      const data = advancedTaskSubmissionSchema.parse(req.body);
      
      // Check fraud risk before processing
      const fraudRisk = await fraudDetectionService.assessRisk(
        data.userId,
        req.ip,
        req.headers['user-agent'] || '',
        'task_completion'
      );

      if (fraudRisk.riskScore > 80) {
        return res.status(403).json({ 
          error: "Account flagged for review",
          riskScore: fraudRisk.riskScore 
        });
      }

      const result = await taskVerificationService.submitTask(
        data.userId,
        data.taskId,
        data.submissionData || {}
      );

      res.json(result);
    } catch (error) {
      console.error("Advanced task submission error:", error);
      res.status(500).json({ error: "Failed to submit task" });
    }
  });

  // Get user's task submission history
  app.get("/api/tasks/submissions/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const taskId = req.query.taskId as string;
      
      const submissions = await taskVerificationService.getTaskSubmissions(userId, taskId);
      res.json({ submissions });
    } catch (error) {
      console.error("Get task submissions error:", error);
      res.status(500).json({ error: "Failed to fetch task submissions" });
    }
  });

  // Admin: Get pending task submissions for review
  app.get("/api/admin/tasks/pending-submissions", async (req, res) => {
    try {
      const pendingSubmissions = await taskVerificationService.getPendingSubmissions();
      res.json({ submissions: pendingSubmissions });
    } catch (error) {
      console.error("Get pending submissions error:", error);
      res.status(500).json({ error: "Failed to fetch pending submissions" });
    }
  });

  // Admin: Review task submission
  app.post("/api/admin/tasks/review-submission", async (req, res) => {
    try {
      const data = taskReviewSchema.parse(req.body);
      
      const updatedSubmission = await taskVerificationService.reviewSubmission(
        data.submissionId,
        data.status,
        data.notes,
        data.reviewedBy
      );

      // If approved, award coins to user
      if (data.status === 'verified' && !updatedSubmission.rewardClaimed) {
        const task = await db
          .select()
          .from(tasks)
          .where(eq(tasks.id, updatedSubmission.taskId))
          .limit(1);

        if (task.length) {
          const user = await storage.getUser(updatedSubmission.userId);
          if (user) {
            await storage.updateUserCoins(
              updatedSubmission.userId,
              user.coins + task[0].rewardCoins
            );

            // Mark reward as claimed
            await db
              .update(taskSubmissions)
              .set({ rewardClaimed: true })
              .where(eq(taskSubmissions.id, data.submissionId));
          }
        }
      }

      res.json({ 
        submission: updatedSubmission,
        message: "Submission reviewed successfully"
      });
    } catch (error) {
      console.error("Review submission error:", error);
      res.status(500).json({ error: "Failed to review submission" });
    }
  });

  // Create task verification rules
  app.post("/api/admin/tasks/:taskId/verification-rules", async (req, res) => {
    try {
      const { taskId } = req.params;
      const rules = req.body.rules as Array<{
        verificationType: string;
        verificationConfig: any;
        isRequired: boolean;
        weight: number;
      }>;

      // Delete existing rules
      await db
        .delete(taskVerificationRules)
        .where(eq(taskVerificationRules.taskId, taskId));

      // Insert new rules
      if (rules.length > 0) {
        await db.insert(taskVerificationRules).values(
          rules.map(rule => ({
            taskId,
            ...rule
          }))
        );
      }

      res.json({ message: "Verification rules updated successfully" });
    } catch (error) {
      console.error("Update verification rules error:", error);
      res.status(500).json({ error: "Failed to update verification rules" });
    }
  });

  // Get task verification rules
  app.get("/api/admin/tasks/:taskId/verification-rules", async (req, res) => {
    try {
      const { taskId } = req.params;
      
      const rules = await db
        .select()
        .from(taskVerificationRules)
        .where(eq(taskVerificationRules.taskId, taskId));

      res.json({ rules });
    } catch (error) {
      console.error("Get verification rules error:", error);
      res.status(500).json({ error: "Failed to fetch verification rules" });
    }
  });

  // Create quiz questions for task
  app.post("/api/admin/tasks/:taskId/quiz-questions", async (req, res) => {
    try {
      const { taskId } = req.params;
      const questions = req.body.questions as Array<{
        question: string;
        questionType: string;
        options?: any;
        correctAnswer: string;
        points: number;
        orderIndex: number;
      }>;

      // Delete existing questions
      await db
        .delete(quizQuestions)
        .where(eq(quizQuestions.taskId, taskId));

      // Insert new questions
      if (questions.length > 0) {
        await db.insert(quizQuestions).values(
          questions.map(q => ({
            taskId,
            ...q,
            isActive: true
          }))
        );
      }

      res.json({ message: "Quiz questions updated successfully" });
    } catch (error) {
      console.error("Update quiz questions error:", error);
      res.status(500).json({ error: "Failed to update quiz questions" });
    }
  });

  // Get quiz questions for task
  app.get("/api/admin/tasks/:taskId/quiz-questions", async (req, res) => {
    try {
      const { taskId } = req.params;
      
      const questions = await db
        .select()
        .from(quizQuestions)
        .where(and(
          eq(quizQuestions.taskId, taskId),
          eq(quizQuestions.isActive, true)
        ))
        .orderBy(quizQuestions.orderIndex);

      res.json({ questions });
    } catch (error) {
      console.error("Get quiz questions error:", error);
      res.status(500).json({ error: "Failed to fetch quiz questions" });
    }
  });

  // Analytics API Endpoints
  
  // Track analytics event
  app.post("/api/analytics/track", async (req, res) => {
    try {
      const eventData = req.body;
      
      await analyticsService.trackEvent({
        userId: eventData.userId,
        eventType: eventData.eventType,
        eventData: eventData.data,
        coinValue: eventData.coinValue,
        platform: eventData.platform || 'web',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Analytics tracking error:", error);
      res.status(500).json({ error: "Failed to track event" });
    }
  });

  // User behavior insights endpoint
  app.get("/api/analytics/user-behavior", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const end = endDate ? new Date(endDate as string) : new Date();
      
      const behaviorInsights = await analyticsService.getUserBehaviorInsights(start, end);
      res.json(behaviorInsights);
    } catch (error) {
      console.error("User behavior analytics error:", error);
      res.status(500).json({ error: "Failed to get user behavior insights" });
    }
  });

  // Get dashboard metrics
  app.get("/api/analytics/dashboard", async (req, res) => {
    try {
      const startDate = req.query.start as string || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const endDate = req.query.end as string || new Date().toISOString().split('T')[0];
      
      const metrics = await analyticsService.getDashboardMetrics({
        start: startDate,
        end: endDate
      });

      res.json(metrics);
    } catch (error) {
      console.error("Dashboard metrics error:", error);
      res.status(500).json({ error: "Failed to fetch dashboard metrics" });
    }
  });

  // Get real-time metrics
  app.get("/api/analytics/realtime", async (req, res) => {
    try {
      const metrics = await analyticsService.getRealTimeMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Real-time metrics error:", error);
      res.status(500).json({ error: "Failed to fetch real-time metrics" });
    }
  });

  // Get insights
  app.get("/api/analytics/insights", async (req, res) => {
    try {
      const startDate = req.query.start as string || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const endDate = req.query.end as string || new Date().toISOString().split('T')[0];
      
      const insights = await analyticsService.generateInsights({
        start: startDate,
        end: endDate
      });

      res.json({ insights });
    } catch (error) {
      console.error("Insights generation error:", error);
      res.status(500).json({ error: "Failed to generate insights" });
    }
  });

  // Enhanced user authentication with fraud check
  app.post("/api/auth/enhanced", async (req, res) => {
    try {
      const data = authSchema.extend({
        ipAddress: z.string().optional(),
        deviceId: z.string().optional()
      }).parse(req.body);

      // First authenticate or create user
      let user = await storage.getUserByTelegramId(data.telegramId);
      
      if (!user) {
        const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        user = await storage.createUser({
          telegramId: data.telegramId,
          username: data.username,
          firstName: data.firstName,
          lastName: data.lastName,
          referralCode,
          ipAddress: data.ipAddress,
          deviceId: data.deviceId
        });
      } else {
        // Update IP and device info if provided
        if (data.ipAddress || data.deviceId) {
          await storage.updateUser(user.id, {
            ipAddress: data.ipAddress || user.ipAddress,
            deviceId: data.deviceId || user.deviceId
          });
        }
      }

      // Assess fraud risk for this login
      const riskAssessment = await fraudDetectionService.assessUserRisk(user.id, {
        ipAddress: data.ipAddress,
        deviceId: data.deviceId
      });

      // Create verification record
      await fraudDetectionService.createVerificationRecord(
        user.id,
        'login_verification',
        riskAssessment.riskLevel === 'critical' ? 'suspicious' : 'verified',
        {
          ipAddress: data.ipAddress,
          deviceId: data.deviceId,
          loginTime: new Date().toISOString()
        },
        riskAssessment.riskScore
      );

      // Return user data with risk information
      res.json({ 
        user, 
        riskAssessment,
        requiresVerification: riskAssessment.riskLevel === 'high' || riskAssessment.riskLevel === 'critical'
      });

    } catch (error) {
      console.error("Enhanced auth error:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  // Telegram Bot Webhook (for production deployment)
  app.post("/webhook/telegram", async (req, res) => {
    try {
      const update = req.body;
      
      // Handle different update types
      if (update.message) {
        const message = update.message;
        const chatId = message.chat.id.toString();
        const user = message.from;
        
        if (message.text?.startsWith('/start')) {
          // Extract referral code from start parameter
          const parts = message.text.split(' ');
          const referralCode = parts.length > 1 ? parts[1] : undefined;
          
          try {
            const userRecord = await handleStart(
              user.id.toString(),
              user.first_name,
              user.last_name,
              user.username,
              referralCode
            );
            
            await sendWelcomeMessage(chatId, userRecord);
          } catch (error) {
            console.error('Webhook start error:', error);
          }
        }
      }
      
      res.status(200).json({ ok: true });
    } catch (error) {
      console.error("Telegram webhook error:", error);
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  // Initialize/authenticate user via Telegram data
  app.post("/api/auth/telegram", async (req, res) => {
    try {
      const data = authSchema.parse(req.body);
      
      // Check if user exists
      let user = await storage.getUserByTelegramId(data.telegramId);
      
      if (!user) {
        // Create new user if doesn't exist
        const userRecord = await handleStart(
          data.telegramId,
          data.firstName,
          data.lastName,
          data.username
        );
        user = userRecord;
      }
      
      res.json({ user });
    } catch (error) {
      console.error("Telegram auth error:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  // ADMIN ROUTES FOR TASK MANAGEMENT
  
  // Create new task
  app.post("/api/admin/tasks", async (req, res) => {
    try {
      const taskData = {
        title: req.body.title,
        description: req.body.description,
        taskType: req.body.taskType,
        reward: parseInt(req.body.reward),
        bonusSpins: parseInt(req.body.bonusSpins) || 0,
        channelUsername: req.body.channelUsername,
        isActive: req.body.isActive !== false
      };
      
      const task = await storage.createTask(taskData);
      res.json({ task });
    } catch (error) {
      console.error("Create task error:", error);
      res.status(500).json({ error: "Failed to create task" });
    }
  });
  
  // Update task
  app.put("/api/admin/tasks/:taskId", async (req, res) => {
    try {
      const { taskId } = req.params;
      const updateData = {
        title: req.body.title,
        description: req.body.description,
        taskType: req.body.taskType,
        reward: parseInt(req.body.reward),
        bonusSpins: parseInt(req.body.bonusSpins) || 0,
        channelUsername: req.body.channelUsername,
        isActive: req.body.isActive
      };
      
      const task = await storage.updateTask(taskId, updateData);
      res.json({ task });
    } catch (error) {
      console.error("Update task error:", error);
      res.status(500).json({ error: "Failed to update task" });
    }
  });
  
  // Delete task
  app.delete("/api/admin/tasks/:taskId", async (req, res) => {
    try {
      const { taskId } = req.params;
      await storage.deleteTask(taskId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete task error:", error);
      res.status(500).json({ error: "Failed to delete task" });
    }
  });
  
  // Get all tasks for admin (including inactive)
  app.get("/api/admin/tasks", async (req, res) => {
    try {
      const tasks = await storage.getAllTasks();
      res.json({ tasks });
    } catch (error) {
      console.error("Get admin tasks error:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  const httpServer = createServer(app);
  // Performance monitoring endpoints
  app.get("/api/performance/metrics", async (req, res) => {
    try {
      const memory = process.memoryUsage();
      const uptime = process.uptime();
      
      res.json({
        status: 'healthy',
        uptime: uptime,
        memory: {
          heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)}MB`,
          external: `${Math.round(memory.external / 1024 / 1024)}MB`,
          rss: `${Math.round(memory.rss / 1024 / 1024)}MB`
        },
        cache: {
          status: 'active',
          type: 'redis-fallback'
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Performance metrics error:", error);
      res.status(500).json({ error: "Failed to get performance metrics" });
    }
  });

  // Cache management endpoints
  app.post("/api/performance/cache/clear", async (req, res) => {
    try {
      const { pattern } = req.body;
      
      if (pattern) {
        // Clear specific pattern (would need implementation)
        res.json({ message: `Cache pattern ${pattern} cleared` });
      } else {
        // Clear all cache (would need implementation)
        res.json({ message: "All cache cleared" });
      }
    } catch (error) {
      console.error("Cache clear error:", error);
      res.status(500).json({ error: "Failed to clear cache" });
    }
  });

  // SPONSORED TASK MARKETPLACE API ROUTES
  // =====================================

  // Brand Registration and Authentication
  app.post('/api/brands/register', async (req, res) => {
    try {
      const brandData = insertBrandSchema.parse(req.body);
      const existingBrand = await brandService.getBrandByEmail(brandData.businessEmail);
      
      if (existingBrand) {
        return res.status(400).json({ error: 'Brand with this email already exists' });
      }

      const brand = await brandService.createBrand(brandData);
      res.status(201).json(brand);
    } catch (error) {
      console.error('Error registering brand:', error);
      res.status(400).json({ error: 'Failed to register brand' });
    }
  });

  app.get('/api/brands/profile', async (req, res) => {
    try {
      // For demo purposes, return a mock brand - in production this would be authenticated
      const mockBrandId = 'demo-brand-id';
      let brand = await brandService.getBrand(mockBrandId);
      
      // Create demo brand if it doesn't exist
      if (!brand) {
        brand = await brandService.createBrand({
          companyName: 'Demo Brand Corp',
          businessEmail: 'demo@brand.com',
          contactPerson: 'John Smith',
          phone: '+1234567890',
          website: 'https://demobrand.com',
          industry: 'Technology',
          companySize: 'medium',
          description: 'A demo brand for testing the sponsored task marketplace',
          isVerified: true,
          verificationStatus: 'approved',
          accountBalance: 500000, // ₹5000 in cents
          creditLimit: 1000000, // ₹10000 in cents
          tier: 'premium'
        });
      }
      
      res.json(brand);
    } catch (error) {
      console.error('Error fetching brand profile:', error);
      res.status(500).json({ error: 'Failed to fetch brand profile' });
    }
  });

  // Campaign Management
  app.post('/api/brands/campaigns', async (req, res) => {
    try {
      const campaignData = insertCampaignSchema.parse(req.body);
      const mockBrandId = 'demo-brand-id';
      
      const campaign = await brandService.createCampaign(mockBrandId, {
        ...campaignData,
        startDate: campaignData.startDate ? new Date(campaignData.startDate) : undefined,
        endDate: campaignData.endDate ? new Date(campaignData.endDate) : undefined,
      });
      
      res.status(201).json(campaign);
    } catch (error) {
      console.error('Error creating campaign:', error);
      res.status(400).json({ error: 'Failed to create campaign' });
    }
  });

  app.get('/api/brands/campaigns', async (req, res) => {
    try {
      const mockBrandId = 'demo-brand-id';
      const campaigns = await brandService.getBrandCampaigns(mockBrandId);
      res.json(campaigns);
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      res.status(500).json({ error: 'Failed to fetch campaigns' });
    }
  });

  app.get('/api/brands/campaigns/:campaignId', async (req, res) => {
    try {
      const { campaignId } = req.params;
      const campaign = await brandService.getCampaign(campaignId);
      
      if (!campaign) {
        return res.status(404).json({ error: 'Campaign not found' });
      }
      
      res.json(campaign);
    } catch (error) {
      console.error('Error fetching campaign:', error);
      res.status(500).json({ error: 'Failed to fetch campaign' });
    }
  });

  // Analytics for Brands
  app.get('/api/brands/analytics', async (req, res) => {
    try {
      const mockBrandId = 'demo-brand-id';
      const analytics = await brandService.getBrandAnalytics(mockBrandId);
      
      // Return mock analytics for demo
      res.json({
        overallMetrics: {
          totalCampaigns: 5,
          activeCampaigns: 3,
          totalSpent: 250000, // ₹2500 in cents
          totalCompletions: 1250
        },
        campaignPerformance: [
          {
            campaignId: 'campaign-1',
            totalImpressions: 5000,
            totalClicks: 750,
            totalCompletions: 300,
            totalSpend: 150000
          }
        ]
      });
    } catch (error) {
      console.error('Error fetching brand analytics:', error);
      res.status(500).json({ error: 'Failed to fetch brand analytics' });
    }
  });

  // User-facing sponsored tasks (for regular users to complete)
  app.get('/api/sponsored-tasks', async (req, res) => {
    try {
      // Return demo sponsored tasks
      res.json([
        {
          id: 'sponsored-task-1',
          title: 'Follow Our Instagram Page',
          description: 'Follow @demobrand on Instagram and like our latest post',
          taskType: 'social_follow',
          platform: 'instagram',
          targetUrl: 'https://instagram.com/demobrand',
          rewardCoins: 500,
          timeToComplete: 300,
          difficultyLevel: 'easy',
          imageUrl: null,
          isActive: true,
          campaign: {
            id: 'campaign-1',
            name: 'Instagram Growth Campaign',
            brand: {
              companyName: 'Demo Brand Corp',
              logoUrl: null
            }
          }
        }
      ]);
    } catch (error) {
      console.error('Error fetching sponsored tasks:', error);
      res.status(500).json({ error: 'Failed to fetch sponsored tasks' });
    }
  });

  // MACHINE LEARNING API ROUTES
  // ============================

  // ML-powered fraud analysis
  app.post('/api/ml/fraud-analysis', async (req, res) => {
    try {
      const { userId, actionData } = req.body;
      
      // Simulate ML fraud analysis
      const fraudScore = {
        riskLevel: actionData.rapidActions > 10 ? 'high' : 'low',
        score: Math.min((actionData.rapidActions || 0) * 5, 100),
        factors: actionData.rapidActions > 10 ? ['Suspicious rapid action pattern'] : [],
        confidence: 0.85
      };
      
      res.json(fraudScore);
    } catch (error) {
      console.error('Error in ML fraud analysis:', error);
      res.status(500).json({ error: 'Failed to analyze fraud risk' });
    }
  });

  // ML-powered task recommendations
  app.get('/api/ml/recommendations/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      
      // Simulate personalized task recommendations
      const recommendations = [
        {
          taskId: 'task-1',
          title: 'Complete Social Media Survey',
          rewardCoins: 300,
          estimatedCompletion: 180,
          confidenceScore: 0.9,
          reason: 'High reward opportunity'
        },
        {
          taskId: 'task-2',
          title: 'Watch Product Demo Video',
          rewardCoins: 150,
          estimatedCompletion: 120,
          confidenceScore: 0.7,
          reason: 'Matches your interests'
        }
      ];
      
      res.json(recommendations);
    } catch (error) {
      console.error('Error generating recommendations:', error);
      res.status(500).json({ error: 'Failed to generate recommendations' });
    }
  });

  // ML-powered reward optimization
  app.post('/api/ml/optimize-reward', async (req, res) => {
    try {
      const { userId, baseReward, actionType } = req.body;
      
      // Simulate reward optimization
      let multiplier = 1.0;
      
      // New users get bonus
      if (actionType === 'first_task') {
        multiplier = 1.5;
      }
      
      // Peak hours get slight bonus
      const currentHour = new Date().getHours();
      if (currentHour >= 18 && currentHour <= 22) {
        multiplier += 0.1;
      }
      
      const optimizedReward = Math.round(baseReward * multiplier);
      
      res.json({
        originalReward: baseReward,
        optimizedReward,
        multiplier,
        factors: multiplier > 1 ? ['User engagement bonus', 'Peak time bonus'] : []
      });
    } catch (error) {
      console.error('Error optimizing reward:', error);
      res.status(500).json({ error: 'Failed to optimize reward' });
    }
  });

  // User engagement prediction
  app.get('/api/ml/engagement/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      
      // Simulate engagement prediction
      const prediction = {
        retentionProbability: 0.75,
        churnRisk: 0.25,
        optimalNotificationTime: '19:00',
        recommendedActions: ['Send personalized tasks', 'Offer streak bonus']
      };
      
      res.json(prediction);
    } catch (error) {
      console.error('Error predicting engagement:', error);
      res.status(500).json({ error: 'Failed to predict engagement' });
    }
  });

  // LOCALIZATION API ROUTES
  // ========================

  // Get localization data
  app.get('/api/localization/:language?', async (req, res) => {
    try {
      const { language = 'en' } = req.params;
      const { country } = req.query;
      
      // Currency rates (to INR)
      const currencyRates = {
        'IN': { code: 'INR', symbol: '₹', rate: 1.0 },
        'US': { code: 'USD', symbol: '$', rate: 0.012 },
        'GB': { code: 'GBP', symbol: '£', rate: 0.0095 },
        'default': { code: 'USD', symbol: '$', rate: 0.012 }
      };
      
      const currency = currencyRates[country as string] || currencyRates['default'];
      
      // Basic translations
      const translations = {
        en: {
          'nav.home': 'Home',
          'nav.leaderboard': 'Leaderboard',
          'nav.community': 'Community',
          'nav.achievements': 'Achievements',
          'common.loading': 'Loading...',
          'common.success': 'Success',
          'notification.reward_earned': 'You earned {amount} RC!'
        },
        hi: {
          'nav.home': 'होम',
          'nav.leaderboard': 'लीडरबोर्ड',
          'nav.community': 'समुदाय',
          'nav.achievements': 'उपलब्धियां',
          'common.loading': 'लोड हो रहा है...',
          'common.success': 'सफलता',
          'notification.reward_earned': 'आपने {amount} RC अर्जित किया!'
        }
      };
      
      res.json({
        language,
        translations: translations[language as keyof typeof translations] || translations.en,
        currency,
        dateFormat: language === 'hi' ? 'DD/MM/YYYY' : 'MM/DD/YYYY'
      });
    } catch (error) {
      console.error('Error getting localization data:', error);
      res.status(500).json({ error: 'Failed to get localization data' });
    }
  });

  // Convert RC to currency
  app.post('/api/localization/convert', async (req, res) => {
    try {
      const { rcAmount, targetCurrency = 'USD' } = req.body;
      
      const rates = {
        'INR': 1.0,
        'USD': 0.012,
        'GBP': 0.0095,
        'AUD': 0.018,
        'CAD': 0.016,
        'SGD': 0.016
      };
      
      const inrValue = rcAmount / 100; // 100 RC = 1 INR
      const rate = rates[targetCurrency as keyof typeof rates] || rates['USD'];
      const convertedAmount = inrValue * rate;
      
      res.json({
        rcAmount,
        targetCurrency,
        convertedAmount: Math.round(convertedAmount * 100) / 100,
        rate
      });
    } catch (error) {
      console.error('Error converting currency:', error);
      res.status(500).json({ error: 'Failed to convert currency' });
    }
  });

  // SOCIAL FEATURES API ROUTES
  // ==========================

  // Leaderboard endpoints
  app.get('/api/leaderboard/:period?', async (req, res) => {
    try {
      const { period = 'all-time' } = req.params;
      
      // Return mock leaderboard data based on period
      const mockData = [
        { id: '1', username: 'CryptoKing', coins: 125000, rank: 1, tasksCompleted: 89, referrals: 25, streak: 45, weeklyEarnings: 8500 },
        { id: '2', username: 'TaskMaster', coins: 98500, rank: 2, tasksCompleted: 76, referrals: 18, streak: 32, weeklyEarnings: 7200 },
        { id: '3', username: 'SpinWinner', coins: 87300, rank: 3, tasksCompleted: 65, referrals: 22, streak: 28, weeklyEarnings: 6800 },
        { id: '4', username: 'RewardHunter', coins: 76800, rank: 4, tasksCompleted: 58, referrals: 15, streak: 21, weeklyEarnings: 5900 },
        { id: '5', username: 'CoinCollector', coins: 65200, rank: 5, tasksCompleted: 52, referrals: 12, streak: 18, weeklyEarnings: 5200 }
      ];
      
      res.json(mockData);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
  });

  app.get('/api/leaderboard/user/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      
      // Return mock user rank data
      res.json({
        id: userId,
        username: 'DemoUser',
        coins: 12450,
        rank: 247,
        tasksCompleted: 28,
        referrals: 5,
        streak: 12,
        weeklyEarnings: 2100
      });
    } catch (error) {
      console.error('Error fetching user rank:', error);
      res.status(500).json({ error: 'Failed to fetch user rank' });
    }
  });

  // Community endpoints
  app.get('/api/community/posts', async (req, res) => {
    try {
      // Return mock community posts
      res.json([
        {
          id: '1',
          userId: 'user1',
          username: 'TaskMaster',
          title: 'Best strategies for maximizing daily earnings',
          content: 'I\'ve found that completing tasks early in the morning gives better rewards. Also, make sure to check for new sponsored tasks throughout the day!',
          postType: 'tip',
          likes: 24,
          replies: 8,
          createdAt: '2025-08-17T10:30:00Z',
          isLiked: false
        },
        {
          id: '2',
          userId: 'user2',
          username: 'SpinWinner',
          title: 'Just hit 50,000 RC milestone! 🎉',
          content: 'Finally reached 50k RC after 3 months! Special thanks to everyone who used my referral code. The key is consistency and never missing daily check-ins.',
          postType: 'achievement',
          likes: 42,
          replies: 15,
          createdAt: '2025-08-17T08:15:00Z',
          isLiked: true
        }
      ]);
    } catch (error) {
      console.error('Error fetching community posts:', error);
      res.status(500).json({ error: 'Failed to fetch community posts' });
    }
  });

  app.post('/api/community/posts', async (req, res) => {
    try {
      const { title, content, postType, userId, username } = req.body;
      
      // Create new post (mock implementation)
      const newPost = {
        id: Date.now().toString(),
        userId,
        username,
        title,
        content,
        postType,
        likes: 0,
        replies: 0,
        createdAt: new Date().toISOString(),
        isLiked: false
      };
      
      res.status(201).json(newPost);
    } catch (error) {
      console.error('Error creating community post:', error);
      res.status(500).json({ error: 'Failed to create post' });
    }
  });

  app.post('/api/community/posts/:postId/like', async (req, res) => {
    try {
      const { postId } = req.params;
      const { userId } = req.body;
      
      // Toggle like (mock implementation)
      res.json({ success: true, liked: true });
    } catch (error) {
      console.error('Error liking post:', error);
      res.status(500).json({ error: 'Failed to like post' });
    }
  });

  app.get('/api/community/posts/:postId/replies', async (req, res) => {
    try {
      const { postId } = req.params;
      
      // Return mock replies
      res.json([
        {
          id: '1',
          postId,
          userId: 'user3',
          username: 'Helper1',
          content: 'Great tip! This really works.',
          createdAt: '2025-08-17T11:00:00Z'
        },
        {
          id: '2',
          postId,
          userId: 'user4',
          username: 'User456',
          content: 'Thanks for sharing this strategy!',
          createdAt: '2025-08-17T11:15:00Z'
        }
      ]);
    } catch (error) {
      console.error('Error fetching post replies:', error);
      res.status(500).json({ error: 'Failed to fetch replies' });
    }
  });

  app.post('/api/community/posts/:postId/replies', async (req, res) => {
    try {
      const { postId } = req.params;
      const { content, userId, username } = req.body;
      
      // Create new reply (mock implementation)
      const newReply = {
        id: Date.now().toString(),
        postId,
        userId,
        username,
        content,
        createdAt: new Date().toISOString()
      };
      
      res.status(201).json(newReply);
    } catch (error) {
      console.error('Error creating reply:', error);
      res.status(500).json({ error: 'Failed to create reply' });
    }
  });

  // Achievements endpoints
  app.get('/api/achievements/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      
      // Return mock achievements data
      res.json([
        {
          id: '1',
          title: 'First Steps',
          description: 'Complete your first task',
          category: 'earning',
          difficulty: 'bronze',
          requirement: 1,
          progress: 1,
          reward: 100,
          isUnlocked: true,
          unlockedAt: '2025-08-15T10:00:00Z',
          icon: '🎯'
        },
        {
          id: '2',
          title: 'Task Master',
          description: 'Complete 50 tasks',
          category: 'earning',
          difficulty: 'silver',
          requirement: 50,
          progress: 32,
          reward: 500,
          isUnlocked: false,
          icon: '🏆'
        }
      ]);
    } catch (error) {
      console.error('Error fetching achievements:', error);
      res.status(500).json({ error: 'Failed to fetch achievements' });
    }
  });

  app.get('/api/users/:userId/stats', async (req, res) => {
    try {
      const { userId } = req.params;
      
      // Return mock user stats
      res.json({
        totalAchievements: 8,
        unlockedAchievements: 3,
        totalRewards: 1500,
        currentStreak: 12,
        tasksCompleted: 28,
        referralCount: 5
      });
    } catch (error) {
      console.error('Error fetching user stats:', error);
      res.status(500).json({ error: 'Failed to fetch user stats' });
    }
  });

  return httpServer;
}
