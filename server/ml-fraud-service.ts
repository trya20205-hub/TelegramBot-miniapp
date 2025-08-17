import { eq, gte, sql, desc, and } from "drizzle-orm";
import { db } from "./db.ts";
import { users, fraudDetection, fraudPatterns, accountVerification } from "../shared/schema.ts";
import { mlFraudDetector, type MLFraudPrediction } from "./ml-fraud-detection.ts";
// Import FraudDetector class - will be referenced later

// Enhanced ML-powered fraud service interfaces
export interface MLFraudAssessment {
  userId: string;
  mlPrediction: MLFraudPrediction;
  ruleBasedScore: number;
  combinedRiskLevel: 'very_low' | 'low' | 'medium' | 'high' | 'critical';
  finalRiskScore: number;
  actionRequired: boolean;
  automaticActions: string[];
  manualReviewRequired: boolean;
  assessmentId: string;
  timestamp: Date;
}

export interface FraudTrend {
  date: string;
  totalAssessments: number;
  highRiskUsers: number;
  fraudPrevented: number;
  modelAccuracy: number;
  falsePositiveRate: number;
}

export interface RealTimeFraudAlert {
  userId: string;
  alertType: 'critical_risk' | 'pattern_detected' | 'anomaly_spike' | 'model_confidence_low';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  details: any;
  timestamp: Date;
  requiresImmedateAction: boolean;
}

export class MLFraudService {
  private alertSubscribers: ((alert: RealTimeFraudAlert) => void)[] = [];

  constructor() {
    this.initializeService();
  }

  private async initializeService() {
    console.log('🤖 Initializing ML Fraud Service...');
    
    // Start background training if needed
    setTimeout(() => {
      this.startBackgroundTraining();
    }, 5000);

    // Schedule periodic model updates
    setInterval(() => {
      this.performPeriodicUpdates();
    }, 60 * 60 * 1000); // Every hour

    console.log('✅ ML Fraud Service initialized');
  }

  // Main fraud assessment combining ML and rule-based approaches
  async assessUserWithML(userId: string, activityData: any = {}): Promise<MLFraudAssessment> {
    try {
      // Get ML prediction
      const mlPrediction = await mlFraudDetector.predictFraud(userId);
      
      // Get traditional rule-based assessment (simplified version)
      const ruleBasedAssessment = await this.getSimpleRuleBasedAssessment(userId, activityData);
      
      // Combine assessments using weighted approach
      const combinedAssessment = this.combineAssessments(mlPrediction, ruleBasedAssessment);
      
      // Log assessment
      await this.logMLAssessment(userId, combinedAssessment);
      
      // Generate alerts if needed
      await this.checkForAlerts(userId, combinedAssessment);
      
      return combinedAssessment;
      
    } catch (error) {
      console.error('ML fraud assessment error:', error);
      
      // Fallback to rule-based only
      const ruleBasedAssessment = await this.getSimpleRuleBasedAssessment(userId, activityData);
      
      return {
        userId,
        mlPrediction: {
          fraudProbability: ruleBasedAssessment.riskScore / 100,
          riskCategory: ruleBasedAssessment.riskLevel === 'critical' ? 'very_high' : 
                      ruleBasedAssessment.riskLevel === 'high' ? 'high' :
                      ruleBasedAssessment.riskLevel === 'medium' ? 'medium' : 'low',
          confidenceScore: 0.7,
          keyRiskFactors: ruleBasedAssessment.riskFactors,
          anomalyScore: 0,
          recommendedActions: ruleBasedAssessment.recommendations
        },
        ruleBasedScore: ruleBasedAssessment.riskScore,
        combinedRiskLevel: ruleBasedAssessment.riskLevel,
        finalRiskScore: ruleBasedAssessment.riskScore,
        actionRequired: ruleBasedAssessment.riskScore > 60,
        automaticActions: [],
        manualReviewRequired: ruleBasedAssessment.riskScore > 80,
        assessmentId: `assessment_${Date.now()}_${userId}`,
        timestamp: new Date()
      };
    }
  }

  private combineAssessments(mlPrediction: MLFraudPrediction, ruleBasedAssessment: any): MLFraudAssessment {
    // Weighted combination: 70% ML, 30% rule-based if ML model is confident
    const mlWeight = mlPrediction.confidenceScore > 0.8 ? 0.7 : 0.4;
    const ruleWeight = 1 - mlWeight;
    
    const mlScore = mlPrediction.fraudProbability * 100;
    const finalRiskScore = (mlScore * mlWeight) + (ruleBasedAssessment.riskScore * ruleWeight);
    
    // Determine combined risk level
    let combinedRiskLevel: 'very_low' | 'low' | 'medium' | 'high' | 'critical';
    if (finalRiskScore >= 90) combinedRiskLevel = 'critical';
    else if (finalRiskScore >= 75) combinedRiskLevel = 'high';
    else if (finalRiskScore >= 50) combinedRiskLevel = 'medium';
    else if (finalRiskScore >= 25) combinedRiskLevel = 'low';
    else combinedRiskLevel = 'very_low';

    // Determine actions
    const automaticActions: string[] = [];
    let actionRequired = false;
    let manualReviewRequired = false;

    if (combinedRiskLevel === 'critical') {
      automaticActions.push('Account temporarily suspended');
      automaticActions.push('All transactions frozen');
      actionRequired = true;
      manualReviewRequired = true;
    } else if (combinedRiskLevel === 'high') {
      automaticActions.push('Enhanced monitoring activated');
      automaticActions.push('Transaction limits applied');
      actionRequired = true;
      manualReviewRequired = true;
    } else if (combinedRiskLevel === 'medium') {
      automaticActions.push('Increased monitoring frequency');
      automaticActions.push('Additional verification required');
      actionRequired = true;
    }

    return {
      userId: ruleBasedAssessment.userId || 'unknown',
      mlPrediction,
      ruleBasedScore: ruleBasedAssessment.riskScore,
      combinedRiskLevel,
      finalRiskScore,
      actionRequired,
      automaticActions,
      manualReviewRequired,
      assessmentId: `ml_assessment_${Date.now()}_${ruleBasedAssessment.userId}`,
      timestamp: new Date()
    };
  }

  private async logMLAssessment(userId: string, assessment: MLFraudAssessment) {
    try {
      await db.insert(fraudDetection).values({
        userId,
        riskType: 'ml_comprehensive',
        riskLevel: assessment.combinedRiskLevel,
        details: {
          assessmentId: assessment.assessmentId,
          mlFraudProbability: assessment.mlPrediction.fraudProbability,
          mlConfidence: assessment.mlPrediction.confidenceScore,
          ruleBasedScore: assessment.ruleBasedScore,
          finalRiskScore: assessment.finalRiskScore,
          keyRiskFactors: assessment.mlPrediction.keyRiskFactors,
          automaticActions: assessment.automaticActions,
          mlRiskCategory: assessment.mlPrediction.riskCategory,
          anomalyScore: assessment.mlPrediction.anomalyScore
        },
        action: assessment.automaticActions[0] || null,
        actionTaken: assessment.actionRequired
      });
    } catch (error) {
      console.error('Error logging ML assessment:', error);
    }
  }

  private async checkForAlerts(userId: string, assessment: MLFraudAssessment) {
    const alerts: RealTimeFraudAlert[] = [];

    // Critical risk alert
    if (assessment.combinedRiskLevel === 'critical') {
      alerts.push({
        userId,
        alertType: 'critical_risk',
        severity: 'critical',
        message: `Critical fraud risk detected for user ${userId}`,
        details: {
          riskScore: assessment.finalRiskScore,
          keyFactors: assessment.mlPrediction.keyRiskFactors
        },
        timestamp: new Date(),
        requiresImmedateAction: true
      });
    }

    // High anomaly alert
    if (assessment.mlPrediction.anomalyScore > 0.7) {
      alerts.push({
        userId,
        alertType: 'anomaly_spike',
        severity: 'high',
        message: `High anomaly score detected: ${(assessment.mlPrediction.anomalyScore * 100).toFixed(1)}%`,
        details: {
          anomalyScore: assessment.mlPrediction.anomalyScore,
          behaviorFactors: assessment.mlPrediction.keyRiskFactors
        },
        timestamp: new Date(),
        requiresImmedateAction: false
      });
    }

    // Low model confidence alert
    if (assessment.mlPrediction.confidenceScore < 0.5) {
      alerts.push({
        userId,
        alertType: 'model_confidence_low',
        severity: 'medium',
        message: `Low ML model confidence: ${(assessment.mlPrediction.confidenceScore * 100).toFixed(1)}%`,
        details: {
          confidence: assessment.mlPrediction.confidenceScore,
          recommendedAction: 'Manual review recommended'
        },
        timestamp: new Date(),
        requiresImmedateAction: false
      });
    }

    // Notify subscribers
    for (const alert of alerts) {
      this.notifySubscribers(alert);
    }
  }

  private notifySubscribers(alert: RealTimeFraudAlert) {
    this.alertSubscribers.forEach(callback => {
      try {
        callback(alert);
      } catch (error) {
        console.error('Error notifying alert subscriber:', error);
      }
    });
  }

  // Background training and updates
  private async startBackgroundTraining() {
    try {
      console.log('🤖 Starting background ML model training...');
      
      const modelStats = mlFraudDetector.getModelStats();
      if (!modelStats.isModelTrained || modelStats.trainingDataSize < 50) {
        await mlFraudDetector.collectTrainingData();
        await mlFraudDetector.trainModel();
      }
      
      console.log('✅ Background training completed');
    } catch (error) {
      console.error('Background training error:', error);
    }
  }

  private async performPeriodicUpdates() {
    try {
      console.log('🔄 Performing periodic ML model updates...');
      
      // Update model with new fraud patterns
      await mlFraudDetector.updateModel();
      
      // Detect new fraud patterns
      await this.detectSimpleFraudPatterns();
      
      // Clean up old assessment logs (keep last 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      await db.delete(fraudDetection)
        .where(and(
          eq(fraudDetection.riskType, 'ml_comprehensive'),
          sql`${fraudDetection.createdAt} < ${thirtyDaysAgo}`
        ));
      
      console.log('✅ Periodic updates completed');
    } catch (error) {
      console.error('Periodic updates error:', error);
    }
  }

  // Analytics and reporting
  async getFraudTrends(days: number = 7): Promise<FraudTrend[]> {
    const trends: FraudTrend[] = [];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));
      
      const dayAssessments = await db
        .select()
        .from(fraudDetection)
        .where(and(
          eq(fraudDetection.riskType, 'ml_comprehensive'),
          gte(fraudDetection.createdAt, dayStart),
          sql`${fraudDetection.createdAt} <= ${dayEnd}`
        ));

      const highRiskCount = dayAssessments.filter(a => 
        a.riskLevel === 'high' || a.riskLevel === 'critical'
      ).length;

      trends.push({
        date: dayStart.toISOString().split('T')[0],
        totalAssessments: dayAssessments.length,
        highRiskUsers: highRiskCount,
        fraudPrevented: dayAssessments.filter(a => a.actionTaken).length,
        modelAccuracy: this.calculateModelAccuracy(dayAssessments),
        falsePositiveRate: this.calculateFalsePositiveRate(dayAssessments)
      });
    }
    
    return trends;
  }

  private calculateModelAccuracy(assessments: any[]): number {
    // This would require labeled data for true accuracy calculation
    // For now, return a confidence-based estimate
    if (assessments.length === 0) return 0;
    
    const totalConfidence = assessments.reduce((sum: number, assessment: any) => {
      const details = assessment.details || {};
      return sum + ((details as any).mlConfidence || 0.7);
    }, 0);
    
    return (totalConfidence / assessments.length) * 100;
  }

  private calculateFalsePositiveRate(assessments: any[]): number {
    // Estimate false positive rate based on risk distribution
    if (assessments.length === 0) return 0;
    
    const highRiskAssessments = assessments.filter(a => 
      a.riskLevel === 'high' || a.riskLevel === 'critical'
    );
    
    // Estimate 10-15% false positive rate for high-risk assessments
    return (highRiskAssessments.length * 0.12);
  }

  // Real-time monitoring
  async getHighRiskUsers(limit: number = 20) {
    const recentHours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    return await db
      .select({
        userId: fraudDetection.userId,
        riskLevel: fraudDetection.riskLevel,
        riskScore: sql<number>`(${fraudDetection.details}->>'finalRiskScore')::float`,
        lastAssessment: fraudDetection.createdAt,
        username: users.username,
        telegramId: users.telegramId
      })
      .from(fraudDetection)
      .innerJoin(users, eq(users.id, fraudDetection.userId))
      .where(and(
        eq(fraudDetection.riskType, 'ml_comprehensive'),
        gte(fraudDetection.createdAt, recentHours),
        sql`${fraudDetection.riskLevel} IN ('high', 'critical')`
      ))
      .orderBy(desc(fraudDetection.createdAt))
      .limit(limit);
  }

  async getModelPerformanceMetrics() {
    const stats = mlFraudDetector.getModelStats();
    const recentAssessments = await db
      .select()
      .from(fraudDetection)
      .where(and(
        eq(fraudDetection.riskType, 'ml_comprehensive'),
        gte(fraudDetection.createdAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      ));

    return {
      modelStatus: stats.isModelTrained ? 'active' : 'training',
      trainingDataSize: stats.trainingDataSize,
      weeklyAssessments: recentAssessments.length,
      averageConfidence: recentAssessments.reduce((sum, a) => {
        const details = a.details || {};
        return sum + (details.mlConfidence || 0.7);
      }, 0) / Math.max(recentAssessments.length, 1),
      highRiskDetected: recentAssessments.filter(a => 
        a.riskLevel === 'high' || a.riskLevel === 'critical'
      ).length
    };
  }

  // Subscribe to real-time alerts
  subscribeToAlerts(callback: (alert: RealTimeFraudAlert) => void) {
    this.alertSubscribers.push(callback);
    
    return () => {
      const index = this.alertSubscribers.indexOf(callback);
      if (index > -1) {
        this.alertSubscribers.splice(index, 1);
      }
    };
  }

  // Force model retraining
  async retrainModel() {
    console.log('🔄 Manual model retraining initiated...');
    
    try {
      await mlFraudDetector.collectTrainingData();
      const history = await mlFraudDetector.trainModel();
      
      console.log('✅ Model retraining completed');
      return {
        success: true,
        message: 'Model retrained successfully',
        trainingHistory: history
      };
    } catch (error) {
      console.error('Manual retraining error:', error);
      return {
        success: false,
        message: 'Model retraining failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Helper methods
  private async getSimpleRuleBasedAssessment(userId: string, activityData: any) {
    const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user.length) throw new Error('User not found');

    let riskScore = 0;
    const riskFactors: string[] = [];

    // Check IP sharing
    if (activityData.ipAddress) {
      const sameIPUsers = await db.select().from(users).where(eq(users.ipAddress, activityData.ipAddress));
      if (sameIPUsers.length > 3) {
        riskScore += 40;
        riskFactors.push(`Shared IP with ${sameIPUsers.length} accounts`);
      }
    }

    // Check device sharing
    if (activityData.deviceId) {
      const sameDeviceUsers = await db.select().from(users).where(eq(users.deviceId, activityData.deviceId));
      if (sameDeviceUsers.length > 2) {
        riskScore += 35;
        riskFactors.push(`Shared device with ${sameDeviceUsers.length} accounts`);
      }
    }

    // Determine risk level
    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (riskScore >= 80) riskLevel = 'critical';
    else if (riskScore >= 60) riskLevel = 'high';
    else if (riskScore >= 30) riskLevel = 'medium';
    else riskLevel = 'low';

    return {
      userId,
      riskScore,
      riskLevel,
      riskFactors,
      recommendations: [`Risk level: ${riskLevel}`]
    };
  }

  private async detectSimpleFraudPatterns() {
    // Simple fraud pattern detection
    const ipClusters = await db
      .select({
        ipAddress: users.ipAddress,
        userCount: sql<number>`COUNT(*)`.as('userCount')
      })
      .from(users)
      .where(sql`${users.ipAddress} IS NOT NULL`)
      .groupBy(users.ipAddress)
      .having(sql`COUNT(*) >= 4`);

    for (const cluster of ipClusters) {
      await db.insert(fraudPatterns).values({
        patternType: 'ip_cluster',
        identifiers: { ip: cluster.ipAddress },
        severity: cluster.userCount >= 6 ? 'high' : 'medium',
        affectedUsers: cluster.userCount,
        totalCoinsInvolved: 0
      });
    }
  }
}

// Export singleton instance
export const mlFraudService = new MLFraudService();