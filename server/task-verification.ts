import { db } from "./db";
import { 
  tasks, 
  taskSubmissions, 
  taskVerificationRules, 
  quizQuestions, 
  socialVerifications,
  users
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

interface VerificationResult {
  success: boolean;
  score: number;
  maxScore: number;
  details: string[];
  requiresManualReview: boolean;
}

interface QuizAnswer {
  questionId: string;
  answer: string;
}

interface SocialVerificationData {
  platform: string;
  action: string;
  userHandle: string;
  targetHandle: string;
  proof?: string; // Screenshot URL or API data
}

export class TaskVerificationService {

  // Submit task with advanced verification
  async submitTask(
    userId: string, 
    taskId: string, 
    submissionData: any
  ): Promise<VerificationResult> {
    // Get task and its verification rules
    const task = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
    if (!task.length) {
      throw new Error('Task not found');
    }

    const verificationRules = await db
      .select()
      .from(taskVerificationRules)
      .where(eq(taskVerificationRules.taskId, taskId));

    if (!verificationRules.length) {
      // Fallback to simple verification
      return this.simpleVerification(userId, taskId, submissionData);
    }

    let totalScore = 0;
    let maxScore = 0;
    const details: string[] = [];
    let requiresManualReview = false;

    // Process each verification rule
    for (const rule of verificationRules) {
      maxScore += rule.weight;
      
      const ruleResult = await this.processVerificationRule(
        userId, 
        taskId, 
        rule, 
        submissionData
      );

      totalScore += ruleResult.score;
      details.push(...ruleResult.details);
      
      if (ruleResult.requiresManualReview) {
        requiresManualReview = true;
      }
    }

    // Calculate success threshold (75% by default)
    const successThreshold = maxScore * 0.75;
    const success = totalScore >= successThreshold && !requiresManualReview;

    // Create submission record
    await db.insert(taskSubmissions).values({
      userId,
      taskId,
      submissionType: 'advanced',
      submissionData,
      verificationStatus: success ? 'verified' : (requiresManualReview ? 'requires_review' : 'rejected'),
      verificationNotes: details.join('; '),
      verifiedBy: requiresManualReview ? null : 'system',
      verifiedAt: success && !requiresManualReview ? new Date() : null
    });

    return {
      success,
      score: totalScore,
      maxScore,
      details,
      requiresManualReview
    };
  }

  // Process individual verification rule
  private async processVerificationRule(
    userId: string,
    taskId: string,
    rule: any,
    submissionData: any
  ): Promise<{ score: number; details: string[]; requiresManualReview: boolean }> {
    const config = rule.verificationConfig;
    
    switch (rule.verificationType) {
      case 'telegram_join':
        return this.verifyTelegramJoin(userId, config, submissionData);
      
      case 'social_follow':
        return this.verifySocialFollow(userId, taskId, config, submissionData);
      
      case 'website_visit':
        return this.verifyWebsiteVisit(userId, config, submissionData);
      
      case 'proof_upload':
        return this.verifyProofUpload(userId, config, submissionData);
      
      case 'quiz':
        return this.verifyQuiz(userId, taskId, config, submissionData);
      
      case 'time_based':
        return this.verifyTimeBased(userId, config, submissionData);
      
      default:
        return {
          score: 0,
          details: [`Unknown verification type: ${rule.verificationType}`],
          requiresManualReview: true
        };
    }
  }

  // Telegram join verification
  private async verifyTelegramJoin(
    userId: string, 
    config: any, 
    submissionData: any
  ): Promise<{ score: number; details: string[]; requiresManualReview: boolean }> {
    try {
      const { verifyChannelMembership } = await import('./telegram');
      const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      
      if (!user.length) {
        return {
          score: 0,
          details: ['User not found'],
          requiresManualReview: false
        };
      }

      const isMember = await verifyChannelMembership(
        user[0].telegramId, 
        config.channelUsername
      );

      return {
        score: isMember ? 100 : 0,
        details: [isMember ? 'Telegram membership verified' : 'Not a member of required channel'],
        requiresManualReview: false
      };
    } catch (error) {
      return {
        score: 0,
        details: ['Telegram verification failed'],
        requiresManualReview: true
      };
    }
  }

  // Social media follow verification
  private async verifySocialFollow(
    userId: string,
    taskId: string,
    config: any,
    submissionData: any
  ): Promise<{ score: number; details: string[]; requiresManualReview: boolean }> {
    const socialData = submissionData.socialVerification as SocialVerificationData;
    
    if (!socialData || !socialData.userHandle) {
      return {
        score: 0,
        details: ['Social handle not provided'],
        requiresManualReview: false
      };
    }

    // Create social verification record
    await db.insert(socialVerifications).values({
      userId,
      taskId,
      platform: config.platform,
      action: config.action,
      targetHandle: config.targetHandle,
      userHandle: socialData.userHandle,
      verificationMethod: config.verificationMethod || 'manual',
      verificationData: socialData,
      status: 'pending'
    });

    // For now, require manual review for social verifications
    // In production, you could integrate with social media APIs
    return {
      score: 50, // Partial credit for submission
      details: [`${config.platform} ${config.action} submitted for review`],
      requiresManualReview: true
    };
  }

  // Website visit verification
  private async verifyWebsiteVisit(
    userId: string,
    config: any,
    submissionData: any
  ): Promise<{ score: number; details: string[]; requiresManualReview: boolean }> {
    const visitData = submissionData.websiteVisit;
    
    if (!visitData || !visitData.visitDuration) {
      return {
        score: 0,
        details: ['Website visit data not provided'],
        requiresManualReview: false
      };
    }

    const requiredDuration = config.minDuration || 30; // seconds
    const actualDuration = visitData.visitDuration;

    if (actualDuration >= requiredDuration) {
      return {
        score: 100,
        details: [`Website visited for ${actualDuration}s (required: ${requiredDuration}s)`],
        requiresManualReview: false
      };
    } else {
      return {
        score: Math.max(0, (actualDuration / requiredDuration) * 100),
        details: [`Insufficient visit duration: ${actualDuration}s (required: ${requiredDuration}s)`],
        requiresManualReview: false
      };
    }
  }

  // Proof upload verification
  private async verifyProofUpload(
    userId: string,
    config: any,
    submissionData: any
  ): Promise<{ score: number; details: string[]; requiresManualReview: boolean }> {
    const proofData = submissionData.proofUpload;
    
    if (!proofData || !proofData.fileUrl) {
      return {
        score: 0,
        details: ['Proof file not uploaded'],
        requiresManualReview: false
      };
    }

    // Basic validation
    const allowedTypes = config.allowedTypes || ['image/jpeg', 'image/png', 'image/gif'];
    const fileType = proofData.fileType;

    if (!allowedTypes.includes(fileType)) {
      return {
        score: 0,
        details: [`Invalid file type: ${fileType}`],
        requiresManualReview: false
      };
    }

    // File uploaded successfully, requires manual review
    return {
      score: 50, // Partial credit for submission
      details: ['Proof uploaded, pending manual review'],
      requiresManualReview: true
    };
  }

  // Quiz verification
  private async verifyQuiz(
    userId: string,
    taskId: string,
    config: any,
    submissionData: any
  ): Promise<{ score: number; details: string[]; requiresManualReview: boolean }> {
    const quizAnswers = submissionData.quizAnswers as QuizAnswer[];
    
    if (!quizAnswers || !quizAnswers.length) {
      return {
        score: 0,
        details: ['No quiz answers provided'],
        requiresManualReview: false
      };
    }

    // Get quiz questions
    const questions = await db
      .select()
      .from(quizQuestions)
      .where(and(
        eq(quizQuestions.taskId, taskId),
        eq(quizQuestions.isActive, true)
      ));

    if (!questions.length) {
      return {
        score: 0,
        details: ['No quiz questions found'],
        requiresManualReview: false
      };
    }

    let correctAnswers = 0;
    let totalPoints = 0;
    let earnedPoints = 0;
    const details: string[] = [];

    for (const question of questions) {
      totalPoints += question.points;
      
      const userAnswer = quizAnswers.find(a => a.questionId === question.id);
      if (!userAnswer) {
        details.push(`Question ${question.orderIndex + 1}: Not answered`);
        continue;
      }

      const isCorrect = this.compareAnswers(question.correctAnswer, userAnswer.answer, question.questionType);
      
      if (isCorrect) {
        correctAnswers++;
        earnedPoints += question.points;
        details.push(`Question ${question.orderIndex + 1}: Correct`);
      } else {
        details.push(`Question ${question.orderIndex + 1}: Incorrect`);
      }
    }

    const scorePercentage = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
    const passThreshold = config.passThreshold || 70;

    return {
      score: scorePercentage,
      details: [
        `Quiz completed: ${correctAnswers}/${questions.length} correct`,
        `Score: ${earnedPoints}/${totalPoints} points (${scorePercentage.toFixed(1)}%)`,
        ...details
      ],
      requiresManualReview: false
    };
  }

  // Time-based verification
  private async verifyTimeBased(
    userId: string,
    config: any,
    submissionData: any
  ): Promise<{ score: number; details: string[]; requiresManualReview: boolean }> {
    const timeData = submissionData.timeData;
    
    if (!timeData || !timeData.startTime || !timeData.endTime) {
      return {
        score: 0,
        details: ['Time tracking data not provided'],
        requiresManualReview: false
      };
    }

    const startTime = new Date(timeData.startTime);
    const endTime = new Date(timeData.endTime);
    const duration = (endTime.getTime() - startTime.getTime()) / 1000; // seconds

    const requiredDuration = config.requiredDuration || 300; // 5 minutes default
    const maxDuration = config.maxDuration || 3600; // 1 hour max

    if (duration < requiredDuration) {
      return {
        score: 0,
        details: [`Insufficient time: ${duration}s (required: ${requiredDuration}s)`],
        requiresManualReview: false
      };
    }

    if (duration > maxDuration) {
      return {
        score: 0,
        details: [`Time too long: ${duration}s (max: ${maxDuration}s)`],
        requiresManualReview: true
      };
    }

    return {
      score: 100,
      details: [`Time requirement met: ${duration}s`],
      requiresManualReview: false
    };
  }

  // Simple verification fallback
  private async simpleVerification(
    userId: string,
    taskId: string,
    submissionData: any
  ): Promise<VerificationResult> {
    // Fallback to basic Telegram verification if available
    const task = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
    
    if (task.length && task[0].channelUsername) {
      try {
        const { verifyChannelMembership } = await import('./telegram');
        const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        
        if (user.length) {
          const isMember = await verifyChannelMembership(
            user[0].telegramId, 
            task[0].channelUsername
          );

          await db.insert(taskSubmissions).values({
            userId,
            taskId,
            submissionType: 'auto',
            submissionData: { telegramVerified: isMember },
            verificationStatus: isMember ? 'verified' : 'rejected',
            verificationNotes: isMember ? 'Telegram membership verified' : 'Not a member',
            verifiedBy: 'system',
            verifiedAt: isMember ? new Date() : null
          });

          return {
            success: isMember,
            score: isMember ? 100 : 0,
            maxScore: 100,
            details: [isMember ? 'Telegram membership verified' : 'Telegram membership required'],
            requiresManualReview: false
          };
        }
      } catch (error) {
        console.error('Simple verification error:', error);
      }
    }

    // Default success for tasks without specific verification
    await db.insert(taskSubmissions).values({
      userId,
      taskId,
      submissionType: 'auto',
      submissionData,
      verificationStatus: 'verified',
      verificationNotes: 'Basic verification passed',
      verifiedBy: 'system',
      verifiedAt: new Date()
    });

    return {
      success: true,
      score: 100,
      maxScore: 100,
      details: ['Task submitted successfully'],
      requiresManualReview: false
    };
  }

  // Compare quiz answers
  private compareAnswers(correctAnswer: string, userAnswer: string, questionType: string): boolean {
    switch (questionType) {
      case 'multiple_choice':
        return correctAnswer.toLowerCase() === userAnswer.toLowerCase();
      
      case 'true_false':
        return correctAnswer.toLowerCase() === userAnswer.toLowerCase();
      
      case 'text':
        // More flexible text comparison
        const correct = correctAnswer.toLowerCase().trim();
        const user = userAnswer.toLowerCase().trim();
        return correct === user || correct.includes(user) || user.includes(correct);
      
      default:
        return correctAnswer === userAnswer;
    }
  }

  // Get task submission history
  async getTaskSubmissions(userId: string, taskId?: string) {
    let query = db
      .select()
      .from(taskSubmissions)
      .where(eq(taskSubmissions.userId, userId))
      .orderBy(desc(taskSubmissions.submittedAt));

    if (taskId) {
      query = query.where(and(
        eq(taskSubmissions.userId, userId),
        eq(taskSubmissions.taskId, taskId)
      ));
    }

    return await query;
  }

  // Admin: Review pending submissions
  async getPendingSubmissions() {
    return await db
      .select({
        submission: taskSubmissions,
        task: tasks,
        user: users
      })
      .from(taskSubmissions)
      .leftJoin(tasks, eq(taskSubmissions.taskId, tasks.id))
      .leftJoin(users, eq(taskSubmissions.userId, users.id))
      .where(eq(taskSubmissions.verificationStatus, 'requires_review'))
      .orderBy(desc(taskSubmissions.submittedAt));
  }

  // Admin: Approve/reject submission
  async reviewSubmission(
    submissionId: string, 
    status: 'verified' | 'rejected', 
    notes: string,
    reviewedBy: string
  ) {
    const [updatedSubmission] = await db
      .update(taskSubmissions)
      .set({
        verificationStatus: status,
        verificationNotes: notes,
        verifiedBy: reviewedBy,
        verifiedAt: new Date()
      })
      .where(eq(taskSubmissions.id, submissionId))
      .returning();

    return updatedSubmission;
  }
}

export const taskVerificationService = new TaskVerificationService();