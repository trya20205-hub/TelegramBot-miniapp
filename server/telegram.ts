import TelegramBot from 'node-telegram-bot-api';
import { storage } from './storage';
import { nanoid } from 'nanoid';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || '';

if (!BOT_TOKEN) {
  throw new Error('TELEGRAM_BOT_TOKEN or BOT_TOKEN environment variable is required');
}

export const bot = new TelegramBot(BOT_TOKEN, { 
  polling: process.env.NODE_ENV === 'development',
  webHook: process.env.NODE_ENV === 'production'
});

// Generate unique referral code
export function generateReferralCode(): string {
  return nanoid(8).toUpperCase();
}

// Start command handler
export async function handleStart(telegramId: string, firstName?: string, lastName?: string, username?: string, referralCode?: string) {
  try {
    // Check if user already exists
    let user = await storage.getUserByTelegramId(telegramId);
    
    if (!user) {
      // Create new user
      const newReferralCode = generateReferralCode();
      user = await storage.createUser({
        telegramId,
        username,
        firstName,
        lastName,
        referralCode: newReferralCode,
        referredBy: referralCode,
        coins: 0, // No welcome bonus
        level: 1
      });

      // Handle referral if present - IMMEDIATE REWARD SYSTEM
      if (referralCode) {
        const referrer = await storage.getUserByReferralCode(referralCode);
        if (referrer) {
          // Anti-fraud: Prevent self-referral
          if (referrer.telegramId === telegramId) {
            console.log('Attempted self-referral blocked:', telegramId);
          } else {
            // Create referral record with immediate verification
            const referral = await storage.createReferral({
              referrerId: referrer.id,
              referredId: user.id,
              status: 'verified', // Immediate verification per user requirements
              reward: 500,
              bonusSpins: 1
            });

            // AUTOMATICALLY AWARD 500 RC TO REFERRER
            await storage.updateUserCoins(referrer.id, referrer.coins + 500);
            
            // Award bonus spin to referrer
            await storage.createSpin({
              userId: referrer.id,
              reward: 0,
              rewardType: 'bonus_spin',
              isBonus: true
            });

            console.log(`Referral reward awarded: ${referrer.firstName} earned 500 RC + 1 bonus spin for referring ${firstName}`);
          }
        }
      }
    }

    return user;
  } catch (error) {
    console.error('Error handling start command:', error);
    throw error;
  }
}

// Verify channel membership
export async function verifyChannelMembership(telegramId: string, channelUsername: string): Promise<boolean> {
  try {
    // Extract username from URL if provided as full URL
    let username = channelUsername;
    if (channelUsername.startsWith('https://t.me/')) {
      username = channelUsername.replace('https://t.me/', '');
    }
    
    const member = await bot.getChatMember(`@${username}`, parseInt(telegramId));
    return member.status === 'member' || member.status === 'administrator' || member.status === 'creator';
  } catch (error) {
    console.error('Error verifying channel membership:', error);
    return false;
  }
}

// Send welcome message with mini app button
export async function sendWelcomeMessage(telegramId: string, user: any) {
  const welcomeText = `
🎉 Welcome to SpinNRewards! 🎉

🎯 Spin the wheel daily to earn RC rewards
📝 Complete tasks for extra coins
👥 Invite friends for bonus RC
🎁 Redeem rewards for real prizes

Current Balance: ${user.coins.toLocaleString()} RC
Your Referral Code: ${user.referralCode}

Click "Play Now" below to start earning!`;

  const miniAppUrl = process.env.REPLIT_DOMAINS 
    ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` 
    : 'https://your-replit-app.replit.app';

  try {
    await bot.sendMessage(telegramId, welcomeText, {
      reply_markup: {
        inline_keyboard: [[
          {
            text: "🎮 Play Now",
            web_app: { url: miniAppUrl }
          }
        ]]
      }
    });
  } catch (error) {
    console.error('Error sending welcome message:', error);
    // Fallback to simple text message
    await bot.sendMessage(telegramId, welcomeText);
  }
}

// Anti-fraud system
export async function checkFraudRisk(telegramId: string, ipAddress?: string, deviceId?: string) {
  const risks = [];

  if (ipAddress) {
    const ipUsers = await storage.getUsersByIp(ipAddress);
    if (ipUsers.length >= 3) {
      risks.push({
        type: 'ip_limit',
        level: 'high',
        details: { count: ipUsers.length, limit: 3 }
      });
    }
  }

  if (deviceId) {
    const deviceUsers = await storage.getUsersByDevice(deviceId);
    if (deviceUsers.length >= 2) {
      risks.push({
        type: 'device_limit',
        level: 'medium',
        details: { count: deviceUsers.length, limit: 2 }
      });
    }
  }

  // Create fraud detection records
  for (const risk of risks) {
    const user = await storage.getUserByTelegramId(telegramId);
    if (user) {
      await storage.createFraudDetection({
        userId: user.id,
        riskType: risk.type,
        riskLevel: risk.level,
        details: risk.details,
        action: risk.level === 'high' ? 'temporary_ban' : 'warning',
        actionTaken: false,
        resolvedAt: null,
        resolvedBy: null
      });
    }
  }

  return risks;
}

// Spin wheel probability system with exact RC structure
export function calculateSpinReward(): { reward: number; type: 'coins' | 'bonus_spin' } {
  const random = Math.random();
  
  // Updated probability distribution: 0 RC (20%), 100 RC (35%), 300 RC (28%), 500 RC (10%), 800 RC (5%), 1000 RC (2%)
  if (random < 0.02) { // 2% chance
    return { reward: 1000, type: 'coins' };
  } else if (random < 0.07) { // 5% chance (2% + 5%)
    return { reward: 800, type: 'coins' };
  } else if (random < 0.17) { // 10% chance (7% + 10%)
    return { reward: 500, type: 'coins' };
  } else if (random < 0.45) { // 28% chance (17% + 28%)
    return { reward: 300, type: 'coins' };
  } else if (random < 0.80) { // 35% chance (45% + 35%)
    return { reward: 100, type: 'coins' };
  } else { // 20% chance (remaining)
    return { reward: 0, type: 'coins' };
  }
}

// Daily checkin system
export function calculateDailyReward(streak: number): number {
  const baseReward = 50;
  const streakMultiplier = Math.min(streak, 7);
  return baseReward + (streakMultiplier * 50); // 50-400 RC based on streak
}

// Legal compliance helpers
export function validateLegalCompliance() {
  return {
    isSkillBased: false, // Spin wheel is chance-based
    requiresAgeVerification: true,
    hasNoMandatoryPurchase: true,
    providesAlternativeEntry: true, // Daily free spins
    hasTransparentOdds: true
  };
}

// Initialize bot with command handlers
export async function initializeTelegramBot() {
  console.log('Initializing Telegram bot...');
  
  try {
    // Set minimal bot commands - only start command
    await bot.setMyCommands([
      { command: 'start', description: 'Launch SpinNRewards Mini App' }
    ]);

    // Handle /start command
    bot.onText(/\/start(.*)/, async (msg, match) => {
      const chatId = msg.chat.id.toString();
      const user = msg.from;
      
      if (!user) return;
      
      // Extract referral code from start parameter
      const referralCode = match?.[1]?.trim().replace(/^[\s\-_]*/, '') || undefined;
      
      try {
        const userRecord = await handleStart(
          user.id.toString(),
          user.first_name,
          user.last_name,
          user.username,
          referralCode
        );
        
        // Send welcome message with mini app button
        const miniAppUrl = process.env.REPLIT_DOMAINS 
          ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` 
          : 'https://your-replit-app.replit.app';

        const welcomeText = `🎉 Welcome to SpinNRewards!

Start earning RC rewards by spinning, completing tasks, and inviting friends. Redeem your coins for real prizes!

Click "Play Now" to begin:`;

        await bot.sendMessage(chatId, welcomeText, {
          reply_markup: {
            inline_keyboard: [[
              {
                text: "🎮 Play Now",
                web_app: { url: miniAppUrl }
              }
            ]]
          }
        });
      } catch (error) {
        console.error('Error in start command:', error);
        await bot.sendMessage(chatId, '❌ Something went wrong. Please try again later.');
      }
    });

    // Handle any other command - redirect to mini app
    bot.on('message', async (msg) => {
      // Skip if it's the start command (already handled above)
      if (msg.text?.startsWith('/start')) return;
      
      // For any other message/command, redirect to mini app
      const chatId = msg.chat.id.toString();
      const miniAppUrl = process.env.REPLIT_DOMAINS 
        ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` 
        : 'https://your-replit-app.replit.app';

      await bot.sendMessage(chatId, 'Please use the mini app for all activities:', {
        reply_markup: {
          inline_keyboard: [[
            {
              text: "🎮 Open SpinNRewards",
              web_app: { url: miniAppUrl }
            }
          ]]
        }
      });
    });

    console.log('✅ Telegram bot initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize Telegram bot:', error);
    throw error;
  }
}
