import { db } from './db';
import { 
  socialConnections, 
  socialChallenges, 
  challengeParticipants, 
  challengeProgress,
  users
} from '@shared/schema';
import { eq, and, or, desc, asc, sql } from 'drizzle-orm';
import type { 
  InsertSocialConnection,
  InsertSocialChallenge,
  InsertChallengeParticipant,
  InsertChallengeProgress
} from '@shared/schema';

export class SocialService {
  // FRIEND CONNECTIONS
  async sendFriendRequest(requesterId: string, receiverId: string) {
    // Check if connection already exists
    const existing = await db
      .select()
      .from(socialConnections)
      .where(
        or(
          and(eq(socialConnections.requesterId, requesterId), eq(socialConnections.receiverId, receiverId)),
          and(eq(socialConnections.requesterId, receiverId), eq(socialConnections.receiverId, requesterId))
        )
      );

    if (existing.length > 0) {
      throw new Error('Connection already exists or request pending');
    }

    // Prevent self-connection
    if (requesterId === receiverId) {
      throw new Error('Cannot send friend request to yourself');
    }

    const [connection] = await db
      .insert(socialConnections)
      .values({
        requesterId,
        receiverId,
        status: 'pending',
        connectionType: 'friend'
      })
      .returning();

    return connection;
  }

  async respondToFriendRequest(connectionId: string, response: 'accepted' | 'rejected') {
    const [connection] = await db
      .update(socialConnections)
      .set({ 
        status: response,
        updatedAt: sql`now()`
      })
      .where(eq(socialConnections.id, connectionId))
      .returning();

    return connection;
  }

  async getFriends(userId: string) {
    return db
      .select({
        id: socialConnections.id,
        friendUser: users,
        connectionType: socialConnections.connectionType,
        createdAt: socialConnections.createdAt
      })
      .from(socialConnections)
      .innerJoin(
        users,
        or(
          and(eq(socialConnections.requesterId, userId), eq(users.id, socialConnections.receiverId)),
          and(eq(socialConnections.receiverId, userId), eq(users.id, socialConnections.requesterId))
        )
      )
      .where(eq(socialConnections.status, 'accepted'));
  }

  async getPendingRequests(userId: string) {
    return db
      .select({
        id: socialConnections.id,
        requester: users,
        createdAt: socialConnections.createdAt
      })
      .from(socialConnections)
      .innerJoin(users, eq(users.id, socialConnections.requesterId))
      .where(
        and(
          eq(socialConnections.receiverId, userId),
          eq(socialConnections.status, 'pending')
        )
      );
  }

  // CHALLENGE MANAGEMENT
  async createChallenge(challenge: InsertSocialChallenge) {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + challenge.duration);

    const [newChallenge] = await db
      .insert(socialChallenges)
      .values({
        ...challenge,
        endDate
      })
      .returning();

    // Auto-join creator to challenge
    await db
      .insert(challengeParticipants)
      .values({
        challengeId: newChallenge.id,
        userId: challenge.creatorId
      });

    return newChallenge;
  }

  async joinChallenge(challengeId: string, userId: string) {
    // Check if user already joined
    const existing = await db
      .select()
      .from(challengeParticipants)
      .where(
        and(
          eq(challengeParticipants.challengeId, challengeId),
          eq(challengeParticipants.userId, userId)
        )
      );

    if (existing.length > 0) {
      throw new Error('Already joined this challenge');
    }

    // Check challenge capacity
    const challenge = await db
      .select()
      .from(socialChallenges)
      .where(eq(socialChallenges.id, challengeId));

    if (!challenge[0]) {
      throw new Error('Challenge not found');
    }

    const participantCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(challengeParticipants)
      .where(eq(challengeParticipants.challengeId, challengeId));

    if (participantCount[0].count >= challenge[0].maxParticipants) {
      throw new Error('Challenge is full');
    }

    const [participant] = await db
      .insert(challengeParticipants)
      .values({
        challengeId,
        userId
      })
      .returning();

    return participant;
  }

  async getChallenges(userId: string, includePrivate = false) {
    let whereConditions = eq(socialChallenges.status, 'active');
    
    if (!includePrivate) {
      whereConditions = and(whereConditions, eq(socialChallenges.isPrivate, false));
    }

    return db
      .select({
        challenge: socialChallenges,
        creator: users,
        participantCount: sql<number>`count(${challengeParticipants.id})`,
        userParticipating: sql<boolean>`bool_or(${challengeParticipants.userId} = ${userId})`
      })
      .from(socialChallenges)
      .leftJoin(users, eq(users.id, socialChallenges.creatorId))
      .leftJoin(challengeParticipants, eq(challengeParticipants.challengeId, socialChallenges.id))
      .where(whereConditions)
      .groupBy(socialChallenges.id, users.id)
      .orderBy(desc(socialChallenges.createdAt));
  }

  async getChallengeLeaderboard(challengeId: string) {
    return db
      .select({
        participant: challengeParticipants,
        user: users,
        rank: sql<number>`row_number() over (order by ${challengeParticipants.progress} desc, ${challengeParticipants.joinedAt} asc)`
      })
      .from(challengeParticipants)
      .innerJoin(users, eq(users.id, challengeParticipants.userId))
      .where(eq(challengeParticipants.challengeId, challengeId))
      .orderBy(desc(challengeParticipants.progress), asc(challengeParticipants.joinedAt));
  }

  // PROGRESS TRACKING
  async updateChallengeProgress(
    userId: string, 
    progressType: 'spin' | 'task' | 'daily_check' | 'rc_earned',
    amount: number
  ) {
    // Get all active challenges user is participating in
    const userChallenges = await db
      .select({
        challengeId: challengeParticipants.challengeId,
        challengeType: socialChallenges.challengeType,
        goalTarget: socialChallenges.goalTarget
      })
      .from(challengeParticipants)
      .innerJoin(socialChallenges, eq(socialChallenges.id, challengeParticipants.challengeId))
      .where(
        and(
          eq(challengeParticipants.userId, userId),
          eq(socialChallenges.status, 'active'),
          sql`${socialChallenges.endDate} > now()`
        )
      );

    const updates = [];
    
    for (const challenge of userChallenges) {
      // Only update relevant challenge types
      if (
        (challenge.challengeType === 'spin_count' && progressType === 'spin') ||
        (challenge.challengeType === 'task_completion' && progressType === 'task') ||
        (challenge.challengeType === 'daily_streak' && progressType === 'daily_check') ||
        (challenge.challengeType === 'rc_earning' && progressType === 'rc_earned')
      ) {
        // Record progress
        await db
          .insert(challengeProgress)
          .values({
            challengeId: challenge.challengeId,
            userId,
            progressType,
            amount
          });

        // Update participant progress
        await db
          .update(challengeParticipants)
          .set({
            progress: sql`${challengeParticipants.progress} + ${amount}`
          })
          .where(
            and(
              eq(challengeParticipants.challengeId, challenge.challengeId),
              eq(challengeParticipants.userId, userId)
            )
          );

        updates.push(challenge.challengeId);
      }
    }

    return updates;
  }

  async searchUsers(query: string, currentUserId: string) {
    return db
      .select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        coins: users.coins
      })
      .from(users)
      .where(
        and(
          or(
            sql`${users.username} ilike ${`%${query}%`}`,
            sql`${users.firstName} ilike ${`%${query}%`}`,
            sql`${users.lastName} ilike ${`%${query}%`}`
          ),
          sql`${users.id} != ${currentUserId}`,
          eq(users.isActive, true)
        )
      )
      .limit(20);
  }
}

export const socialService = new SocialService();