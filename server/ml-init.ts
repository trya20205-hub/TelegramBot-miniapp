// ML Fraud Detection System Initialization
import { mlFraudService } from "./ml-fraud-service.ts";
import { mlFraudDetector } from "./ml-fraud-detection.ts";

export async function initializeMLFraudSystem() {
  console.log('🤖 Initializing ML Fraud Detection System...');
  
  try {
    // Initialize ML services in background
    setTimeout(async () => {
      try {
        console.log('🔄 Starting ML model training...');
        
        // Check if model needs training
        const modelStats = mlFraudDetector.getModelStats();
        
        if (!modelStats.isModelTrained || modelStats.trainingDataSize < 10) {
          // Generate some sample training data for demo
          await generateSampleTrainingData();
          
          // Start training
          await mlFraudService.retrainModel();
          console.log('✅ ML model training completed');
        } else {
          console.log('✅ ML model already trained');
        }
        
        // Start periodic pattern detection
        setInterval(async () => {
          try {
            await mlFraudService.performPeriodicUpdates();
          } catch (error) {
            console.error('Periodic ML updates error:', error);
          }
        }, 60 * 60 * 1000); // Every hour
        
      } catch (error) {
        console.error('ML training initialization error:', error);
      }
    }, 10000); // Delay 10 seconds after server start
    
  } catch (error) {
    console.error('ML fraud system initialization error:', error);
  }
}

async function generateSampleTrainingData() {
  console.log('📊 Generating sample training data for ML demo...');
  
  try {
    const { db } = await import("./db.ts");
    const { users, fraudDetection } = await import("../shared/schema.ts");
    const { eq } = await import("drizzle-orm");
    
    // Get some existing users
    const existingUsers = await db.select().from(users).limit(20);
    
    if (existingUsers.length === 0) {
      console.log('No users found for training data generation');
      return;
    }
    
    // Generate sample fraud records for training
    const sampleFraudRecords = [];
    
    for (const user of existingUsers.slice(0, 10)) {
      // Create diverse fraud records for training
      const riskLevel = Math.random() < 0.3 ? 'high' : Math.random() < 0.5 ? 'medium' : 'low';
      
      sampleFraudRecords.push({
        userId: user.id,
        riskType: 'training_sample',
        riskLevel,
        details: {
          trainingData: true,
          sampleScore: Math.random() * 100,
          generatedAt: new Date().toISOString()
        },
        action: riskLevel === 'high' ? 'warning' : null,
        actionTaken: riskLevel === 'high'
      });
    }
    
    // Insert sample data
    if (sampleFraudRecords.length > 0) {
      await db.insert(fraudDetection).values(sampleFraudRecords);
      console.log(`✅ Generated ${sampleFraudRecords.length} sample fraud records for training`);
    }
    
  } catch (error) {
    console.error('Sample training data generation error:', error);
  }
}

export async function performMLAssessment(userId: string, activityData: any = {}) {
  try {
    return await mlFraudService.assessUserWithML(userId, activityData);
  } catch (error) {
    console.error('ML assessment error:', error);
    return null;
  }
}