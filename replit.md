# SpinNRewards - Telegram Bot & Mini App

## Project Overview
A comprehensive Telegram-based rewards platform with spin wheel mechanics, daily check-in streaks, task verification, and referral system offering unlimited earning potential through engaging gamification.

## Core Features
- **Daily Check-In**: 7-day streak system (50-1000 RC + bonus spin on day 7)
- **Spin Wheel**: 2 daily spins with 8-hour intervals, probability-based rewards (0-1500 RC)
- **Task System**: Telegram channel verification with bot-based auto-verification
- **Referral System**: 500 RC + bonus spin per referral, monthly leaderboards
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
- **Confirmed RC Structure**: 0 RC (20%), 300 RC (35%), 500 RC (27%), 800 RC (10%), 1000 RC (5%), 1500 RC (3%)
- **Monthly Referral Contest**: Minimum 20 successful referrals to qualify, rewards: 1st (50,000 RC), 2nd (30,000 RC), 3rd (15,000 RC)

## Recent Changes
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
- **Social Engagement Platform (Aug 17, 2025)**: Complete gamification and community features
- Comprehensive leaderboard system with multiple ranking categories (all-time, weekly, referrals, streaks)
- Interactive community platform with posts, likes, replies, and content categorization
- Advanced achievement system with progress tracking and reward tiers (bronze/silver/gold/platinum)
- Unified navigation interface with sidebar navigation for seamless user experience
- Real-time progress tracking and social interaction features
- Monthly referral contests and community engagement incentives
- Cross-platform integration connecting all social features with existing reward mechanics
- **Machine Learning Integration (Aug 17, 2025)**: Advanced ML-powered features for enhanced user experience
- ML-powered fraud detection with behavioral analysis and risk scoring
- Personalized task recommendations based on user preferences and history
- Dynamic reward optimization using engagement predictions
- User engagement prediction with churn risk assessment
- Behavioral pattern analysis for optimal notification timing
- ML API endpoints for real-time analysis and recommendations
- **English/Hindi Localization (Aug 17, 2025)**: Bilingual platform support with currency conversion
- Complete English and Hindi language support with comprehensive translations
- Automatic browser language detection and user preference storage
- Real-time currency conversion system supporting INR, USD, GBP, AUD, CAD, SGD
- Localized number and date formatting for both languages
- Language toggle component with persistent user preferences
- Integrated currency display throughout the platform with RC to fiat conversion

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
10. ✓ Social engagement platform with leaderboard, community, and achievements
11. ✓ Machine learning integration for fraud detection and personalized recommendations
12. ✓ English/Hindi localization with currency conversion support
13. Implement automated redemption processing system
14. Advanced gamification features and seasonal events
15. Mobile app development for iOS and Android

## Deployment Configuration
- **Platform**: Replit Reserved VM (24/7 hosting with Core subscription)
- **Environment**: Production uses webhooks, development uses polling
- **Port**: 5000 (configured for Replit hosting)
- **Domain**: Auto-configured using REPLIT_DOMAINS environment variable
- **Bot Setup**: Automatic webhook configuration for production deployment