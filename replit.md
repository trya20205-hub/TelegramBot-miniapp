# SpinNRewards - Telegram Bot & Mini App

## Overview
SpinNRewards is a Telegram-based rewards platform featuring gamified earning opportunities. Its core purpose is to provide users with unlimited earning potential through engaging mechanics like a spin wheel, daily check-ins, task verification, and a robust referral system. The platform aims to be a legally compliant skill-based system, not gambling, specifically designed for the Indian market initially with ambitions for geographic expansion. Key capabilities include various redemption options (UPI/Mobile, gift cards, cryptocurrency) and an integrated anti-fraud system to ensure fair play and system integrity.

## User Preferences
- Advanced graphics for spin wheel interface
- Basic sound effects
- Mobile optimization essential
- Clean interface without excessive sections
- RC structure should be clearly visible in wheel interface
- No probability/reward chances sections - Keep interface clean without showing odds
- No "possible rewards" sections - Focus on direct wheel interaction only
- Updated RC Structure: 0 RC (20%), 100 RC (35%), 300 RC (28%), 500 RC (10%), 800 RC (5%), 1000 RC (2%)
- Monthly Referral Contest: Minimum 20 successful referrals to qualify, rewards: 1st (50,000 RC), 2nd (30,000 RC), 3rd (15,000 RC)

## System Architecture

### Core Design Principles
The system is built on a full-stack JavaScript framework with a focus on scalability, security, and user engagement. Key architectural decisions include a coin economy with unlimited earning potential, a structured redemption system with various options, and a multi-layered anti-fraud system. Financial transactions are secured with atomic operations and rollback protection to ensure data integrity and legal compliance. The user interface prioritizes a clean, mobile-optimized experience with advanced graphics for interactive elements.

### Technical Implementation
- **Hosting**: Render.com for 24/7 uptime.
- **Database**: MongoDB for flexible and scalable data storage.
- **Framework**: Full-stack JavaScript, utilizing Express for the backend and React for the frontend.
- **Coin Economy**: Base value of 100 RC = ₹1. Earning sources include spin wheel, tasks, and referrals.
- **Redemption Structure**: Minimums and processing times vary for Mobile/DTH, Gift Cards, and Cryptocurrency, with bonus RC back for higher redemptions.
- **Anti-Fraud System**: Implements IP and device limits, referral verification, and a penalty system. Features enhanced input validation, rate limiting, and comprehensive request validation.
- **Transaction Safety**: Financial operations use atomic transactions with rollback protection.
- **Error Handling**: Enhanced logging, graceful degradation, and user-friendly error messages.
- **Cache Management**: Comprehensive cache invalidation and parallel cache updates ensure data consistency.
- **Monitoring**: Health check endpoints, system metrics, and database/cache monitoring for production safety.
- **UI/UX**: Clean interface with mobile optimization. Features a Canvas-based spin wheel with animations. Navigation includes Home, Spin, Tasks, Friends, Redeem.
- **Bot Interaction**: Designed for a streamlined, mini app-only experience, where the Telegram bot primarily serves to launch the mini app.
- **Task Verification**: Supports multiple verification types (Telegram join, social media, website, quiz, time-based) with smart scoring.
- **Admin Interfaces**: Web-based CRUD operations for task management, fraud monitoring, redemption processing, and task verification.
- **Analytics**: Comprehensive dashboard for user activity, growth, retention, engagement, and task/redemption trends.
- **Performance**: Redis-based caching, database query optimization, client-side performance monitoring, and request compression.
- **User Behavior Analytics**: Deep insights into session duration, page views, funnels, and engagement patterns.

## External Dependencies
- **Telegram Bot API**: For core bot functionality and mini app integration.
- **MongoDB**: Primary database for data storage.
- **Render.com**: Hosting platform.
- **Google Forms**: Used for manual processing of redemption requests.
- **UPI/Mobile Payment Gateways**: For mobile/DTH recharge redemptions (specific providers not listed).
- **Cryptocurrency Networks**: For cryptocurrency redemptions (USDT and TON specifically mentioned).