# SpinNRewards - Telegram Bot & Mini App

## Project Overview
A comprehensive Telegram-based rewards platform with spin wheel mechanics, daily check-in streaks, task verification, and referral system offering unlimited earning potential through engaging gamification.

## Core Features
- **Daily Check-In**: 7-day streak system (50-1000 RC + bonus spin on day 7)
- **Spin Wheel**: 1 daily spin only, probability-based rewards (0-1000 RC)
- **Task System**: Telegram channel verification with bot-based auto-verification
- **Referral System**: 500 RC + bonus spin per referral (instant verification), monthly leaderboards
- **Redemption**: UPI/Mobile (₹300/₹200), gift cards (₹200+), cryptocurrency (₹1200+)
- **Anti-Fraud**: IP limits (3), device limits (2), automated detection

## Technical Architecture

### Hosting & Database
- **Hosting**: Render.com for 24/7 uptime
- **Database**: MongoDB for scalability and flexibility
- **Framework**: Full-stack JavaScript with Express backend and React frontend

### Coin Economy
- **Base Value**: 100 RC = ₹1
- **No Monthly Cap**: Unlimited earning potential
- **Earning Sources**: Spin wheel (mid-priority), tasks (primary), referrals (bonus)

### Redemption Structure
- **Mobile/DTH**: ₹200 minimum, 8% margin, 12-hour processing
- **Gift Cards**: ₹100 minimum, 10% margin, 24-48 hour processing
- **Cryptocurrency**: ₹1200 minimum, 15% margin, 24-48 hour processing
- **Bonus System**: 5% RC back on ₹500+, 8% RC back on ₹1000+

### Anti-Fraud System
- **Account Limits**: 3 per IP, 2 per device
- **Referral Verification**: 3-day period, automatic checks
- **Penalty System**: Warning + RC clawback first offense, permanent ban second offense

## User Interface
- **Navigation**: Home, Spin, Tasks, Friends, Redeem
- **Removed**: "Possible Rewards" section (per user request)
- **Mobile Optimized**: Works on all screen sizes
- **Advanced Graphics**: Canvas-based spin wheel with animations

## Development Guidelines
- Legal compliance for India (skill-based, not gambling)
- Bot-based verification for Telegram tasks
- Manual processing via Google Forms for redemptions
- MongoDB schema design for user data, spins, tasks, referrals

## User Preferences
- Advanced graphics for spin wheel interface
- Basic sound effects
- Mobile optimization essential
- Clean interface without excessive sections
- RC structure should be clearly visible in wheel interface
- **No probability/reward chances sections** - Keep interface clean without showing odds
- **No "possible rewards" sections** - Focus on direct wheel interaction only
- **Updated RC Structure**: 0 RC (20%), 100 RC (35%), 300 RC (28%), 500 RC (10%), 800 RC (5%), 1000 RC (2%)
- **Monthly Referral Contest**: Minimum 20 successful referrals to qualify, rewards: 1st (50,000 RC), 2nd (30,000 RC), 3rd (15,000 RC)

## Recent Changes

### August 21, 2025 - Major Project Size Optimization (1.1GB → 498MB)
- **Removed TensorFlow ML Fraud Detection**: Uninstalled @tensorflow/tfjs-node (659MB), ml-matrix, and simple-statistics packages
- **Core Features Preserved**: All essential SpinNRewards functionality maintained (spin wheel, tasks, referrals, redemptions)
- **Basic Fraud Detection Remains**: Standard fraud protection with IP/device limits still active
- **Documentation Cleanup**: Removed ML-specific documentation files to reduce clutter
- **Project Size Reduction**: Achieved 600MB+ reduction while preserving all user-facing features
- **Performance Impact**: Faster startup times and reduced memory usage without TensorFlow

### August 21, 2025 - System Updates: Immediate Referrals & Enhanced Spin Wheel
- **Immediate Referral Rewards**: Removed 3-day verification period - referrals now provide instant 500 RC + 1 bonus spin
- **Updated Spin System**: Changed from 2 spins/day to 1 daily spin with new probability distribution
- **Enhanced Leaderboard**: Shows top 10 users but only top 3 receive monthly contest prizes
- **New Spin Probabilities**: 0 RC (20%), 100 RC (35%), 300 RC (28%), 500 RC (10%), 800 RC (5%), 1000 RC (2%)
- **Enhanced UI**: Removed "Try Again" text, now shows "0 RC" for clarity
- **RC Earning Animations**: Added celebratory animations for all RC earnings (spins, tasks, referrals)
- **Updated Google Forms Integration**: Maintained 3 redemption methods (Mobile/DTH, Gift Cards, Cryptocurrency)

### August 21, 2025 - Google Forms Redemption Integration Completed
- **Real Google Forms Integration**: Connected actual Google Forms for all 3 redemption methods
- **UPI Option Removed**: Streamlined to 3 redemption methods per user request
- **Live Form URLs**: Mobile Recharge, Gift Cards, and Cryptocurrency forms now operational
- **User Data Pre-filling**: Forms automatically receive user ID, username, and balance data
- **Manual Processing Ready**: All redemption requests now flow through Google Forms for manual processing

**Active Google Form URLs:**
- Mobile/DTH Recharge: https://forms.gle/HgHXypj4S3k6nLb2A
- Gift Cards: https://forms.gle/R3TtAbYrLcKzn15S6
- Cryptocurrency: https://forms.gle/JBcuZJHmMjiNqT1E7

## Recent Changes

### August 17, 2025 - Advanced ML Fraud Detection Implementation
- **Comprehensive ML System**: Implemented TensorFlow.js-powered fraud detection with deep neural networks
- **Ensemble Learning**: Created multi-algorithm approach combining ML and rule-based detection
- **Real-time Analysis**: Added instant fraud scoring with 23-feature behavioral analysis
- **Admin Dashboard**: Built ML fraud monitoring dashboard with performance metrics and alerts
- **Background Training**: Implemented automatic model retraining and data collection
- **Integration**: Seamlessly integrated with existing SpinNRewards platform architecture

**Key Features Delivered:**
- Neural network with 4-layer architecture (64→32→16→1 neurons)
- Real-time fraud probability scoring (0-100%)
- Risk categorization (very_low, low, medium, high, critical)
- Automated action recommendations and manual review triggers
- Live monitoring dashboard with trend analysis
- Background model training with sample data generation
- Updated hosting plan to Render.com for 24/7 uptime
- Changed database from PostgreSQL to MongoDB (Note: Currently using PostgreSQL with successful implementation)
- Removed "Possible Rewards" section from interface
- User feedback: Wheel interface needs better RC structure display
- **Admin Interface Completed (Aug 16, 2025)**: Full task management system implemented with web-based CRUD operations
- No-code task creation, editing, and deletion through intuitive admin panel
- Real-time task status management with active/inactive toggles
- Complete Telegram channel verification setup through web interface
- **Telegram Bot Integration Completed (Aug 16, 2025)**: Full bot functionality with command handlers
- Bot commands: /start, /balance, /daily, /tasks, /referral, /help
- Automatic channel membership verification for tasks
- User authentication and referral system integration
- Webhook endpoints for production deployment
- Daily check-in system with streak tracking
- Anti-fraud detection with IP and device limits
- **Redemption System Completed (Aug 16, 2025)**: Full redemption interface with Google Forms integration
- Dedicated /redeem page with user balance API endpoint
- Automatic currency detection based on user location (INR, USD, GBP, AUD, CAD, SGD)
- Localized redemption amounts and currency display
- Updated cryptocurrency options to USDT and TON only (removed Bitcoin/Ethereum)
- Regional availability: UPI/Mobile recharge for India only, Gift Cards/Crypto globally
- Fiat currency values shown only in redeem page, not home page
- **Streamlined Bot Experience (Aug 16, 2025)**: Mini app-only interaction
- /start command shows simple "Play Now" button to launch mini app
- Removed all bot commands - users interact exclusively through mini app
- Any bot message redirects to mini app for unified experience
- Bot welcome message customizable through BotFather
- Webhook endpoints ready for production deployment
- Development mode uses polling, production uses webhooks
- **Enhanced Anti-Fraud System (Aug 16, 2025)**: Comprehensive fraud detection implementation
- Advanced risk assessment with multi-factor analysis (IP clustering, device limits, referral patterns, rapid earning detection)
- Real-time fraud scoring system (0-100 risk score with automatic action triggers)
- Enhanced database schema with fraud patterns tracking and account verification logs
- Admin fraud dashboard at /fraud-admin with real-time monitoring and pattern detection
- Automatic fraud pattern detection for IP clusters, device clusters, and referral rings
- Enhanced API endpoints with fraud protection integrated into spins, tasks, and authentication
- **Redemption Audit System (Aug 17, 2025)**: Manual payout management with comprehensive audit trails
- Admin dashboard at /redemption-admin for processing user redemptions
- Complete audit trail tracking all status changes with timestamps and admin notes
- Automatic coin refunds for failed/rejected redemptions
- Payment reference tracking for completed redemptions
- Real-time statistics and status breakdowns for redemption monitoring
- Maintains manual control while providing transparency and accountability
- **Advanced Task Verification System (Aug 17, 2025)**: Multi-step task verification with enhanced security
- Support for multiple verification types: Telegram join, social media follow, website visit tracking, quiz completion, time-based challenges
- Smart verification scoring system with configurable weights and requirements
- Admin dashboard at /task-verification-admin for managing verification rules and reviewing submissions
- Quiz system with multiple question types (multiple choice, true/false, text answers)
- Social media verification tracking for Twitter, YouTube, Instagram, Facebook actions
- Comprehensive submission audit trail with verification status tracking
- **Analytics Dashboard (Aug 17, 2025)**: Comprehensive platform insights and performance tracking
- Real-time user activity monitoring with automatic event tracking
- Advanced metrics including user growth, retention rates, engagement patterns, and revenue analysis
- Interactive dashboard at /analytics-dashboard with customizable date ranges and drill-down capabilities
- AI-powered insights generation with automated pattern detection and recommendations
- Daily statistics aggregation with user retention cohort analysis
- Task performance analytics with completion rates and success metrics
- Redemption trends analysis with type breakdown and value tracking
- Live activity feed showing recent user actions and platform usage
- **Performance Optimization System (Aug 17, 2025)**: Comprehensive caching and performance monitoring
- Redis-based caching with memory fallback for high-performance data access
- Database query optimization with intelligent caching strategies
- Client-side performance monitoring with Web Vitals tracking
- Service Worker implementation for offline functionality and asset caching
- Request compression and rate limiting for improved server efficiency
- Performance dashboard at /performance-dashboard for real-time metrics monitoring
- Lazy loading components and optimized image handling for faster page loads
- Memory monitoring and garbage collection optimization
- **Advanced User Behavior Analytics (Aug 17, 2025)**: Deep insights into user engagement patterns
- Session duration tracking with average and median metrics
- Page view analytics with unique user counts
- User journey funnel analysis with dropoff rate calculations
- Hourly engagement pattern analysis for optimal notification timing
- Monthly cohort retention analysis with 6-month tracking
- Behavioral segmentation (High/Moderate/Low/Inactive engagement levels)
- Real-time behavior insights with intelligent caching
- AI-powered insights generation for actionable recommendations
- Integrated behavior analytics tab in main analytics dashboard
- **Sponsored Task Marketplace (Aug 17, 2025)**: Complete automated self-service advertising platform
- Brand portal at /brand-portal with comprehensive campaign management interface
- Self-service campaign creation with budget management and targeting options
- Automated billing system with pay-per-completion and commission structure
- Real-time analytics dashboard for brand performance tracking
- Complete database schema for brands, campaigns, sponsored tasks, and billing
- Brand service backend with full CRUD operations and analytics
- Demo brand system for immediate testing and validation
- Integration with existing task system for seamless user experience
- Revenue diversification through multiple brand partnership income streams

## Next Steps
1. ✓ Design improved wheel interface with clear RC rewards
2. ✓ Telegram Bot Integration with task verification
3. ✓ Replit Reserved VM deployment configuration
4. ✓ Build comprehensive anti-fraud system
5. ✓ Advanced task verification with multi-step scoring
6. ✓ Analytics dashboard for platform insights
7. ✓ Performance optimization and caching layer
8. ✓ Advanced user behavior analytics with actionable insights
9. ✓ Sponsored task marketplace with brand portal and automated billing
10. Implement automated redemption processing system
11. Machine learning integration for enhanced fraud detection
12. Geographic expansion with multi-language support

## Deployment Configuration
- **Platform**: Replit Reserved VM (24/7 hosting with Core subscription)
- **Environment**: Production uses webhooks, development uses polling
- **Port**: 5000 (configured for Replit hosting)
- **Domain**: Auto-configured using REPLIT_DOMAINS environment variable
- **Bot Setup**: Automatic webhook configuration for production deployment