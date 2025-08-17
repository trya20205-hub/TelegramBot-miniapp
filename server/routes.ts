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

  // Get user balance
  app.get("/api/user/:userId/balance", async (req, res) => {
    try {
      const userId = req.params.userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      res.json({ 
        balance: user.coins,
        userId: user.id,
        username: user.username || user.firstName || 'User'
      });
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
  return httpServer;
}
