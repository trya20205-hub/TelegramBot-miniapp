// Machine Learning Engine for SpinNRewards
// Provides fraud detection, recommendations, and behavioral analysis

interface UserBehaviorData {
  userId: string;
  sessionDuration: number;
  tasksCompleted: number;
  spinFrequency: number;
  referralPattern: number;
  deviceFingerprint: string;
  ipAddress: string;
  timePatterns: number[];
  interactionSpeed: number;
}

interface FraudScore {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  score: number; // 0-100
  factors: string[];
  confidence: number;
}

interface TaskRecommendation {
  taskId: string;
  title: string;
  rewardCoins: number;
  estimatedCompletion: number;
  confidenceScore: number;
  reason: string;
}

interface UserEngagementPrediction {
  retentionProbability: number;
  churnRisk: number;
  optimalNotificationTime: string;
  recommendedActions: string[];
}

export class MLEngine {
  private userProfiles: Map<string, UserBehaviorData> = new Map();
  private fraudPatterns: any[] = [];

  // Advanced Fraud Detection with ML
  async analyzeFraudRisk(userId: string, actionData: any): Promise<FraudScore> {
    const userProfile = this.getUserProfile(userId);
    const riskFactors: string[] = [];
    let riskScore = 0;

    // Behavioral Analysis
    if (actionData.rapidActions && actionData.rapidActions > 10) {
      riskScore += 25;
      riskFactors.push('Suspicious rapid action pattern');
    }

    // Time Pattern Analysis
    const currentHour = new Date().getHours();
    if (currentHour >= 2 && currentHour <= 5) {
      riskScore += 15;
      riskFactors.push('Unusual activity hours');
    }

    // Device Fingerprint Analysis
    if (userProfile && this.isDeviceFingerprinting(userProfile.deviceFingerprint)) {
      riskScore += 30;
      riskFactors.push('Device fingerprint anomaly');
    }

    // IP Geolocation Analysis
    if (await this.isIPSuspicious(actionData.ipAddress)) {
      riskScore += 20;
      riskFactors.push('Suspicious IP address');
    }

    // Referral Pattern Analysis
    if (actionData.referralCount && actionData.referralCount > 20 && actionData.timeframe < 7) {
      riskScore += 35;
      riskFactors.push('Abnormal referral velocity');
    }

    // Network Analysis - Check for coordinated behavior
    if (await this.detectCoordinatedBehavior(userId)) {
      riskScore += 40;
      riskFactors.push('Coordinated network activity detected');
    }

    const riskLevel = this.calculateRiskLevel(riskScore);
    
    return {
      riskLevel,
      score: Math.min(riskScore, 100),
      factors: riskFactors,
      confidence: this.calculateConfidence(riskFactors.length, userProfile ? 0.8 : 0.4)
    };
  }

  // Personalized Task Recommendations
  async generateTaskRecommendations(userId: string, availableTasks: any[]): Promise<TaskRecommendation[]> {
    const userProfile = this.getUserProfile(userId);
    const userHistory = await this.getUserTaskHistory(userId);
    
    const recommendations: TaskRecommendation[] = [];

    for (const task of availableTasks) {
      const score = this.calculateRecommendationScore(task, userProfile, userHistory);
      
      if (score > 0.3) { // Threshold for recommendations
        recommendations.push({
          taskId: task.id,
          title: task.title,
          rewardCoins: task.rewardCoins,
          estimatedCompletion: this.estimateCompletionTime(task, userProfile),
          confidenceScore: score,
          reason: this.generateRecommendationReason(task, userProfile)
        });
      }
    }

    return recommendations
      .sort((a, b) => b.confidenceScore - a.confidenceScore)
      .slice(0, 5); // Top 5 recommendations
  }

  // Dynamic Reward Optimization
  async optimizeRewards(userId: string, baseReward: number): Promise<number> {
    const userProfile = this.getUserProfile(userId);
    const engagementLevel = await this.calculateEngagementLevel(userId);
    
    let multiplier = 1.0;

    // High engagement users get slight bonus
    if (engagementLevel > 0.8) {
      multiplier += 0.1;
    }

    // New users get bonus to encourage retention
    if (await this.isNewUser(userId)) {
      multiplier += 0.2;
    }

    // Users at risk of churning get incentive
    const churnRisk = await this.calculateChurnRisk(userId);
    if (churnRisk > 0.7) {
      multiplier += 0.15;
    }

    // Time-based optimization
    const currentHour = new Date().getHours();
    if (currentHour >= 18 && currentHour <= 22) { // Peak engagement hours
      multiplier += 0.05;
    }

    return Math.round(baseReward * multiplier);
  }

  // User Engagement Prediction
  async predictUserEngagement(userId: string): Promise<UserEngagementPrediction> {
    const userProfile = this.getUserProfile(userId);
    const recentActivity = await this.getRecentActivity(userId);
    
    const retentionProbability = this.calculateRetentionProbability(userProfile, recentActivity);
    const churnRisk = await this.calculateChurnRisk(userId);
    const optimalTime = this.predictOptimalNotificationTime(userProfile);
    
    const recommendedActions = [];
    
    if (churnRisk > 0.6) {
      recommendedActions.push('Send personalized offer');
      recommendedActions.push('Recommend high-value tasks');
    }
    
    if (retentionProbability < 0.4) {
      recommendedActions.push('Trigger re-engagement campaign');
      recommendedActions.push('Offer bonus rewards');
    }
    
    return {
      retentionProbability,
      churnRisk,
      optimalNotificationTime: optimalTime,
      recommendedActions
    };
  }

  // Behavioral Analytics
  async analyzeBehaviorPatterns(userId: string): Promise<any> {
    const userProfile = this.getUserProfile(userId);
    const sessionData = await this.getSessionData(userId);
    
    return {
      engagementLevel: await this.calculateEngagementLevel(userId),
      preferredTaskTypes: this.analyzeTaskPreferences(userId),
      optimalSessionLength: this.calculateOptimalSessionLength(sessionData),
      riskFactors: await this.identifyRiskFactors(userId),
      growthPotential: this.assessGrowthPotential(userProfile)
    };
  }

  // Private helper methods
  private getUserProfile(userId: string): UserBehaviorData | undefined {
    return this.userProfiles.get(userId);
  }

  private calculateRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 30) return 'medium';
    return 'low';
  }

  private calculateConfidence(factorCount: number, baseConfidence: number): number {
    return Math.min(baseConfidence + (factorCount * 0.1), 0.95);
  }

  private isDeviceFingerprinting(fingerprint: string): boolean {
    // Analyze device fingerprint for anomalies
    return fingerprint && fingerprint.length < 10; // Simplified check
  }

  private async isIPSuspicious(ipAddress: string): Promise<boolean> {
    // Check against known suspicious IP ranges
    const suspiciousRanges = ['10.0.0.', '192.168.', '127.0.0.'];
    return suspiciousRanges.some(range => ipAddress?.startsWith(range));
  }

  private async detectCoordinatedBehavior(userId: string): Promise<boolean> {
    // Analyze for coordinated behavior patterns
    // This would typically involve checking recent similar actions across users
    return false; // Simplified implementation
  }

  private calculateRecommendationScore(task: any, userProfile: any, history: any[]): number {
    let score = 0.5; // Base score

    // Task difficulty matching
    if (task.difficulty === 'easy' && (!userProfile || userProfile.tasksCompleted < 5)) {
      score += 0.3;
    }

    // Reward preference
    if (task.rewardCoins > 300) {
      score += 0.2;
    }

    // Avoid recently completed similar tasks
    const recentSimilar = history.filter(h => h.taskType === task.taskType && 
      Date.now() - new Date(h.completedAt).getTime() < 24 * 60 * 60 * 1000);
    
    if (recentSimilar.length > 0) {
      score -= 0.4;
    }

    return Math.max(0, Math.min(1, score));
  }

  private estimateCompletionTime(task: any, userProfile: any): number {
    let baseTime = task.timeToComplete || 300; // 5 minutes default
    
    if (userProfile && userProfile.tasksCompleted > 20) {
      baseTime *= 0.8; // Experienced users are faster
    }
    
    return baseTime;
  }

  private generateRecommendationReason(task: any, userProfile: any): string {
    if (task.rewardCoins > 500) {
      return 'High reward opportunity';
    }
    
    if (!userProfile || userProfile.tasksCompleted < 5) {
      return 'Perfect for beginners';
    }
    
    return 'Matches your interests';
  }

  private async calculateEngagementLevel(userId: string): Promise<number> {
    // Calculate based on recent activity, session duration, task completion rate
    const recentActivity = await this.getRecentActivity(userId);
    
    if (!recentActivity || recentActivity.length === 0) {
      return 0.1;
    }
    
    // Simplified calculation
    const avgSessionDuration = recentActivity.reduce((sum, activity) => 
      sum + (activity.sessionDuration || 300), 0) / recentActivity.length;
    
    return Math.min(avgSessionDuration / 1800, 1.0); // Normalize to 30-minute sessions
  }

  private async isNewUser(userId: string): Promise<boolean> {
    // Check if user registered within last 7 days
    // This would typically query the database
    return false; // Simplified implementation
  }

  private async calculateChurnRisk(userId: string): Promise<number> {
    const recentActivity = await this.getRecentActivity(userId);
    
    if (!recentActivity || recentActivity.length === 0) {
      return 0.9; // High churn risk for inactive users
    }
    
    const daysSinceLastActivity = this.getDaysSinceLastActivity(recentActivity);
    
    if (daysSinceLastActivity > 7) return 0.8;
    if (daysSinceLastActivity > 3) return 0.5;
    return 0.2;
  }

  private predictOptimalNotificationTime(userProfile: any): string {
    if (!userProfile || !userProfile.timePatterns) {
      return '19:00'; // Default evening time
    }
    
    // Find the hour with highest activity
    const maxActivity = Math.max(...userProfile.timePatterns);
    const optimalHour = userProfile.timePatterns.indexOf(maxActivity);
    
    return `${optimalHour.toString().padStart(2, '0')}:00`;
  }

  private calculateRetentionProbability(userProfile: any, recentActivity: any[]): number {
    if (!userProfile || !recentActivity || recentActivity.length === 0) {
      return 0.2;
    }
    
    const engagementScore = recentActivity.length / 30; // Activities in last 30 days
    const consistencyScore = this.calculateConsistencyScore(recentActivity);
    
    return Math.min((engagementScore + consistencyScore) / 2, 0.95);
  }

  private calculateConsistencyScore(activities: any[]): number {
    if (activities.length < 2) return 0.1;
    
    // Calculate variance in activity timing
    const intervals = activities.slice(1).map((activity, index) => 
      new Date(activity.timestamp).getTime() - new Date(activities[index].timestamp).getTime()
    );
    
    const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
    const variance = intervals.reduce((sum, interval) => 
      sum + Math.pow(interval - avgInterval, 2), 0) / intervals.length;
    
    // Lower variance = higher consistency
    return Math.max(0, 1 - (variance / (24 * 60 * 60 * 1000))); // Normalize by day
  }

  private async getRecentActivity(userId: string): Promise<any[]> {
    // This would typically query the database for recent user activities
    return []; // Simplified implementation
  }

  private async getUserTaskHistory(userId: string): Promise<any[]> {
    // This would typically query the database for user's task completion history
    return []; // Simplified implementation
  }

  private async getSessionData(userId: string): Promise<any[]> {
    // This would typically query session analytics data
    return []; // Simplified implementation
  }

  private analyzeTaskPreferences(userId: string): string[] {
    // Analyze which types of tasks the user prefers
    return ['social_follow', 'survey']; // Simplified implementation
  }

  private calculateOptimalSessionLength(sessionData: any[]): number {
    if (!sessionData || sessionData.length === 0) {
      return 600; // 10 minutes default
    }
    
    const avgLength = sessionData.reduce((sum, session) => 
      sum + session.duration, 0) / sessionData.length;
    
    return avgLength;
  }

  private async identifyRiskFactors(userId: string): Promise<string[]> {
    // Identify potential risk factors for this user
    return []; // Simplified implementation
  }

  private assessGrowthPotential(userProfile: any): number {
    if (!userProfile) return 0.5;
    
    // Assess user's potential for increased engagement
    const taskCompletionRate = userProfile.tasksCompleted / 30; // Tasks per month
    const referralRate = userProfile.referralPattern;
    
    return Math.min((taskCompletionRate + referralRate) / 2, 1.0);
  }

  private getDaysSinceLastActivity(activities: any[]): number {
    if (!activities || activities.length === 0) {
      return 999; // Very high number for inactive users
    }
    
    const lastActivity = new Date(activities[activities.length - 1].timestamp);
    const now = new Date();
    
    return Math.floor((now.getTime() - lastActivity.getTime()) / (24 * 60 * 60 * 1000));
  }
}

export const mlEngine = new MLEngine();