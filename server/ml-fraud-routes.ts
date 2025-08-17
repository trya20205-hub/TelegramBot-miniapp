import { Router } from "express";
import { mlFraudService } from "./ml-fraud-service.ts";
import { mlFraudDetector } from "./ml-fraud-detection.ts";
import { eq, gte, desc, and, sql } from "drizzle-orm";
import { db } from "./db.ts";
import { users, fraudDetection } from "../shared/schema.ts";

const router = Router();

// ML Fraud Detection Analytics API
router.get("/api/ml-fraud/dashboard", async (req, res) => {
  try {
    const trends = await mlFraudService.getFraudTrends(7);
    const highRiskUsers = await mlFraudService.getHighRiskUsers(20);
    const modelMetrics = await mlFraudService.getModelPerformanceMetrics();
    
    res.json({
      trends,
      highRiskUsers,
      modelMetrics,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('ML fraud dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

// Real-time fraud assessment
router.post("/api/ml-fraud/assess", async (req, res) => {
  try {
    const { userId, activityData } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }

    const assessment = await mlFraudService.assessUserWithML(userId, activityData || {});
    res.json(assessment);
  } catch (error) {
    console.error('ML fraud assessment error:', error);
    res.status(500).json({ error: 'Assessment failed' });
  }
});

// Bulk user assessment
router.post("/api/ml-fraud/assess-bulk", async (req, res) => {
  try {
    const { userIds } = req.body;
    
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'User IDs array required' });
    }

    if (userIds.length > 50) {
      return res.status(400).json({ error: 'Maximum 50 users per batch' });
    }

    const assessments = [];
    for (const userId of userIds) {
      try {
        const assessment = await mlFraudService.assessUserWithML(userId);
        assessments.push(assessment);
      } catch (error) {
        assessments.push({
          userId,
          error: 'Assessment failed',
          timestamp: new Date()
        });
      }
    }

    res.json({ assessments });
  } catch (error) {
    console.error('Bulk assessment error:', error);
    res.status(500).json({ error: 'Bulk assessment failed' });
  }
});

// Model management
router.post("/api/ml-fraud/retrain", async (req, res) => {
  try {
    const result = await mlFraudService.retrainModel();
    res.json(result);
  } catch (error) {
    console.error('Model retraining error:', error);
    res.status(500).json({ error: 'Retraining failed' });
  }
});

router.get("/api/ml-fraud/model-stats", async (req, res) => {
  try {
    const stats = mlFraudDetector.getModelStats();
    const performance = await mlFraudService.getModelPerformanceMetrics();
    
    res.json({
      ...stats,
      performance,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Model stats error:', error);
    res.status(500).json({ error: 'Failed to get model stats' });
  }
});

// Fraud history and trends
router.get("/api/ml-fraud/trends", async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const trends = await mlFraudService.getFraudTrends(Math.min(days, 30));
    
    res.json(trends);
  } catch (error) {
    console.error('Fraud trends error:', error);
    res.status(500).json({ error: 'Failed to get trends' });
  }
});

// High-risk users monitoring
router.get("/api/ml-fraud/high-risk", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20;
    const users = await mlFraudService.getHighRiskUsers(Math.min(limit, 100));
    
    res.json(users);
  } catch (error) {
    console.error('High-risk users error:', error);
    res.status(500).json({ error: 'Failed to get high-risk users' });
  }
});

// User fraud history
router.get("/api/ml-fraud/user/:userId/history", async (req, res) => {
  try {
    const { userId } = req.params;
    
    const history = await db
      .select({
        id: fraudDetection.id,
        riskType: fraudDetection.riskType,
        riskLevel: fraudDetection.riskLevel,
        details: fraudDetection.details,
        action: fraudDetection.action,
        actionTaken: fraudDetection.actionTaken,
        createdAt: fraudDetection.createdAt
      })
      .from(fraudDetection)
      .where(eq(fraudDetection.userId, userId))
      .orderBy(desc(fraudDetection.createdAt))
      .limit(50);

    res.json(history);
  } catch (error) {
    console.error('User fraud history error:', error);
    res.status(500).json({ error: 'Failed to get user history' });
  }
});

// Advanced analytics
router.get("/api/ml-fraud/analytics", async (req, res) => {
  try {
    const timeRange = req.query.range || '7d';
    let daysBack = 7;
    
    switch (timeRange) {
      case '1d': daysBack = 1; break;
      case '7d': daysBack = 7; break;
      case '30d': daysBack = 30; break;
      case '90d': daysBack = 90; break;
      default: daysBack = 7;
    }

    const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
    
    // Get assessment statistics
    const assessments = await db
      .select()
      .from(fraudDetection)
      .where(and(
        eq(fraudDetection.riskType, 'ml_comprehensive'),
        gte(fraudDetection.createdAt, startDate)
      ));

    // Calculate analytics
    const totalAssessments = assessments.length;
    const riskDistribution = {
      very_low: 0,
      low: 0,
      medium: 0,
      high: 0,
      critical: 0
    };

    assessments.forEach((assessment: any) => {
      const riskLevel = assessment.riskLevel;
      if (riskLevel in riskDistribution) {
        (riskDistribution as any)[riskLevel]++;
      }
    });

    // Model confidence analysis
    const confidenceScores = assessments
      .map((a: any) => (a.details as any)?.mlConfidence || 0.7)
      .filter((score: number) => score > 0);
    
    const avgConfidence = confidenceScores.length > 0 
      ? confidenceScores.reduce((a: number, b: number) => a + b, 0) / confidenceScores.length 
      : 0;

    // Actions taken
    const actionsTaken = assessments.filter((a: any) => a.actionTaken).length;
    const actionRate = totalAssessments > 0 ? (actionsTaken / totalAssessments) * 100 : 0;

    res.json({
      timeRange,
      totalAssessments,
      riskDistribution,
      averageConfidence: Math.round(avgConfidence * 100) / 100,
      actionsTaken,
      actionRate: Math.round(actionRate * 100) / 100,
      detectionRate: Math.round(((riskDistribution.high + riskDistribution.critical) / Math.max(totalAssessments, 1)) * 100 * 100) / 100
    });
  } catch (error) {
    console.error('ML fraud analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});

// Feature importance analysis
router.get("/api/ml-fraud/features/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    
    const features = await mlFraudDetector.extractUserFeatures(userId);
    const prediction = await mlFraudDetector.predictFraud(userId);
    
    // Feature importance analysis (simplified)
    const featureAnalysis = {
      user: {
        accountAge: features.accountAge,
        totalActivity: features.totalSpins + features.totalTasks,
        earningsVelocity: features.earningsVelocity
      },
      risk: {
        networkRisk: features.ipSharedUsers + features.deviceSharedUsers,
        behaviorRisk: features.activityBursts + (features.nightTimeActivity * 10),
        verificationRisk: features.verificationFailures + features.suspiciousVerifications
      },
      prediction,
      features
    };

    res.json(featureAnalysis);
  } catch (error) {
    console.error('Feature analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze features' });
  }
});

// Real-time alerts subscription
router.get("/api/ml-fraud/alerts/stream", (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date() })}\n\n`);

  // Subscribe to alerts
  const unsubscribe = mlFraudService.subscribeToAlerts((alert) => {
    res.write(`data: ${JSON.stringify({ type: 'alert', ...alert })}\n\n`);
  });

  // Handle client disconnect
  req.on('close', () => {
    unsubscribe();
  });

  // Keep connection alive
  const keepAlive = setInterval(() => {
    res.write(`data: ${JSON.stringify({ type: 'heartbeat', timestamp: new Date() })}\n\n`);
  }, 30000);

  req.on('close', () => {
    clearInterval(keepAlive);
  });
});

export default router;