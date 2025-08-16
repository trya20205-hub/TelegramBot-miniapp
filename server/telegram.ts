import TelegramBot from 'node-telegram-bot-api';
import { storage } from './storage';
import { nanoid } from 'nanoid';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || '';

if (!BOT_TOKEN) {
  throw new Error('TELEGRAM_BOT_TOKEN or BOT_TOKEN environment variable is required');
}

export const bot = new TelegramBot(BOT_TOKEN, { 
  polling: process.env.NODE_ENV === 'development' 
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
        action: risk.level === 'high' ? 'temporary_ban' : 'warning'
      });
    }
  }

  return risks;
}

// Spin wheel probability system with exact RC structure
export function calculateSpinReward(): { reward: number; type: 'coins' | 'bonus_spin' } {
  const random = Math.random();
  
  // Exact probability distribution: 0 RC (20%), 300 RC (35%), 500 RC (27%), 800 RC (10%), 1000 RC (5%), 1500 RC (3%)
  if (random < 0.03) { // 3% chance
    return { reward: 1500, type: 'coins' };
  } else if (random < 0.08) { // 5% chance (3% + 5%)
    return { reward: 1000, type: 'coins' };
  } else if (random < 0.18) { // 10% chance (8% + 10%)
    return { reward: 800, type: 'coins' };
  } else if (random < 0.45) { // 27% chance (18% + 27%)
    return { reward: 500, type: 'coins' };
  } else if (random < 0.80) { // 35% chance (45% + 35%)
    return { reward: 300, type: 'coins' };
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
    // Set bot commands
    await bot.setMyCommands([
      { command: 'start', description: 'Start the bot and join SpinNRewards' },
      { command: 'balance', description: 'Check your RC balance' },
      { command: 'daily', description: 'Claim daily bonus' },
      { command: 'tasks', description: 'View available tasks' },
      { command: 'referral', description: 'Get your referral link' },
      { command: 'help', description: 'Get help and support' }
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

        const welcomeText = `🎉 Welcome to SpinNRewards! 🎉

🎯 Spin the wheel daily to earn RC rewards
📝 Complete tasks for extra coins  
👥 Invite friends for bonus RC
🎁 Redeem rewards for real prizes

Current Balance: ${userRecord.coins.toLocaleString()} RC
Your Referral Code: ${userRecord.referralCode}

Click "Play Now" below to start earning!`;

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

    // Handle /balance command
    bot.onText(/\/balance/, async (msg) => {
      const chatId = msg.chat.id.toString();
      const telegramId = msg.from?.id.toString();
      
      if (!telegramId) return;
      
      try {
        const user = await storage.getUserByTelegramId(telegramId);
        if (!user) {
          await bot.sendMessage(chatId, '❌ User not found. Please use /start first.');
          return;
        }
        
        const balanceText = `
💰 **Your Balance**

🪙 RC Coins: **${user.coins.toLocaleString()}**
📊 Level: **${user.level}**
🔗 Referrals: **${user.totalReferrals || 0}**
🎯 Daily Streak: **${user.dailyStreak || 0}** days

Use /daily to claim your daily bonus!
        `;
        
        await bot.sendMessage(chatId, balanceText, { parse_mode: 'Markdown' });
      } catch (error) {
        console.error('Error in balance command:', error);
        await bot.sendMessage(chatId, '❌ Error fetching balance. Please try again.');
      }
    });

    // Handle /daily command
    bot.onText(/\/daily/, async (msg) => {
      const chatId = msg.chat.id.toString();
      const telegramId = msg.from?.id.toString();
      
      if (!telegramId) return;
      
      try {
        const user = await storage.getUserByTelegramId(telegramId);
        if (!user) {
          await bot.sendMessage(chatId, '❌ User not found. Please use /start first.');
          return;
        }
        
        // Check if daily bonus already claimed today
        const today = new Date().toDateString();
        const lastDaily = user.lastDailyCheck ? new Date(user.lastDailyCheck).toDateString() : null;
        
        if (lastDaily === today) {
          await bot.sendMessage(chatId, '⏰ You already claimed your daily bonus today! Come back tomorrow.');
          return;
        }
        
        // Calculate streak and reward
        const currentStreak = (user.dailyStreak || 0) + 1;
        const reward = calculateDailyReward(currentStreak);
        const bonusSpin = currentStreak === 7;
        
        // Update user
        await storage.updateUser(user.id, {
          coins: user.coins + reward,
          dailyStreak: currentStreak > 7 ? 1 : currentStreak, // Reset after 7 days
          lastDailyCheck: new Date()
        });
        
        let rewardText = `🎉 **Daily Bonus Claimed!**

💰 Reward: **+${reward} RC**
🔥 Streak: **${currentStreak}** day${currentStreak > 1 ? 's' : ''}
💳 New Balance: **${(user.coins + reward).toLocaleString()} RC**`;
        
        if (bonusSpin) {
          rewardText += '\n\n🎁 **Bonus!** You earned an extra spin for your 7-day streak!';
        }
        
        await bot.sendMessage(chatId, rewardText, { parse_mode: 'Markdown' });
      } catch (error) {
        console.error('Error in daily command:', error);
        await bot.sendMessage(chatId, '❌ Error claiming daily bonus. Please try again.');
      }
    });

    // Handle /tasks command
    bot.onText(/\/tasks/, async (msg) => {
      const chatId = msg.chat.id.toString();
      
      try {
        const tasks = await storage.getAllTasks();
        const activeTasks = tasks.filter(task => task.isActive);
        
        if (activeTasks.length === 0) {
          await bot.sendMessage(chatId, '📝 No active tasks available right now. Check back later!');
          return;
        }
        
        let tasksText = '📝 **Available Tasks**\n\n';
        
        for (const task of activeTasks) {
          tasksText += `🎯 **${task.title}**\n`;
          tasksText += `💰 Reward: **${task.reward} RC**\n`;
          tasksText += `📄 ${task.description}\n`;
          
          if (task.taskType === 'telegram_join' && task.channelUsername) {
            tasksText += `🔗 Channel: @${task.channelUsername}\n`;
          }
          
          tasksText += `\n`;
        }
        
        tasksText += 'Use the Mini App to complete and verify tasks! 🎮';
        
        const keyboard = {
          inline_keyboard: [
            [
              {
                text: '🎮 Open Mini App',
                web_app: { url: process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 'https://your-replit-app.replit.app' }
              }
            ]
          ]
        };
        
        await bot.sendMessage(chatId, tasksText, {
          parse_mode: 'Markdown',
          reply_markup: keyboard
        });
      } catch (error) {
        console.error('Error in tasks command:', error);
        await bot.sendMessage(chatId, '❌ Error fetching tasks. Please try again.');
      }
    });

    // Handle /referral command
    bot.onText(/\/referral/, async (msg) => {
      const chatId = msg.chat.id.toString();
      const telegramId = msg.from?.id.toString();
      
      if (!telegramId) return;
      
      try {
        const user = await storage.getUserByTelegramId(telegramId);
        if (!user) {
          await bot.sendMessage(chatId, '❌ User not found. Please use /start first.');
          return;
        }
        
        const botUsername = (await bot.getMe()).username;
        const referralLink = `https://t.me/${botUsername}?start=${user.referralCode}`;
        
        const referralText = `
👥 **Invite Friends & Earn!**

🎁 **Your Referral Code:** \`${user.referralCode}\`
🔗 **Your Referral Link:**
${referralLink}

💰 **Rewards:**
• 500 RC for each friend who joins
• Bonus spin for every referral
• Monthly leaderboard rewards

📊 **Your Stats:**
• Total Referrals: **${user.totalReferrals || 0}**
• Pending Verifications: **${user.pendingReferrals || 0}**

Share this link with friends to start earning!
        `;
        
        await bot.sendMessage(chatId, referralText, { 
          parse_mode: 'Markdown',
          disable_web_page_preview: true
        });
      } catch (error) {
        console.error('Error in referral command:', error);
        await bot.sendMessage(chatId, '❌ Error fetching referral info. Please try again.');
      }
    });

    // Handle /help command
    bot.onText(/\/help/, async (msg) => {
      const chatId = msg.chat.id.toString();
      
      const helpText = `
🤖 **SpinNRewards Bot Help**

**Commands:**
/start - Join SpinNRewards
/balance - Check your RC balance
/daily - Claim daily bonus (up to 1000 RC)
/tasks - View available tasks
/referral - Get your referral link
/help - Show this help message

**How to Earn RC:**
🎯 **Spin Wheel** - 2 free spins daily (8h cooldown)
📝 **Complete Tasks** - Join channels, follow accounts
👥 **Refer Friends** - 500 RC + bonus spin per referral
☀️ **Daily Check-in** - 50-1000 RC based on streak

**Redemption Options:**
💳 UPI/Mobile Recharge (₹200 minimum)
🎁 Gift Cards (₹100 minimum)
₿ Cryptocurrency (₹1200 minimum)

**Exchange Rate:** 100 RC = ₹1

Need help? Contact support in the Mini App! 🎮
      `;
      
      const keyboard = {
        inline_keyboard: [
          [
            {
              text: '🎮 Open Mini App',
              web_app: { url: process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 'https://your-replit-app.replit.app' }
            }
          ]
        ]
      };
      
      await bot.sendMessage(chatId, helpText, {
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
    });

    // Handle callback queries (inline button presses)
    bot.on('callback_query', async (query) => {
      const chatId = query.message?.chat.id.toString();
      const telegramId = query.from.id.toString();
      const data = query.data;
      
      if (!chatId || !data) return;
      
      await bot.answerCallbackQuery(query.id);
      
      switch (data) {
        case 'check_balance':
          // Redirect to balance command logic
          bot.sendMessage(chatId, '/balance');
          break;
          
        case 'daily_bonus':
          // Redirect to daily command logic
          bot.sendMessage(chatId, '/daily');
          break;
          
        default:
          await bot.sendMessage(chatId, '❌ Unknown action. Please try again.');
      }
    });

    console.log('✅ Telegram bot initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize Telegram bot:', error);
    throw error;
  }
}
