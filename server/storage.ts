import { 
  users, spins, tasks, userTasks, referrals, dailyCheckins, 
  redemptions, fraudDetection, contests,
  type User, type InsertUser, type Spin, type InsertSpin,
  type Task, type InsertTask, type UserTask, type InsertUserTask,
  type Referral, type InsertReferral, type DailyCheckin,
  type Redemption, type InsertRedemption, type FraudDetection
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, count, sql } from "drizzle-orm";
import { cacheService } from "./cache";
import { QueryOptimizer } from "./performance";

// Transaction helper for atomic operations
interface TransactionContext {
  db: typeof db;
}

export interface IStorage {
  // Transaction-safe operations
  atomicSpinOperation(userId: string, spinData: { reward: number; rewardType: string }): Promise<{ spin: Spin; newBalance: number }>;
  atomicTaskCompletion(userId: string, taskId: string, reward: number): Promise<{ userTask: UserTask; newBalance: number }>;
  atomicCheckinOperation(userId: string, streak: number, reward: number): Promise<{ checkin: DailyCheckin; newBalance: number }>;
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  getUserByReferralCode(referralCode: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(userId: string, updates: Partial<User>): Promise<User>;
  updateUserCoins(userId: string, coins: number): Promise<void>;
  safeUpdateUserCoins(userId: string, coins: number): Promise<{ success: boolean; newBalance: number; error?: string }>;
  
  // Spin operations
  getUserSpinsToday(userId: string): Promise<Spin[]>;
  createSpin(spin: InsertSpin): Promise<Spin>;
  getLastSpin(userId: string): Promise<Spin | undefined>;
  
  // Task operations
  getTasks(): Promise<Task[]>;
  getAllTasks(): Promise<Task[]>; // Admin: includes inactive tasks
  createTask(task: InsertTask): Promise<Task>;
  updateTask(taskId: string, task: Partial<InsertTask>): Promise<Task>;
  deleteTask(taskId: string): Promise<void>;
  getUserCompletedTasks(userId: string): Promise<UserTask[]>;
  completeTask(userTask: InsertUserTask): Promise<UserTask>;
  verifyTask(userTaskId: string): Promise<void>;
  
  // Referral operations
  createReferral(referral: InsertReferral): Promise<Referral>;
  getUserReferrals(userId: string): Promise<Referral[]>;
  verifyReferral(referralId: string): Promise<void>;
  
  // Daily checkin operations
  getTodayCheckin(userId: string): Promise<DailyCheckin | undefined>;
  createDailyCheckin(userId: string, streak: number, reward: number): Promise<DailyCheckin>;
  getUserStreak(userId: string): Promise<number>;
  
  // Redemption operations
  createRedemption(redemption: InsertRedemption): Promise<Redemption>;
  getUserRedemptions(userId: string): Promise<Redemption[]>;
  
  // Leaderboard operations
  getLeaderboard(limit?: number): Promise<(User & { rank: number })[]>;
  getUserRank(userId: string): Promise<number>;
  
  // Fraud detection
  createFraudDetection(detection: Omit<FraudDetection, 'id' | 'createdAt'>): Promise<FraudDetection>;
  getUsersByIp(ipAddress: string): Promise<User[]>;
  getUsersByDevice(deviceId: string): Promise<User[]>;
}

export class DatabaseStorage implements IStorage {
  private queryOptimizer = new QueryOptimizer();
  async getUser(id: string): Promise<User | undefined> {
    return this.queryOptimizer.cachedQuery(
      `user:${id}`,
      async () => {
        const [user] = await db.select().from(users).where(eq(users.id, id));
        return user || undefined;
      },
      600 // Cache for 10 minutes
    );
  }

  async getUserByTelegramId(telegramId: string): Promise<User | undefined> {
    // Temporarily disable caching to fix balance issue
    const [user] = await db.select().from(users).where(eq(users.telegramId, telegramId));
    return user || undefined;
  }

  async getUserByReferralCode(referralCode: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.referralCode, referralCode));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ 
        ...updates,
        updatedAt: sql`now()`
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async updateUserCoins(userId: string, coins: number): Promise<void> {
    await db
      .update(users)
      .set({ 
        coins,
        updatedAt: sql`now()`
      })
      .where(eq(users.id, userId));
    
    // Invalidate user cache
    await cacheService.del(`user:${userId}`);
    await cacheService.del(`user-balance:${userId}`);
  }

  // TRANSACTION-SAFE: Safe coin update with validation
  async safeUpdateUserCoins(userId: string, coins: number): Promise<{ success: boolean; newBalance: number; error?: string }> {
    try {
      // Validate inputs
      if (!userId || coins < 0) {
        return { success: false, newBalance: 0, error: "Invalid input: coins cannot be negative" };
      }

      // Get current user to verify existence
      const user = await this.getUser(userId);
      if (!user) {
        return { success: false, newBalance: 0, error: "User not found" };
      }

      // Update with validation
      const [updatedUser] = await db
        .update(users)
        .set({ 
          coins,
          updatedAt: sql`now()`
        })
        .where(eq(users.id, userId))
        .returning();

      if (!updatedUser) {
        return { success: false, newBalance: user.coins, error: "Failed to update balance" };
      }

      // Invalidate cache
      await cacheService.del(`user:${userId}`);
      await cacheService.del(`user-balance:${userId}`);

      return { success: true, newBalance: updatedUser.coins };
    } catch (error) {
      console.error("Safe coin update failed:", error);
      return { success: false, newBalance: 0, error: "Database error occurred" };
    }
  }

  // TRANSACTION-SAFE: Atomic spin operation
  async atomicSpinOperation(userId: string, spinData: { reward: number; rewardType: string }): Promise<{ spin: Spin; newBalance: number }> {
    return await db.transaction(async (tx) => {
      try {
        // Get current user
        const [user] = await tx.select().from(users).where(eq(users.id, userId));
        if (!user) {
          throw new Error("User not found");
        }

        // Create spin record first
        const [spin] = await tx
          .insert(spins)
          .values({
            userId,
            reward: spinData.reward,
            rewardType: spinData.rewardType,
            isBonus: false
          })
          .returning();

        // Update user coins if reward is coins
        let newBalance = user.coins;
        if (spinData.rewardType === 'coins') {
          newBalance = user.coins + spinData.reward;
          
          const [updatedUser] = await tx
            .update(users)
            .set({ 
              coins: newBalance,
              updatedAt: sql`now()`
            })
            .where(eq(users.id, userId))
            .returning();

          if (!updatedUser) {
            throw new Error("Failed to update user balance");
          }
        }

        // COMPREHENSIVE CACHE INVALIDATION - Spin Operation
        await Promise.all([
          cacheService.del(`user:${userId}`),
          cacheService.del(`user-balance:${userId}`),
          cacheService.del(`user-spins:${userId}`),
          cacheService.del(`user-rank:${userId}`),
          cacheService.del(`leaderboard`),
          cacheService.del(`daily-stats`)
        ]);

        return { spin, newBalance };
      } catch (error) {
        console.error("Atomic spin operation failed:", error);
        throw error; // This will trigger rollback
      }
    });
  }

  // TRANSACTION-SAFE: Atomic task completion
  async atomicTaskCompletion(userId: string, taskId: string, reward: number): Promise<{ userTask: UserTask; newBalance: number }> {
    return await db.transaction(async (tx) => {
      try {
        // Get current user
        const [user] = await tx.select().from(users).where(eq(users.id, userId));
        if (!user) {
          throw new Error("User not found");
        }

        // Check if task already completed
        const existingCompletion = await tx
          .select()
          .from(userTasks)
          .where(and(eq(userTasks.userId, userId), eq(userTasks.taskId, taskId)));

        if (existingCompletion.length > 0) {
          throw new Error("Task already completed");
        }

        // Create task completion
        const [userTask] = await tx
          .insert(userTasks)
          .values({
            userId,
            taskId,
            verified: true, // Auto-verify for simplicity
            completedAt: sql`now()`,
            verifiedAt: sql`now()`
          })
          .returning();

        // Update user coins
        const newBalance = user.coins + reward;
        const [updatedUser] = await tx
          .update(users)
          .set({ 
            coins: newBalance,
            updatedAt: sql`now()`
          })
          .where(eq(users.id, userId))
          .returning();

        if (!updatedUser) {
          throw new Error("Failed to update user balance");
        }

        // COMPREHENSIVE CACHE INVALIDATION - Task Completion
        await Promise.all([
          cacheService.del(`user:${userId}`),
          cacheService.del(`user-balance:${userId}`),
          cacheService.del(`user-tasks:${userId}`),
          cacheService.del(`user-rank:${userId}`),
          cacheService.del(`leaderboard`),
          cacheService.del(`daily-stats`)
        ]);

        return { userTask, newBalance };
      } catch (error) {
        console.error("Atomic task completion failed:", error);
        throw error; // This will trigger rollback
      }
    });
  }

  // TRANSACTION-SAFE: Atomic daily checkin
  async atomicCheckinOperation(userId: string, streak: number, reward: number): Promise<{ checkin: DailyCheckin; newBalance: number }> {
    return await db.transaction(async (tx) => {
      try {
        // Get current user
        const [user] = await tx.select().from(users).where(eq(users.id, userId));
        if (!user) {
          throw new Error("User not found");
        }

        // Create checkin record
        const [checkin] = await tx
          .insert(dailyCheckins)
          .values({
            userId,
            streak,
            reward
          })
          .returning();

        // Update user coins
        const newBalance = user.coins + reward;
        const [updatedUser] = await tx
          .update(users)
          .set({ 
            coins: newBalance,
            updatedAt: sql`now()`
          })
          .where(eq(users.id, userId))
          .returning();

        if (!updatedUser) {
          throw new Error("Failed to update user balance");
        }

        // COMPREHENSIVE CACHE INVALIDATION - Daily Checkin
        await Promise.all([
          cacheService.del(`user:${userId}`),
          cacheService.del(`user-balance:${userId}`),
          cacheService.del(`user-checkins:${userId}`),
          cacheService.del(`user-rank:${userId}`),
          cacheService.del(`leaderboard`),
          cacheService.del(`daily-stats`)
        ]);

        return { checkin, newBalance };
      } catch (error) {
        console.error("Atomic checkin operation failed:", error);
        throw error; // This will trigger rollback
      }
    });
  }

  async getUserSpinsToday(userId: string): Promise<Spin[]> {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    return await db
      .select()
      .from(spins)
      .where(
        and(
          eq(spins.userId, userId),
          gte(spins.spinDate, today),
          lte(spins.spinDate, tomorrow)
        )
      )
      .orderBy(desc(spins.spinDate));
  }

  async createSpin(spin: InsertSpin): Promise<Spin> {
    const [newSpin] = await db
      .insert(spins)
      .values(spin)
      .returning();
    return newSpin;
  }

  async getLastSpin(userId: string): Promise<Spin | undefined> {
    const [lastSpin] = await db
      .select()
      .from(spins)
      .where(eq(spins.userId, userId))
      .orderBy(desc(spins.spinDate))
      .limit(1);
    return lastSpin || undefined;
  }

  async getLastRegularSpin(userId: string): Promise<Spin | undefined> {
    const [lastRegularSpin] = await db
      .select()
      .from(spins)
      .where(and(eq(spins.userId, userId), eq(spins.isBonus, false)))
      .orderBy(desc(spins.spinDate))
      .limit(1);
    return lastRegularSpin || undefined;
  }

  async getTasks(): Promise<Task[]> {
    return this.queryOptimizer.cachedQuery(
      'tasks:active',
      async () => {
        return await db
          .select()
          .from(tasks)
          .where(eq(tasks.isActive, true))
          .orderBy(tasks.createdAt);
      },
      600 // Cache for 10 minutes
    );
  }

  async getAllTasks(): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .orderBy(tasks.createdAt);
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db
      .insert(tasks)
      .values(task)
      .returning();
    
    // Invalidate tasks cache
    await cacheService.del('query:tasks:active');
    await cacheService.del('query:tasks:all');
    
    return newTask;
  }

  async updateTask(taskId: string, task: Partial<InsertTask>): Promise<Task> {
    const [updatedTask] = await db
      .update(tasks)
      .set(task)
      .where(eq(tasks.id, taskId))
      .returning();
    
    // Invalidate tasks cache
    await cacheService.del('query:tasks:active');
    await cacheService.del('query:tasks:all');
    
    return updatedTask;
  }

  async deleteTask(taskId: string): Promise<void> {
    await db
      .delete(tasks)
      .where(eq(tasks.id, taskId));
    
    // Invalidate tasks cache
    await cacheService.del('query:tasks:active');
    await cacheService.del('query:tasks:all');
  }

  async getUserCompletedTasks(userId: string): Promise<UserTask[]> {
    return await db
      .select()
      .from(userTasks)
      .where(eq(userTasks.userId, userId));
  }

  async completeTask(userTask: InsertUserTask): Promise<UserTask> {
    const [completed] = await db
      .insert(userTasks)
      .values(userTask)
      .returning();
    return completed;
  }

  async verifyTask(userTaskId: string): Promise<void> {
    await db
      .update(userTasks)
      .set({ 
        verified: true,
        verifiedAt: sql`now()`
      })
      .where(eq(userTasks.id, userTaskId));
  }

  async deleteUserTask(userTaskId: string): Promise<void> {
    await db
      .delete(userTasks)
      .where(eq(userTasks.id, userTaskId));
  }

  async createReferral(referral: InsertReferral): Promise<Referral> {
    const [newReferral] = await db
      .insert(referrals)
      .values({
        ...referral,
        status: 'verified', // Immediate verification
        verifiedAt: sql`now()` // Set verification timestamp immediately
      })
      .returning();
    return newReferral;
  }

  async getUserReferrals(userId: string): Promise<Referral[]> {
    return await db
      .select()
      .from(referrals)
      .where(eq(referrals.referrerId, userId))
      .orderBy(desc(referrals.createdAt));
  }

  async verifyReferral(referralId: string): Promise<void> {
    await db
      .update(referrals)
      .set({ 
        status: 'verified',
        verifiedAt: sql`now()`
      })
      .where(eq(referrals.id, referralId));
  }

  async getTodayCheckin(userId: string): Promise<DailyCheckin | undefined> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [checkin] = await db
      .select()
      .from(dailyCheckins)
      .where(
        and(
          eq(dailyCheckins.userId, userId),
          gte(dailyCheckins.checkinDate, today),
          lte(dailyCheckins.checkinDate, tomorrow)
        )
      );
    return checkin || undefined;
  }

  async createDailyCheckin(userId: string, streak: number, reward: number): Promise<DailyCheckin> {
    const [checkin] = await db
      .insert(dailyCheckins)
      .values({
        userId,
        streak,
        reward
      })
      .returning();
    return checkin;
  }

  async getUserStreak(userId: string): Promise<number> {
    const [lastCheckin] = await db
      .select()
      .from(dailyCheckins)
      .where(eq(dailyCheckins.userId, userId))
      .orderBy(desc(dailyCheckins.checkinDate))
      .limit(1);
    
    if (!lastCheckin) return 0;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    if (lastCheckin.checkinDate >= yesterday) {
      return lastCheckin.streak;
    }
    return 0;
  }

  async createRedemption(redemption: InsertRedemption): Promise<Redemption> {
    const [newRedemption] = await db
      .insert(redemptions)
      .values(redemption)
      .returning();
    return newRedemption;
  }

  async getUserRedemptions(userId: string): Promise<Redemption[]> {
    return await db
      .select()
      .from(redemptions)
      .where(eq(redemptions.userId, userId))
      .orderBy(desc(redemptions.createdAt));
  }

  async getLeaderboard(limit: number = 10): Promise<(User & { rank: number })[]> {
    const leaderboard = await db
      .select({
        id: users.id,
        telegramId: users.telegramId,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        coins: users.coins,
        level: users.level,
        referralCode: users.referralCode,
        referredBy: users.referredBy,
        ipAddress: users.ipAddress,
        deviceId: users.deviceId,
        dailyStreak: users.dailyStreak,
        lastDailyCheck: users.lastDailyCheck,
        totalReferrals: users.totalReferrals,
        pendingReferrals: users.pendingReferrals,
        isActive: users.isActive,
        isBanned: users.isBanned,
        banReason: users.banReason,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        rank: sql<number>`ROW_NUMBER() OVER (ORDER BY ${users.totalReferrals} DESC)`
      })
      .from(users)
      .where(eq(users.isActive, true))
      .orderBy(desc(users.totalReferrals))
      .limit(limit);

    return leaderboard;
  }

  async getUserRank(userId: string): Promise<number> {
    const result = await db
      .select({
        rank: sql<number>`ROW_NUMBER() OVER (ORDER BY ${users.totalReferrals} DESC)`
      })
      .from(users)
      .where(and(eq(users.id, userId), eq(users.isActive, true)));

    return result[0]?.rank || 0;
  }

  async createFraudDetection(detection: Omit<FraudDetection, 'id' | 'createdAt'>): Promise<FraudDetection> {
    const [newDetection] = await db
      .insert(fraudDetection)
      .values(detection)
      .returning();
    return newDetection;
  }

  async getUsersByIp(ipAddress: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.ipAddress, ipAddress));
  }

  async getUsersByDevice(deviceId: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.deviceId, deviceId));
  }
}

export const storage = new DatabaseStorage();
