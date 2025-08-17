import { db } from './db';
import { 
  brands, 
  campaigns, 
  sponsoredTasks, 
  sponsoredTaskCompletions,
  campaignAnalytics,
  brandTransactions,
  type Brand,
  type Campaign,
  type InsertBrand,
  type InsertCampaign,
  type InsertSponsoredTask,
  type SponsoredTask
} from '@shared/schema';
import { eq, desc, sum, count, and, gte, lte, sql } from 'drizzle-orm';

export class BrandService {
  // Brand Management
  async createBrand(brandData: InsertBrand): Promise<Brand> {
    const [brand] = await db.insert(brands).values({
      ...brandData,
      verificationStatus: 'pending',
      accountBalance: 0,
      totalSpent: 0,
    }).returning();
    return brand;
  }

  async getBrandByEmail(email: string): Promise<Brand | undefined> {
    const [brand] = await db.select().from(brands).where(eq(brands.businessEmail, email));
    return brand;
  }

  async getBrand(brandId: string): Promise<Brand | undefined> {
    const [brand] = await db.select().from(brands).where(eq(brands.id, brandId));
    return brand;
  }

  async updateBrandBalance(brandId: string, amount: number): Promise<void> {
    await db.update(brands)
      .set({ 
        accountBalance: sql`${brands.accountBalance} + ${amount}`,
        updatedAt: new Date()
      })
      .where(eq(brands.id, brandId));
  }

  // Campaign Management
  async createCampaign(brandId: string, campaignData: Omit<InsertCampaign, 'brandId'>): Promise<Campaign> {
    const [campaign] = await db.insert(campaigns).values({
      ...campaignData,
      brandId,
      status: 'draft',
      approvalStatus: 'pending',
      totalCompletions: 0,
      totalViews: 0,
      spentAmount: 0,
    }).returning();
    return campaign;
  }

  async getBrandCampaigns(brandId: string): Promise<Campaign[]> {
    return await db.select()
      .from(campaigns)
      .where(eq(campaigns.brandId, brandId))
      .orderBy(desc(campaigns.createdAt));
  }

  async getCampaign(campaignId: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId));
    return campaign;
  }

  async updateCampaignStatus(campaignId: string, status: string, approvalNotes?: string): Promise<void> {
    await db.update(campaigns)
      .set({ 
        status,
        approvalNotes,
        updatedAt: new Date()
      })
      .where(eq(campaigns.id, campaignId));
  }

  // Sponsored Tasks
  async createSponsoredTask(campaignId: string, taskData: Omit<InsertSponsoredTask, 'campaignId'>): Promise<SponsoredTask> {
    const [task] = await db.insert(sponsoredTasks).values({
      ...taskData,
      campaignId,
      isActive: false, // Requires approval
    }).returning();
    return task;
  }

  async getCampaignTasks(campaignId: string): Promise<SponsoredTask[]> {
    return await db.select()
      .from(sponsoredTasks)
      .where(eq(sponsoredTasks.campaignId, campaignId))
      .orderBy(desc(sponsoredTasks.priority), desc(sponsoredTasks.createdAt));
  }

  async getActiveSponsoredTasks(limit: number = 50): Promise<SponsoredTask[]> {
    return await db.select()
      .from(sponsoredTasks)
      .innerJoin(campaigns, eq(sponsoredTasks.campaignId, campaigns.id))
      .where(
        and(
          eq(sponsoredTasks.isActive, true),
          eq(campaigns.status, 'active'),
          eq(campaigns.approvalStatus, 'approved')
        )
      )
      .orderBy(desc(sponsoredTasks.priority))
      .limit(limit);
  }

  // Analytics and Performance
  async getBrandAnalytics(brandId: string, startDate?: Date, endDate?: Date) {
    const dateFilter = startDate && endDate ? 
      and(gte(campaignAnalytics.date, startDate.toISOString().split('T')[0]), 
          lte(campaignAnalytics.date, endDate.toISOString().split('T')[0])) : 
      undefined;

    // Campaign performance
    const campaignPerformance = await db.select({
      campaignId: campaignAnalytics.campaignId,
      totalImpressions: sum(campaignAnalytics.impressions),
      totalClicks: sum(campaignAnalytics.clicks),
      totalCompletions: sum(campaignAnalytics.completions),
      totalSpend: sum(campaignAnalytics.dailySpend),
    })
    .from(campaignAnalytics)
    .innerJoin(campaigns, eq(campaignAnalytics.campaignId, campaigns.id))
    .where(and(eq(campaigns.brandId, brandId), dateFilter))
    .groupBy(campaignAnalytics.campaignId);

    // Overall metrics
    const [overallMetrics] = await db.select({
      totalCampaigns: count(campaigns.id),
      activeCampaigns: sql<number>`count(case when ${campaigns.status} = 'active' then 1 end)`,
      totalSpent: sum(campaigns.spentAmount),
      totalCompletions: sum(campaigns.totalCompletions),
    })
    .from(campaigns)
    .where(eq(campaigns.brandId, brandId));

    return {
      campaignPerformance,
      overallMetrics,
    };
  }

  async getCampaignAnalytics(campaignId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    return await db.select()
      .from(campaignAnalytics)
      .where(
        and(
          eq(campaignAnalytics.campaignId, campaignId),
          gte(campaignAnalytics.date, startDate.toISOString().split('T')[0])
        )
      )
      .orderBy(desc(campaignAnalytics.date));
  }

  // Task Completion Tracking
  async trackTaskCompletion(
    userId: string, 
    sponsoredTaskId: string, 
    campaignId: string,
    verificationData: any = {}
  ) {
    // Check if user already completed this task
    const [existing] = await db.select()
      .from(sponsoredTaskCompletions)
      .where(
        and(
          eq(sponsoredTaskCompletions.userId, userId),
          eq(sponsoredTaskCompletions.sponsoredTaskId, sponsoredTaskId)
        )
      );

    if (existing) {
      throw new Error('Task already completed by this user');
    }

    // Get task details for reward calculation
    const [task] = await db.select()
      .from(sponsoredTasks)
      .where(eq(sponsoredTasks.id, sponsoredTaskId));

    if (!task) {
      throw new Error('Sponsored task not found');
    }

    // Record completion
    const [completion] = await db.insert(sponsoredTaskCompletions).values({
      userId,
      sponsoredTaskId,
      campaignId,
      status: 'pending',
      verificationData,
      coinsAwarded: task.rewardCoins,
    }).returning();

    return completion;
  }

  async verifySponsoredTaskCompletion(completionId: string, status: 'verified' | 'rejected', adminNotes?: string) {
    const [completion] = await db.update(sponsoredTaskCompletions)
      .set({
        status,
        verifiedAt: new Date(),
      })
      .where(eq(sponsoredTaskCompletions.id, completionId))
      .returning();

    if (completion && status === 'verified') {
      // Update campaign stats
      await db.update(campaigns)
        .set({
          totalCompletions: sql`${campaigns.totalCompletions} + 1`,
          spentAmount: sql`${campaigns.spentAmount} + ${completion.coinsAwarded}`,
        })
        .where(eq(campaigns.id, completion.campaignId));

      // Award coins to user (this would integrate with your existing user service)
      // await userService.addCoins(completion.userId, completion.coinsAwarded);
    }

    return completion;
  }

  // Billing and Transactions
  async recordTransaction(
    brandId: string, 
    campaignId: string | null, 
    type: string, 
    amount: number, 
    description: string
  ) {
    const [transaction] = await db.insert(brandTransactions).values({
      brandId,
      campaignId,
      type,
      amount,
      description,
      status: 'pending',
    }).returning();

    return transaction;
  }

  async processPayment(brandId: string, amount: number, paymentIntentId: string) {
    // Update brand balance
    await this.updateBrandBalance(brandId, amount);

    // Record transaction
    await this.recordTransaction(
      brandId,
      null,
      'credit',
      amount,
      `Account top-up via Stripe: ${paymentIntentId}`
    );
  }

  // Administrative functions
  async getPendingCampaigns(): Promise<Campaign[]> {
    return await db.select()
      .from(campaigns)
      .where(eq(campaigns.approvalStatus, 'pending'))
      .orderBy(desc(campaigns.createdAt));
  }

  async getAllBrands(): Promise<Brand[]> {
    return await db.select()
      .from(brands)
      .orderBy(desc(brands.createdAt));
  }
}

export const brandService = new BrandService();