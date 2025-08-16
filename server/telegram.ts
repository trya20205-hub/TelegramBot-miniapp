import TelegramBot from 'node-telegram-bot-api';
import { storage } from './storage';
import { nanoid } from 'nanoid';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || '';

if (!BOT_TOKEN) {
  throw new Error('TELEGRAM_BOT_TOKEN or BOT_TOKEN environment variable is required');
}

export const bot = new TelegramBot(BOT_TOKEN, { polling: false });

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
        coins: 1000, // Starting bonus
        level: 1
      });

      // Handle referral if present
      if (referralCode) {
        const referrer = await storage.getUserByReferralCode(referralCode);
        if (referrer) {
          await storage.createReferral({
            referrerId: referrer.id,
            referredId: user.id,
            status: 'pending' // Will be verified after 3 days
          });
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
    const member = await bot.getChatMember(`@${channelUsername}`, parseInt(telegramId));
    return member.status === 'member' || member.status === 'administrator' || member.status === 'creator';
  } catch (error) {
    console.error('Error verifying channel membership:', error);
    return false;
  }
}

// Send welcome message
export async function sendWelcomeMessage(telegramId: string, user: any) {
  const welcomeText = `
🎉 Welcome to RewardCoin Bot! 🎉

🪙 You've received 1,000 RC as a welcome bonus!
🎯 Spin the wheel daily to earn more rewards
📝 Complete tasks for extra coins
👥 Invite friends to boost your earnings

Your referral code: \`${user.referralCode}\`

Start earning now in our mini app! 👇
  `;

  const keyboard = {
    inline_keyboard: [
      [
        {
          text: '🎮 Open Mini App',
          web_app: { url: process.env.MINI_APP_URL || 'https://your-domain.com' }
        }
      ],
      [
        { text: '📊 Check Balance', callback_data: 'check_balance' },
        { text: '🎁 Daily Bonus', callback_data: 'daily_bonus' }
      ]
    ]
  };

  await bot.sendMessage(telegramId, welcomeText, {
    parse_mode: 'Markdown',
    reply_markup: keyboard
  });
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
        action: risk.level === 'high' ? 'temporary_ban' : 'warning'
      });
    }
  }

  return risks;
}

// Spin wheel probability system
export function calculateSpinReward(): { reward: number; type: 'coins' | 'bonus_spin' } {
  const random = Math.random();
  
  // Probability distribution
  if (random < 0.05) { // 5% chance
    return { reward: 1500, type: 'coins' };
  } else if (random < 0.10) { // 5% chance
    return { reward: 0, type: 'bonus_spin' };
  } else if (random < 0.25) { // 15% chance
    return { reward: 1000, type: 'coins' };
  } else if (random < 0.45) { // 20% chance
    return { reward: 500, type: 'coins' };
  } else if (random < 0.70) { // 25% chance
    return { reward: 200, type: 'coins' };
  } else { // 30% chance
    return { reward: 100, type: 'coins' };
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
