import { db } from "./db";
import { 
  analyticsEvents, 
  dailyStats, 
  userRetention,
  users,
  tasks,
  redemptions,
  spins,
  dailyCheckins,
  referrals
} from "@shared/schema";
import { eq, and, gte, lte, desc, asc, sql, count, sum } from "drizzle-orm";

interface AnalyticsData {
  userId?: string;
  eventType: 'spin' | 'task_complete' | 'daily_checkin' | 'referral' | 'redemption' | 'login';
  eventData?: any;
  coinValue?: number;
  platform?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface DashboardMetrics {
  overview: {
    totalUsers: number;
    activeUsersToday: number;
    totalCoinsIssued: number;
    totalRedemptions: number;
    revenue: number;
  };
  growth: {
    userGrowth: Array<{ date: string; users: number; newUsers: number }>;
    engagement: Array<{ date: string; spins: number; tasks: number; checkins: number }>;
  };
  retention: {
    day1: number;
    day3: number;
    day7: number;
    day30: number;
  };
  geographic: Array<{ country: string; users: number; percentage: number }>;
  tasks: Array<{ taskId: string; title: string; completions: number; successRate: number }>;
  redemptions: {
    byType: Array<{ type: string; count: number; value: number }>;
    trends: Array<{ date: string; count: number; value: number }>;
  };
}

export class AnalyticsService {

  // Track user event
  async trackEvent(data: AnalyticsData): Promise<void> {
    try {
      await db.insert(analyticsEvents).values({
        userId: data.userId,
        eventType: data.eventType,
        eventData: data.eventData || {},
        coinValue: data.coinValue || 0,
        platform: data.platform || 'telegram',
        ipAddress: data.ipAddress,
        userAgent: data.userAgent
      });

      // Update daily stats if significant event
      if (['spin', 'task_complete', 'daily_checkin', 'referral', 'redemption'].includes(data.eventType)) {
        await this.updateDailyStats(data);
      }

      // Update user retention tracking
      if (data.userId && ['login', 'spin', 'task_complete', 'daily_checkin'].includes(data.eventType)) {
        await this.updateUserRetention(data.userId);
      }
    } catch (error) {
      console.error('Analytics tracking error:', error);
    }
  }

  // Update daily statistics
  private async updateDailyStats(data: AnalyticsData): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    
    // Get or create today's stats
    let [stats] = await db
      .select()
      .from(dailyStats)
      .where(eq(dailyStats.date, today));

    if (!stats) {
      // Create new daily stats entry
      const newUsersToday = await db
        .select({ count: count() })
        .from(users)
        .where(gte(users.createdAt, new Date(today)));

      const activeUsersToday = await db
        .select({ count: count() })
        .from(analyticsEvents)
        .where(and(
          gte(analyticsEvents.createdAt, new Date(today)),
          sql`${analyticsEvents.userId} IS NOT NULL`
        ));

      await db.insert(dailyStats).values({
        date: today,
        newUsers: newUsersToday[0]?.count || 0,
        activeUsers: activeUsersToday[0]?.count || 0,
        totalSpins: data.eventType === 'spin' ? 1 : 0,
        totalTaskCompletions: data.eventType === 'task_complete' ? 1 : 0,
        totalReferrals: data.eventType === 'referral' ? 1 : 0,
        totalRedemptions: data.eventType === 'redemption' ? 1 : 0,
        coinsIssued: data.eventType === 'redemption' ? 0 : (data.coinValue || 0),
        coinsRedeemed: data.eventType === 'redemption' ? Math.abs(data.coinValue || 0) : 0,
        revenue: '0'
      });
    } else {
      // Update existing stats
      const updates: any = {};
      
      switch (data.eventType) {
        case 'spin':
          updates.totalSpins = stats.totalSpins + 1;
          updates.coinsIssued = stats.coinsIssued + (data.coinValue || 0);
          break;
        case 'task_complete':
          updates.totalTaskCompletions = stats.totalTaskCompletions + 1;
          updates.coinsIssued = stats.coinsIssued + (data.coinValue || 0);
          break;
        case 'referral':
          updates.totalReferrals = stats.totalReferrals + 1;
          updates.coinsIssued = stats.coinsIssued + (data.coinValue || 0);
          break;
        case 'redemption':
          updates.totalRedemptions = stats.totalRedemptions + 1;
          updates.coinsRedeemed = stats.coinsRedeemed + Math.abs(data.coinValue || 0);
          break;
      }

      if (Object.keys(updates).length > 0) {
        await db
          .update(dailyStats)
          .set(updates)
          .where(eq(dailyStats.date, today));
      }
    }
  }

  // Update user retention tracking
  private async updateUserRetention(userId: string): Promise<void> {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user.length) return;

    const registrationDate = user[0].createdAt.toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    // Get or create retention record
    let [retention] = await db
      .select()
      .from(userRetention)
      .where(eq(userRetention.userId, userId));

    if (!retention) {
      retention = {
        id: '',
        userId,
        registrationDate,
        day1: false,
        day3: false,
        day7: false,
        day30: false,
        lastActiveDate: today,
        createdAt: new Date()
      };

      await db.insert(userRetention).values(retention);
    }

    // Calculate days since registration
    const regDate = new Date(registrationDate);
    const currentDate = new Date(today);
    const daysSinceReg = Math.floor((currentDate.getTime() - regDate.getTime()) / (1000 * 60 * 60 * 24));

    // Update retention flags
    const updates: any = { lastActiveDate: today };

    if (daysSinceReg >= 1 && !retention.day1) updates.day1 = true;
    if (daysSinceReg >= 3 && !retention.day3) updates.day3 = true;
    if (daysSinceReg >= 7 && !retention.day7) updates.day7 = true;
    if (daysSinceReg >= 30 && !retention.day30) updates.day30 = true;

    if (Object.keys(updates).length > 0) {
      await db
        .update(userRetention)
        .set(updates)
        .where(eq(userRetention.userId, userId));
    }
  }

  // Get comprehensive dashboard metrics
  async getDashboardMetrics(dateRange: { start: string; end: string }): Promise<DashboardMetrics> {
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);

    // Overview metrics
    const totalUsers = await db.select({ count: count() }).from(users);
    
    const activeUsersToday = await db
      .select({ count: count() })
      .from(analyticsEvents)
      .where(and(
        gte(analyticsEvents.createdAt, new Date(new Date().toISOString().split('T')[0])),
        sql`${analyticsEvents.userId} IS NOT NULL`
      ));

    const totalCoinsIssued = await db
      .select({ total: sum(dailyStats.coinsIssued) })
      .from(dailyStats)
      .where(and(
        gte(dailyStats.date, dateRange.start),
        lte(dailyStats.date, dateRange.end)
      ));

    const totalRedemptions = await db
      .select({ count: count() })
      .from(redemptions)
      .where(and(
        gte(redemptions.createdAt, startDate),
        lte(redemptions.createdAt, endDate)
      ));

    // User growth trends
    const userGrowth = await db
      .select({
        date: dailyStats.date,
        users: sql<number>`SUM(${dailyStats.activeUsers}) OVER (ORDER BY ${dailyStats.date})`,
        newUsers: dailyStats.newUsers
      })
      .from(dailyStats)
      .where(and(
        gte(dailyStats.date, dateRange.start),
        lte(dailyStats.date, dateRange.end)
      ))
      .orderBy(asc(dailyStats.date));

    // Engagement trends
    const engagement = await db
      .select({
        date: dailyStats.date,
        spins: dailyStats.totalSpins,
        tasks: dailyStats.totalTaskCompletions,
        checkins: sql<number>`(SELECT COUNT(*) FROM ${dailyCheckins} WHERE DATE(${dailyCheckins.checkinDate}) = ${dailyStats.date})`
      })
      .from(dailyStats)
      .where(and(
        gte(dailyStats.date, dateRange.start),
        lte(dailyStats.date, dateRange.end)
      ))
      .orderBy(asc(dailyStats.date));

    // Retention metrics
    const retentionData = await db
      .select({
        day1: sql<number>`COUNT(CASE WHEN ${userRetention.day1} THEN 1 END)`,
        day3: sql<number>`COUNT(CASE WHEN ${userRetention.day3} THEN 1 END)`,
        day7: sql<number>`COUNT(CASE WHEN ${userRetention.day7} THEN 1 END)`,
        day30: sql<number>`COUNT(CASE WHEN ${userRetention.day30} THEN 1 END)`,
        total: count()
      })
      .from(userRetention);

    // Task performance
    const taskPerformance = await db
      .select({
        taskId: tasks.id,
        title: tasks.title,
        completions: sql<number>`COUNT(${analyticsEvents.id})`,
        totalAttempts: sql<number>`COUNT(${analyticsEvents.id})`
      })
      .from(tasks)
      .leftJoin(analyticsEvents, and(
        eq(analyticsEvents.eventType, 'task_complete'),
        sql`${analyticsEvents.eventData}->>'taskId' = ${tasks.id}`
      ))
      .groupBy(tasks.id, tasks.title)
      .orderBy(desc(sql<number>`COUNT(${analyticsEvents.id})`));

    // Redemption analysis
    const redemptionsByType = await db
      .select({
        type: redemptions.type,
        count: count(),
        value: sql<number>`SUM(CAST(${redemptions.amount} AS DECIMAL))`
      })
      .from(redemptions)
      .where(and(
        gte(redemptions.createdAt, startDate),
        lte(redemptions.createdAt, endDate)
      ))
      .groupBy(redemptions.type);

    const redemptionTrends = await db
      .select({
        date: sql<string>`DATE(${redemptions.createdAt})`,
        count: count(),
        value: sql<number>`SUM(CAST(${redemptions.amount} AS DECIMAL))`
      })
      .from(redemptions)
      .where(and(
        gte(redemptions.createdAt, startDate),
        lte(redemptions.createdAt, endDate)
      ))
      .groupBy(sql<string>`DATE(${redemptions.createdAt})`)
      .orderBy(asc(sql<string>`DATE(${redemptions.createdAt})`));

    const retention = retentionData[0];
    const retentionRates = {
      day1: retention.total > 0 ? (retention.day1 / retention.total) * 100 : 0,
      day3: retention.total > 0 ? (retention.day3 / retention.total) * 100 : 0,
      day7: retention.total > 0 ? (retention.day7 / retention.total) * 100 : 0,
      day30: retention.total > 0 ? (retention.day30 / retention.total) * 100 : 0
    };

    return {
      overview: {
        totalUsers: totalUsers[0]?.count || 0,
        activeUsersToday: activeUsersToday[0]?.count || 0,
        totalCoinsIssued: totalCoinsIssued[0]?.total || 0,
        totalRedemptions: totalRedemptions[0]?.count || 0,
        revenue: 0 // Calculate based on your revenue model
      },
      growth: {
        userGrowth: userGrowth.map(row => ({
          date: row.date,
          users: row.users,
          newUsers: row.newUsers
        })),
        engagement: engagement.map(row => ({
          date: row.date,
          spins: row.spins,
          tasks: row.tasks,
          checkins: row.checkins
        }))
      },
      retention: retentionRates,
      geographic: [], // Implement based on IP geolocation if needed
      tasks: taskPerformance.map(task => ({
        taskId: task.taskId,
        title: task.title,
        completions: task.completions,
        successRate: task.totalAttempts > 0 ? (task.completions / task.totalAttempts) * 100 : 0
      })),
      redemptions: {
        byType: redemptionsByType.map(item => ({
          type: item.type,
          count: item.count,
          value: item.value || 0
        })),
        trends: redemptionTrends.map(item => ({
          date: item.date,
          count: item.count,
          value: item.value || 0
        }))
      }
    };
  }

  // Get real-time metrics
  async getRealTimeMetrics(): Promise<any> {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const todayStats = await db
      .select()
      .from(dailyStats)
      .where(eq(dailyStats.date, today))
      .limit(1);

    const yesterdayStats = await db
      .select()
      .from(dailyStats)
      .where(eq(dailyStats.date, yesterday))
      .limit(1);

    const recentEvents = await db
      .select({
        event: analyticsEvents,
        user: users
      })
      .from(analyticsEvents)
      .leftJoin(users, eq(analyticsEvents.userId, users.id))
      .where(gte(analyticsEvents.createdAt, new Date(Date.now() - 60 * 60 * 1000))) // Last hour
      .orderBy(desc(analyticsEvents.createdAt))
      .limit(50);

    return {
      today: todayStats[0] || null,
      yesterday: yesterdayStats[0] || null,
      recentActivity: recentEvents,
      trends: {
        userGrowth: todayStats[0] && yesterdayStats[0] 
          ? ((todayStats[0].newUsers - yesterdayStats[0].newUsers) / Math.max(yesterdayStats[0].newUsers, 1)) * 100
          : 0,
        engagement: todayStats[0] && yesterdayStats[0]
          ? ((todayStats[0].totalSpins + todayStats[0].totalTaskCompletions) - 
             (yesterdayStats[0].totalSpins + yesterdayStats[0].totalTaskCompletions)) / 
             Math.max((yesterdayStats[0].totalSpins + yesterdayStats[0].totalTaskCompletions), 1) * 100
          : 0
      }
    };
  }

  // Generate automated insights
  async generateInsights(dateRange: { start: string; end: string }): Promise<string[]> {
    const metrics = await this.getDashboardMetrics(dateRange);
    const insights: string[] = [];

    // User growth insights
    const recentGrowth = metrics.growth.userGrowth.slice(-7);
    const avgNewUsers = recentGrowth.reduce((sum, day) => sum + day.newUsers, 0) / recentGrowth.length;
    if (avgNewUsers > 10) {
      insights.push(`Strong user acquisition: averaging ${avgNewUsers.toFixed(1)} new users per day`);
    }

    // Retention insights
    if (metrics.retention.day7 < 30) {
      insights.push(`7-day retention is ${metrics.retention.day7.toFixed(1)}% - consider improving onboarding`);
    }
    if (metrics.retention.day1 > 70) {
      insights.push(`Excellent day-1 retention at ${metrics.retention.day1.toFixed(1)}%`);
    }

    // Task performance insights
    const topTask = metrics.tasks[0];
    if (topTask && topTask.completions > 100) {
      insights.push(`"${topTask.title}" is your most popular task with ${topTask.completions} completions`);
    }

    // Redemption insights
    const totalRedemptionValue = metrics.redemptions.byType.reduce((sum, item) => sum + item.value, 0);
    if (totalRedemptionValue > 1000) {
      insights.push(`High redemption activity: ₹${totalRedemptionValue.toLocaleString()} in payouts`);
    }

    return insights;
  }
}

export const analyticsService = new AnalyticsService();