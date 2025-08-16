import { db } from "./db";
import { 
  users, 
  fraudDetection, 
  fraudPatterns, 
  accountVerification,
  referrals,
  spins,
  userTasks
} from "@shared/schema";
import { eq, and, sql, desc, gte } from "drizzle-orm";

interface FraudRisk {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number;
  riskFactors: string[];
  recommendations: string[];
}

interface UserActivity {
  userId: string;
  ipAddress?: string;
  deviceId?: string;
  recentSpins: number;
  recentReferrals: number;
  recentTaskCompletions: number;
  accountAge: number; // days
  totalEarnings: number;
}

export class FraudDetectionService {
  
  // Main fraud assessment function
  async assessUserRisk(userId: string, activityData: Partial<UserActivity>): Promise<FraudRisk> {
    const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user.length) {
      throw new Error('User not found');
    }

    const userRecord = user[0];
    let riskScore = 0;
    const riskFactors: string[] = [];
    const recommendations: string[] = [];

    // 1. Check IP address limits (max 3 accounts per IP)
    if (activityData.ipAddress) {
      const ipRisk = await this.checkIPRisk(activityData.ipAddress, userId);
      riskScore += ipRisk.score;
      riskFactors.push(...ipRisk.factors);
    }

    // 2. Check device limits (max 2 accounts per device)
    if (activityData.deviceId) {
      const deviceRisk = await this.checkDeviceRisk(activityData.deviceId, userId);
      riskScore += deviceRisk.score;
      riskFactors.push(...deviceRisk.factors);
    }

    // 3. Check referral patterns
    const referralRisk = await this.checkReferralPatterns(userId);
    riskScore += referralRisk.score;
    riskFactors.push(...referralRisk.factors);

    // 4. Check rapid earning patterns
    const earningRisk = await this.checkRapidEarning(userId);
    riskScore += earningRisk.score;
    riskFactors.push(...earningRisk.factors);

    // 5. Check account verification status
    const verificationRisk = await this.checkAccountVerification(userId);
    riskScore += verificationRisk.score;
    riskFactors.push(...verificationRisk.factors);

    // Determine overall risk level
    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (riskScore >= 80) {
      riskLevel = 'critical';
      recommendations.push('Immediate account review required');
      recommendations.push('Consider temporary suspension');
    } else if (riskScore >= 60) {
      riskLevel = 'high';
      recommendations.push('Enhanced monitoring required');
      recommendations.push('Manual verification recommended');
    } else if (riskScore >= 30) {
      riskLevel = 'medium';
      recommendations.push('Increased monitoring');
      recommendations.push('Additional verification steps');
    } else {
      riskLevel = 'low';
      recommendations.push('Standard monitoring');
    }

    // Log the risk assessment
    await this.logFraudDetection(userId, riskLevel, riskFactors, riskScore);

    return {
      riskLevel,
      riskScore,
      riskFactors,
      recommendations
    };
  }

  // Check IP address risk
  private async checkIPRisk(ipAddress: string, currentUserId: string) {
    const usersWithSameIP = await db
      .select()
      .from(users)
      .where(and(
        eq(users.ipAddress, ipAddress),
        sql`${users.id} != ${currentUserId}`
      ));

    let score = 0;
    const factors: string[] = [];

    if (usersWithSameIP.length >= 3) {
      score += 40;
      factors.push(`IP address limit exceeded: ${usersWithSameIP.length} accounts`);
    } else if (usersWithSameIP.length >= 2) {
      score += 20;
      factors.push(`Multiple accounts from same IP: ${usersWithSameIP.length}`);
    }

    // Check for banned users from same IP
    const bannedFromIP = usersWithSameIP.filter(u => u.isBanned);
    if (bannedFromIP.length > 0) {
      score += 30;
      factors.push(`Banned accounts from same IP: ${bannedFromIP.length}`);
    }

    return { score, factors };
  }

  // Check device risk
  private async checkDeviceRisk(deviceId: string, currentUserId: string) {
    const usersWithSameDevice = await db
      .select()
      .from(users)
      .where(and(
        eq(users.deviceId, deviceId),
        sql`${users.id} != ${currentUserId}`
      ));

    let score = 0;
    const factors: string[] = [];

    if (usersWithSameDevice.length >= 2) {
      score += 35;
      factors.push(`Device limit exceeded: ${usersWithSameDevice.length} accounts`);
    }

    return { score, factors };
  }

  // Check referral patterns for abuse
  private async checkReferralPatterns(userId: string) {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    // Check referrals made in last 24 hours
    const recentReferrals = await db
      .select()
      .from(referrals)
      .where(and(
        eq(referrals.referrerId, userId),
        gte(referrals.createdAt, twentyFourHoursAgo)
      ));

    let score = 0;
    const factors: string[] = [];

    // Excessive referrals in short time
    if (recentReferrals.length >= 10) {
      score += 50;
      factors.push(`Excessive referrals in 24h: ${recentReferrals.length}`);
    } else if (recentReferrals.length >= 5) {
      score += 25;
      factors.push(`High referral activity: ${recentReferrals.length} in 24h`);
    }

    // Check if referred users have similar patterns
    const referredUserIds = recentReferrals.map(r => r.referredId);
    if (referredUserIds.length > 0) {
      const referredUsers = await db
        .select()
        .from(users)
        .where(sql`${users.id} = ANY(${referredUserIds})`);

      // Check for same IP addresses
      const ipGroups = referredUsers.reduce((acc, user) => {
        if (user.ipAddress) {
          acc[user.ipAddress] = (acc[user.ipAddress] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>);

      Object.entries(ipGroups).forEach(([ip, count]) => {
        if (count >= 3) {
          score += 40;
          factors.push(`Referred users from same IP (${ip}): ${count}`);
        }
      });
    }

    return { score, factors };
  }

  // Check for rapid earning patterns
  private async checkRapidEarning(userId: string) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Check spins in last hour
    const recentSpins = await db
      .select()
      .from(spins)
      .where(and(
        eq(spins.userId, userId),
        gte(spins.spinDate, oneHourAgo)
      ));

    // Check task completions in last hour
    const recentTasks = await db
      .select()
      .from(userTasks)
      .where(and(
        eq(userTasks.userId, userId),
        gte(userTasks.completedAt, oneHourAgo)
      ));

    let score = 0;
    const factors: string[] = [];

    // Too many spins in short time (should be limited by game logic)
    if (recentSpins.length > 2) {
      score += 30;
      factors.push(`Excessive spins in 1h: ${recentSpins.length}`);
    }

    // Too many task completions in short time
    if (recentTasks.length > 10) {
      score += 40;
      factors.push(`Rapid task completion: ${recentTasks.length} in 1h`);
    }

    // Check total earnings in 24h
    const daySpins = await db
      .select()
      .from(spins)
      .where(and(
        eq(spins.userId, userId),
        gte(spins.spinDate, twentyFourHoursAgo)
      ));

    const dayTasks = await db
      .select()
      .from(userTasks)
      .where(and(
        eq(userTasks.userId, userId),
        gte(userTasks.completedAt, twentyFourHoursAgo)
      ));

    const totalEarnings = daySpins.reduce((sum, spin) => sum + spin.reward, 0) +
                         dayTasks.length * 1000; // Estimate task rewards

    if (totalEarnings > 50000) { // More than ₹500 in 24h
      score += 25;
      factors.push(`High earnings in 24h: ${totalEarnings} RC`);
    }

    return { score, factors };
  }

  // Check account verification status
  private async checkAccountVerification(userId: string) {
    const verifications = await db
      .select()
      .from(accountVerification)
      .where(eq(accountVerification.userId, userId))
      .orderBy(desc(accountVerification.createdAt));

    let score = 0;
    const factors: string[] = [];

    if (verifications.length === 0) {
      score += 15;
      factors.push('No verification records found');
    } else {
      const latestVerification = verifications[0];
      if (latestVerification.verificationStatus === 'failed') {
        score += 25;
        factors.push('Latest verification failed');
      } else if (latestVerification.verificationStatus === 'suspicious') {
        score += 35;
        factors.push('Marked as suspicious in verification');
      }

      if (latestVerification.riskScore > 70) {
        score += 20;
        factors.push(`High verification risk score: ${latestVerification.riskScore}`);
      }
    }

    return { score, factors };
  }

  // Log fraud detection event
  private async logFraudDetection(
    userId: string, 
    riskLevel: string, 
    riskFactors: string[], 
    riskScore: number
  ) {
    await db.insert(fraudDetection).values({
      userId,
      riskType: 'comprehensive_assessment',
      riskLevel,
      details: {
        riskScore,
        factors: riskFactors,
        timestamp: new Date().toISOString()
      },
      action: riskLevel === 'critical' ? 'account_review' : 
             riskLevel === 'high' ? 'warning' : null,
      actionTaken: false
    });
  }

  // Create account verification record
  async createVerificationRecord(
    userId: string,
    verificationType: string,
    status: 'verified' | 'failed' | 'suspicious',
    verificationData: any,
    riskScore: number
  ) {
    return await db.insert(accountVerification).values({
      userId,
      verificationType,
      verificationStatus: status,
      verificationData,
      riskScore
    });
  }

  // Get user fraud history
  async getUserFraudHistory(userId: string) {
    return await db
      .select()
      .from(fraudDetection)
      .where(eq(fraudDetection.userId, userId))
      .orderBy(desc(fraudDetection.createdAt));
  }

  // Detect fraud patterns across the platform
  async detectFraudPatterns() {
    // Detect IP clusters
    await this.detectIPClusters();
    
    // Detect device clusters
    await this.detectDeviceClusters();
    
    // Detect referral rings
    await this.detectReferralRings();
  }

  private async detectIPClusters() {
    const ipClusters = await db
      .select({
        ipAddress: users.ipAddress,
        userCount: sql<number>`COUNT(*)`.as('userCount'),
        totalCoins: sql<number>`SUM(${users.coins})`.as('totalCoins')
      })
      .from(users)
      .where(sql`${users.ipAddress} IS NOT NULL`)
      .groupBy(users.ipAddress)
      .having(sql`COUNT(*) >= 4`); // 4+ accounts from same IP

    for (const cluster of ipClusters) {
      await db.insert(fraudPatterns).values({
        patternType: 'ip_cluster',
        identifiers: { ip: cluster.ipAddress },
        severity: cluster.userCount >= 6 ? 'high' : 'medium',
        affectedUsers: cluster.userCount,
        totalCoinsInvolved: cluster.totalCoins || 0
      });
    }
  }

  private async detectDeviceClusters() {
    const deviceClusters = await db
      .select({
        deviceId: users.deviceId,
        userCount: sql<number>`COUNT(*)`.as('userCount'),
        totalCoins: sql<number>`SUM(${users.coins})`.as('totalCoins')
      })
      .from(users)
      .where(sql`${users.deviceId} IS NOT NULL`)
      .groupBy(users.deviceId)
      .having(sql`COUNT(*) >= 3`); // 3+ accounts from same device

    for (const cluster of deviceClusters) {
      await db.insert(fraudPatterns).values({
        patternType: 'device_cluster',
        identifiers: { deviceId: cluster.deviceId },
        severity: 'high',
        affectedUsers: cluster.userCount,
        totalCoinsInvolved: cluster.totalCoins || 0
      });
    }
  }

  private async detectReferralRings() {
    // Complex query to detect circular referral patterns
    // This is a simplified version - in practice, you'd want more sophisticated graph analysis
    const suspiciousReferrals = await db
      .select({
        referrerId: referrals.referrerId,
        referralCount: sql<number>`COUNT(*)`.as('referralCount')
      })
      .from(referrals)
      .where(gte(referrals.createdAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)))
      .groupBy(referrals.referrerId)
      .having(sql`COUNT(*) >= 20`); // 20+ referrals in a week

    for (const suspicious of suspiciousReferrals) {
      await db.insert(fraudPatterns).values({
        patternType: 'referral_ring',
        identifiers: { referrerId: suspicious.referrerId },
        severity: suspicious.referralCount >= 50 ? 'critical' : 'high',
        affectedUsers: suspicious.referralCount,
        totalCoinsInvolved: suspicious.referralCount * 1500 // Standard referral reward
      });
    }
  }
}

export const fraudDetectionService = new FraudDetectionService();