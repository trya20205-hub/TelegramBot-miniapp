import * as tf from '@tensorflow/tfjs-node';
import { Matrix } from 'ml-matrix';
import * as stats from 'simple-statistics';
import { eq, and, gte, sql, desc } from "drizzle-orm";
import { users, spins, userTasks, referrals, fraudDetection, accountVerification } from "../shared/schema.ts";
import { db } from "./db.ts";

// Advanced ML-powered fraud detection interfaces
export interface MLFraudFeatures {
  // User behavior features
  accountAge: number; // Days since account creation
  totalSpins: number;
  totalTasks: number;
  totalReferrals: number;
  averageSpinInterval: number; // Average time between spins
  averageTaskInterval: number; // Average time between tasks
  
  // Activity patterns
  hourlyActivityDistribution: number[]; // 24-hour activity pattern
  weeklyActivityPattern: number; // 0-6 representing day of week preference
  sessionDuration: number; // Average session length
  activityBursts: number; // Number of high-activity periods
  
  // Network features
  ipSharedUsers: number; // Number of users sharing IP
  deviceSharedUsers: number; // Number of users sharing device
  referralNetworkDepth: number; // How deep in referral chain
  mutualConnections: number; // Connections to other users
  
  // Economic features
  totalEarnings: number;
  earningsVelocity: number; // Rate of earnings increase
  redemptionAttempts: number;
  earningsToRedemptionRatio: number;
  
  // Verification features
  verificationFailures: number;
  suspiciousVerifications: number;
  
  // Temporal features
  nightTimeActivity: number; // Activity during unusual hours
  holidayActivity: number; // Activity during holidays
  consistencyScore: number; // How consistent is the behavior
}

export interface MLFraudPrediction {
  fraudProbability: number; // 0-1 probability of being fraudulent
  riskCategory: 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
  confidenceScore: number; // Model confidence in prediction
  keyRiskFactors: string[];
  anomalyScore: number; // How much user deviates from normal patterns
  recommendedActions: string[];
}

export class MLFraudDetector {
  private model: tf.LayersModel | null = null;
  private featureNormalizer: { mean: number[]; std: number[] } | null = null;
  private isModelTrained = false;
  private trainingData: MLFraudFeatures[] = [];
  private trainingLabels: number[] = [];

  constructor() {
    this.initializeModel();
  }

  private async initializeModel() {
    // Create a deep neural network for fraud detection
    this.model = tf.sequential({
      layers: [
        tf.layers.dense({
          inputShape: [23], // Number of features
          units: 64,
          activation: 'relu',
          kernelRegularizer: tf.regularizers.l2({ l2: 0.001 })
        }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({
          units: 32,
          activation: 'relu',
          kernelRegularizer: tf.regularizers.l2({ l2: 0.001 })
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 16,
          activation: 'relu'
        }),
        tf.layers.dense({
          units: 1,
          activation: 'sigmoid' // Output probability of fraud
        })
      ]
    });

    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });

    console.log('✅ ML Fraud Detection model initialized');
  }

  // Extract comprehensive features for ML analysis
  async extractUserFeatures(userId: string): Promise<MLFraudFeatures> {
    const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user.length) throw new Error('User not found');

    const userRecord = user[0];
    const now = new Date();
    const accountAge = Math.floor((now.getTime() - userRecord.createdAt.getTime()) / (1000 * 60 * 60 * 24));

    // Get user activity data
    const userSpins = await db.select().from(spins).where(eq(spins.userId, userId));
    const userTasksData = await db.select().from(userTasks).where(eq(userTasks.userId, userId));
    const userReferrals = await db.select().from(referrals).where(eq(referrals.referrerId, userId));
    const verifications = await db.select().from(accountVerification).where(eq(accountVerification.userId, userId));

    // Calculate spin intervals
    const spinTimes = userSpins.map((s: any) => s.spinDate.getTime()).sort();
    const spinIntervals = [];
    for (let i = 1; i < spinTimes.length; i++) {
      spinIntervals.push(spinTimes[i] - spinTimes[i-1]);
    }
    const averageSpinInterval = spinIntervals.length > 0 ? stats.mean(spinIntervals) / (1000 * 60) : 0; // minutes

    // Calculate task intervals
    const taskTimes = userTasksData.map((t: any) => t.completedAt.getTime()).sort();
    const taskIntervals = [];
    for (let i = 1; i < taskTimes.length; i++) {
      taskIntervals.push(taskTimes[i] - taskTimes[i-1]);
    }
    const averageTaskInterval = taskIntervals.length > 0 ? stats.mean(taskIntervals) / (1000 * 60) : 0; // minutes

    // Hourly activity distribution
    const hourlyActivity = new Array(24).fill(0);
    [...userSpins, ...userTasksData].forEach((activity: any) => {
      const hour = activity.spinDate?.getHours() || activity.completedAt?.getHours() || 0;
      hourlyActivity[hour]++;
    });

    // Calculate network features
    const ipSharedUsers = userRecord.ipAddress ? 
      (await db.select().from(users).where(eq(users.ipAddress, userRecord.ipAddress))).length - 1 : 0;
    
    const deviceSharedUsers = userRecord.deviceId ? 
      (await db.select().from(users).where(eq(users.deviceId, userRecord.deviceId))).length - 1 : 0;

    // Calculate economic features
    const totalEarnings = userSpins.reduce((sum: number, spin: any) => sum + spin.reward, 0);
    const earningsVelocity = accountAge > 0 ? totalEarnings / accountAge : 0;

    // Calculate temporal patterns
    const nightTimeActivity = hourlyActivity.slice(22, 24).concat(hourlyActivity.slice(0, 6)).reduce((a, b) => a + b, 0);
    const totalActivity = hourlyActivity.reduce((a, b) => a + b, 0);
    const nightTimeRatio = totalActivity > 0 ? nightTimeActivity / totalActivity : 0;

    // Activity bursts detection
    const activityBursts = this.detectActivityBursts(userSpins, userTasksData);

    // Consistency score
    const consistencyScore = this.calculateConsistencyScore(userSpins, userTasksData);

    return {
      accountAge,
      totalSpins: userSpins.length,
      totalTasks: userTasksData.length,
      totalReferrals: userReferrals.length,
      averageSpinInterval,
      averageTaskInterval,
      hourlyActivityDistribution: hourlyActivity.map(h => h / Math.max(totalActivity, 1)),
      weeklyActivityPattern: this.calculateWeeklyPattern(userSpins, userTasksData),
      sessionDuration: this.calculateAverageSessionDuration(userSpins, userTasksData),
      activityBursts,
      ipSharedUsers,
      deviceSharedUsers,
      referralNetworkDepth: await this.calculateReferralDepth(userId),
      mutualConnections: await this.calculateMutualConnections(userId),
      totalEarnings,
      earningsVelocity,
      redemptionAttempts: 0, // Would need redemption data
      earningsToRedemptionRatio: 0,
      verificationFailures: verifications.filter((v: any) => v.verificationStatus === 'failed').length,
      suspiciousVerifications: verifications.filter((v: any) => v.verificationStatus === 'suspicious').length,
      nightTimeActivity: nightTimeRatio,
      holidayActivity: 0, // Would need holiday detection
      consistencyScore
    };
  }

  private detectActivityBursts(spins: any[], tasks: any[]): number {
    const allActivity = [...spins, ...tasks].map(a => a.spinDate || a.completedAt).sort();
    let bursts = 0;
    let currentBurst = 0;
    
    for (let i = 1; i < allActivity.length; i++) {
      const timeDiff = allActivity[i].getTime() - allActivity[i-1].getTime();
      if (timeDiff < 5 * 60 * 1000) { // Activities within 5 minutes
        currentBurst++;
      } else {
        if (currentBurst >= 3) bursts++; // Burst of 3+ activities
        currentBurst = 0;
      }
    }
    
    return bursts;
  }

  private calculateConsistencyScore(spins: any[], tasks: any[]): number {
    const allTimes = [...spins, ...tasks].map(a => (a.spinDate || a.completedAt).getHours());
    if (allTimes.length < 3) return 1;
    
    const variance = stats.variance(allTimes);
    return Math.max(0, 1 - (variance / 24)); // Normalize to 0-1
  }

  private calculateWeeklyPattern(spins: any[], tasks: any[]): number {
    const weeklyActivity = new Array(7).fill(0);
    [...spins, ...tasks].forEach(activity => {
      const day = (activity.spinDate || activity.completedAt).getDay();
      weeklyActivity[day]++;
    });
    
    const maxDay = weeklyActivity.indexOf(Math.max(...weeklyActivity));
    return maxDay;
  }

  private calculateAverageSessionDuration(spins: any[], tasks: any[]): number {
    const allActivity = [...spins, ...tasks].map(a => a.spinDate || a.completedAt).sort();
    const sessions: number[] = [];
    let sessionStart = allActivity[0];
    
    for (let i = 1; i < allActivity.length; i++) {
      const timeDiff = allActivity[i].getTime() - allActivity[i-1].getTime();
      if (timeDiff > 30 * 60 * 1000) { // 30 minutes gap = new session
        sessions.push(allActivity[i-1].getTime() - sessionStart.getTime());
        sessionStart = allActivity[i];
      }
    }
    
    return sessions.length > 0 ? stats.mean(sessions) / (1000 * 60) : 0; // minutes
  }

  private async calculateReferralDepth(userId: string): Promise<number> {
    let depth = 0;
    let currentUser = userId;
    
    while (depth < 10) { // Prevent infinite loops
      const user = await db.select().from(users).where(eq(users.id, currentUser)).limit(1);
      if (!user.length || !user[0].referredBy) break;
      
      currentUser = user[0].referredBy;
      depth++;
    }
    
    return depth;
  }

  private async calculateMutualConnections(userId: string): Promise<number> {
    // Get users referred by this user
    const referredUsers = await db
      .select({ referredId: referrals.referredId })
      .from(referrals)
      .where(eq(referrals.referrerId, userId));
    
    if (referredUsers.length === 0) return 0;
    
    // Count how many of those users also refer each other
    let mutualConnections = 0;
    for (const user1 of referredUsers) {
      for (const user2 of referredUsers) {
        if (user1.referredId !== user2.referredId) {
          const connection = await db
            .select()
            .from(referrals)
            .where(and(
              eq(referrals.referrerId, user1.referredId),
              eq(referrals.referredId, user2.referredId)
            ))
            .limit(1);
          
          if (connection.length > 0) mutualConnections++;
        }
      }
    }
    
    return mutualConnections;
  }

  // Predict fraud using the trained ML model
  async predictFraud(userId: string): Promise<MLFraudPrediction> {
    try {
      const features = await this.extractUserFeatures(userId);
      
      if (!this.model || !this.isModelTrained) {
        // Fallback to rule-based system if model not ready
        return this.fallbackRuleBased(features);
      }

      // Normalize features
      const normalizedFeatures = this.normalizeFeatures(features);
      
      // Convert to tensor
      const featureTensor = tf.tensor2d([normalizedFeatures]);
      
      // Get prediction
      const prediction = this.model.predict(featureTensor) as tf.Tensor;
      const fraudProbability = await prediction.data();
      
      // Cleanup tensors
      featureTensor.dispose();
      prediction.dispose();

      const probability = fraudProbability[0];
      
      // Calculate additional metrics
      const anomalyScore = this.calculateAnomalyScore(features);
      const keyRiskFactors = this.identifyKeyRiskFactors(features);
      
      let riskCategory: 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
      if (probability < 0.1) riskCategory = 'very_low';
      else if (probability < 0.3) riskCategory = 'low';
      else if (probability < 0.6) riskCategory = 'medium';
      else if (probability < 0.8) riskCategory = 'high';
      else riskCategory = 'very_high';

      const recommendedActions = this.generateRecommendations(riskCategory, keyRiskFactors);

      return {
        fraudProbability: probability,
        riskCategory,
        confidenceScore: this.calculateConfidence(features),
        keyRiskFactors,
        anomalyScore,
        recommendedActions
      };

    } catch (error) {
      console.error('ML fraud prediction error:', error);
      // Fallback to rule-based system
      const features = await this.extractUserFeatures(userId);
      return this.fallbackRuleBased(features);
    }
  }

  private normalizeFeatures(features: MLFraudFeatures): number[] {
    const featureArray = [
      features.accountAge,
      features.totalSpins,
      features.totalTasks,
      features.totalReferrals,
      features.averageSpinInterval,
      features.averageTaskInterval,
      ...features.hourlyActivityDistribution, // 24 values
      features.weeklyActivityPattern,
      features.sessionDuration,
      features.activityBursts,
      features.ipSharedUsers,
      features.deviceSharedUsers,
      features.referralNetworkDepth,
      features.mutualConnections,
      features.totalEarnings,
      features.earningsVelocity,
      features.redemptionAttempts,
      features.earningsToRedemptionRatio,
      features.verificationFailures,
      features.suspiciousVerifications,
      features.nightTimeActivity,
      features.holidayActivity,
      features.consistencyScore
    ];

    // Simple normalization - in production, use proper feature scaling
    if (!this.featureNormalizer) {
      return featureArray.map(val => Math.min(Math.max(val / 100, 0), 1));
    }

    return featureArray.map((val, idx) => {
      const mean = this.featureNormalizer!.mean[idx] || 0;
      const std = this.featureNormalizer!.std[idx] || 1;
      return (val - mean) / std;
    });
  }

  private calculateAnomalyScore(features: MLFraudFeatures): number {
    // Simple anomaly detection based on feature distributions
    let anomalyScore = 0;
    
    // Check for unusual patterns
    if (features.accountAge < 1 && features.totalEarnings > 10000) anomalyScore += 0.3;
    if (features.ipSharedUsers > 2) anomalyScore += 0.2;
    if (features.deviceSharedUsers > 1) anomalyScore += 0.2;
    if (features.activityBursts > 5) anomalyScore += 0.2;
    if (features.nightTimeActivity > 0.6) anomalyScore += 0.1;
    
    return Math.min(anomalyScore, 1);
  }

  private identifyKeyRiskFactors(features: MLFraudFeatures): string[] {
    const riskFactors: string[] = [];
    
    if (features.ipSharedUsers > 2) {
      riskFactors.push(`Shared IP with ${features.ipSharedUsers} other accounts`);
    }
    if (features.deviceSharedUsers > 1) {
      riskFactors.push(`Shared device with ${features.deviceSharedUsers} other accounts`);
    }
    if (features.activityBursts > 5) {
      riskFactors.push(`High activity bursts: ${features.activityBursts}`);
    }
    if (features.earningsVelocity > 5000) {
      riskFactors.push(`Rapid earnings velocity: ${features.earningsVelocity.toFixed(0)} RC/day`);
    }
    if (features.nightTimeActivity > 0.6) {
      riskFactors.push(`Unusual night-time activity: ${(features.nightTimeActivity * 100).toFixed(0)}%`);
    }
    if (features.verificationFailures > 2) {
      riskFactors.push(`Multiple verification failures: ${features.verificationFailures}`);
    }
    if (features.mutualConnections > 3) {
      riskFactors.push(`Suspicious referral network with ${features.mutualConnections} mutual connections`);
    }
    
    return riskFactors.slice(0, 5); // Top 5 risk factors
  }

  private calculateConfidence(features: MLFraudFeatures): number {
    // Calculate model confidence based on feature quality
    let confidence = 0.7; // Base confidence
    
    if (features.accountAge > 7) confidence += 0.1;
    if (features.totalSpins + features.totalTasks > 10) confidence += 0.1;
    if (features.verificationFailures === 0) confidence += 0.1;
    
    return Math.min(confidence, 1);
  }

  private generateRecommendations(riskCategory: string, riskFactors: string[]): string[] {
    const recommendations: string[] = [];
    
    switch (riskCategory) {
      case 'very_high':
        recommendations.push('Immediate account suspension required');
        recommendations.push('Manual investigation by security team');
        recommendations.push('Freeze all pending transactions');
        break;
      case 'high':
        recommendations.push('Enhanced monitoring required');
        recommendations.push('Additional identity verification');
        recommendations.push('Limit transaction amounts');
        break;
      case 'medium':
        recommendations.push('Increased monitoring frequency');
        recommendations.push('Additional verification for high-value transactions');
        break;
      case 'low':
        recommendations.push('Standard monitoring');
        recommendations.push('Periodic risk reassessment');
        break;
      default:
        recommendations.push('Continue normal operations');
    }

    // Add specific recommendations based on risk factors
    if (riskFactors.some(factor => factor.includes('Shared IP'))) {
      recommendations.push('Verify unique user identity');
    }
    if (riskFactors.some(factor => factor.includes('activity bursts'))) {
      recommendations.push('Implement rate limiting for this user');
    }
    
    return recommendations;
  }

  private fallbackRuleBased(features: MLFraudFeatures): MLFraudPrediction {
    let riskScore = 0;
    const riskFactors: string[] = [];
    
    // Apply rule-based scoring
    if (features.ipSharedUsers > 2) {
      riskScore += 40;
      riskFactors.push(`Shared IP with ${features.ipSharedUsers} accounts`);
    }
    if (features.deviceSharedUsers > 1) {
      riskScore += 35;
      riskFactors.push(`Shared device with ${features.deviceSharedUsers} accounts`);
    }
    if (features.activityBursts > 5) {
      riskScore += 30;
      riskFactors.push(`High activity bursts: ${features.activityBursts}`);
    }
    if (features.earningsVelocity > 5000) {
      riskScore += 25;
      riskFactors.push(`Rapid earnings: ${features.earningsVelocity.toFixed(0)} RC/day`);
    }
    
    const fraudProbability = Math.min(riskScore / 100, 1);
    
    let riskCategory: 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
    if (fraudProbability < 0.1) riskCategory = 'very_low';
    else if (fraudProbability < 0.3) riskCategory = 'low';
    else if (fraudProbability < 0.6) riskCategory = 'medium';
    else if (fraudProbability < 0.8) riskCategory = 'high';
    else riskCategory = 'very_high';

    return {
      fraudProbability,
      riskCategory,
      confidenceScore: 0.8, // Rule-based confidence
      keyRiskFactors: riskFactors,
      anomalyScore: this.calculateAnomalyScore(features),
      recommendedActions: this.generateRecommendations(riskCategory, riskFactors)
    };
  }

  // Training methods for the ML model
  async collectTrainingData() {
    console.log('🤖 Collecting training data for ML fraud detection...');
    
    const allUsers = await db.select().from(users).limit(1000);
    
    for (const user of allUsers) {
      try {
        const features = await this.extractUserFeatures(user.id);
        
        // Create labels based on existing fraud records
        const fraudRecords = await db
          .select()
          .from(fraudDetection)
          .where(eq(fraudDetection.userId, user.id));
        
        const label = fraudRecords.some((record: any) => 
          record.riskLevel === 'high' || record.riskLevel === 'critical'
        ) ? 1 : 0;
        
        this.trainingData.push(features);
        this.trainingLabels.push(label);
        
      } catch (error) {
        console.error(`Error processing user ${user.id}:`, error);
      }
    }
    
    console.log(`✅ Collected ${this.trainingData.length} training samples`);
  }

  async trainModel() {
    if (this.trainingData.length < 50) {
      console.log('⚠️ Insufficient training data, collecting more...');
      await this.collectTrainingData();
    }
    
    if (this.trainingData.length < 10) {
      console.log('⚠️ Still insufficient training data, using rule-based system');
      return;
    }

    console.log('🤖 Training ML fraud detection model...');
    
    // Prepare training data
    const features = this.trainingData.map(f => this.normalizeFeatures(f));
    const labels = this.trainingLabels;
    
    const xTrain = tf.tensor2d(features);
    const yTrain = tf.tensor2d(labels, [labels.length, 1]);
    
    // Train the model
    const history = await this.model!.fit(xTrain, yTrain, {
      epochs: 100,
      batchSize: 32,
      validationSplit: 0.2,
      shuffle: true,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          if (epoch % 10 === 0) {
            console.log(`Epoch ${epoch}: loss=${logs?.loss?.toFixed(4)}, accuracy=${logs?.acc?.toFixed(4)}`);
          }
        }
      }
    });
    
    // Cleanup tensors
    xTrain.dispose();
    yTrain.dispose();
    
    this.isModelTrained = true;
    console.log('✅ ML fraud detection model trained successfully');
    
    return history;
  }

  // Continuous learning - retrain model with new data
  async updateModel() {
    console.log('🔄 Updating ML model with new fraud patterns...');
    
    // Collect recent fraud cases for retraining
    const recentFraud = await db
      .select()
      .from(fraudDetection)
      .where(gte(fraudDetection.createdAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)))
      .orderBy(desc(fraudDetection.createdAt));
    
    // Add new training samples
    for (const fraud of recentFraud) {
      try {
        const features = await this.extractUserFeatures(fraud.userId);
        const label = fraud.riskLevel === 'high' || fraud.riskLevel === 'critical' ? 1 : 0;
        
        this.trainingData.push(features);
        this.trainingLabels.push(label);
      } catch (error) {
        console.error(`Error processing fraud case ${fraud.id}:`, error);
      }
    }
    
    // Retrain if we have enough new data
    if (recentFraud.length > 10) {
      await this.trainModel();
    }
  }

  // Get model performance metrics
  getModelStats() {
    return {
      isModelTrained: this.isModelTrained,
      trainingDataSize: this.trainingData.length,
      modelLayers: this.model?.layers.length || 0
    };
  }
}

// Export singleton instance
export const mlFraudDetector = new MLFraudDetector();