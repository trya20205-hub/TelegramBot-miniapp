// Localization Service for SpinNRewards
// Supports English and Hindi languages with currency conversion

interface Translation {
  [key: string]: string;
}

interface LocalizationData {
  translations: Translation;
  currency: {
    code: string;
    symbol: string;
    rate: number; // Rate to INR
  };
  dateFormat: string;
  numberFormat: {
    decimal: string;
    thousand: string;
  };
}

const SUPPORTED_LANGUAGES = ['en', 'hi'] as const;
type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number];

// Translation data
const TRANSLATIONS: Record<SupportedLanguage, Translation> = {
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.leaderboard': 'Leaderboard',
    'nav.community': 'Community',
    'nav.achievements': 'Achievements',
    'nav.redeem': 'Redeem',
    'nav.brand_portal': 'Brand Portal',
    'nav.admin': 'Admin Panel',
    
    // Home Page
    'home.welcome': 'Welcome to SpinNRewards',
    'home.balance': 'Your RC Balance',
    'home.daily_checkin': 'Daily Check-in',
    'home.spin_wheel': 'Spin Wheel',
    'home.available_tasks': 'Available Tasks',
    'home.recent_activity': 'Recent Activity',
    
    // Leaderboard
    'leaderboard.title': 'Leaderboard',
    'leaderboard.description': 'Compete with other users and climb the rankings',
    'leaderboard.all_time': 'All Time',
    'leaderboard.weekly': 'This Week',
    'leaderboard.referrals': 'Referrals',
    'leaderboard.streaks': 'Streaks',
    'leaderboard.current_rank': 'Your Current Rank',
    'leaderboard.top_earners': 'Top Earners',
    'leaderboard.monthly_contest': 'Monthly Referral Contest',
    
    // Community
    'community.title': 'Community',
    'community.description': 'Share tips, celebrate achievements, and connect with other users',
    'community.new_post': 'New Post',
    'community.create_post': 'Create New Post',
    'community.post_title': 'Title',
    'community.post_content': 'Content',
    'community.post_type': 'Post Type',
    'community.post_type_tip': '💡 Tip',
    'community.post_type_achievement': '🏆 Achievement',
    'community.post_type_question': '❓ Question',
    'community.post_type_celebration': '🎉 Celebration',
    'community.reply': 'Reply',
    'community.like': 'Like',
    'community.share': 'Share',
    
    // Achievements
    'achievements.title': 'Achievements',
    'achievements.description': 'Complete challenges and earn rewards for your progress',
    'achievements.progress': 'Progress',
    'achievements.unlocked': 'Unlocked',
    'achievements.reward': 'Reward',
    'achievements.almost_there': 'Almost There!',
    'achievements.close_to_unlocking': 'Achievements you\'re close to unlocking',
    
    // Tasks
    'tasks.title': 'Tasks',
    'tasks.complete': 'Complete',
    'tasks.completed': 'Completed',
    'tasks.verify': 'Verify',
    'tasks.sponsored': 'Sponsored Tasks',
    'tasks.difficulty_easy': 'Easy',
    'tasks.difficulty_medium': 'Medium',
    'tasks.difficulty_hard': 'Hard',
    
    // Redemption
    'redeem.title': 'Redeem Rewards',
    'redeem.balance': 'Available Balance',
    'redeem.mobile_recharge': 'Mobile Recharge',
    'redeem.gift_cards': 'Gift Cards',
    'redeem.cryptocurrency': 'Cryptocurrency',
    'redeem.minimum_amount': 'Minimum',
    'redeem.processing_time': 'Processing Time',
    
    // Common
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.cancel': 'Cancel',
    'common.submit': 'Submit',
    'common.save': 'Save',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.view': 'View',
    'common.close': 'Close',
    'common.confirm': 'Confirm',
    'common.back': 'Back',
    'common.next': 'Next',
    'common.previous': 'Previous',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.sort': 'Sort',
    'common.total': 'Total',
    'common.available': 'Available',
    'common.completed': 'Completed',
    'common.pending': 'Pending',
    'common.active': 'Active',
    'common.inactive': 'Inactive',
    
    // Currency
    'currency.rc': 'RC',
    'currency.inr': '₹',
    'currency.usd': '$',
    
    // Time
    'time.seconds': 'seconds',
    'time.minutes': 'minutes',
    'time.hours': 'hours',
    'time.days': 'days',
    'time.weeks': 'weeks',
    'time.months': 'months',
    'time.years': 'years',
    
    // Notifications
    'notification.task_completed': 'Task completed successfully!',
    'notification.reward_earned': 'You earned {amount} RC!',
    'notification.daily_checkin': 'Daily check-in completed!',
    'notification.spin_completed': 'Spin wheel completed!',
    'notification.achievement_unlocked': 'Achievement unlocked!',
    'notification.post_created': 'Post created successfully!',
    'notification.reply_posted': 'Reply posted!',
    
    // Errors
    'error.generic': 'Something went wrong. Please try again.',
    'error.network': 'Network error. Please check your connection.',
    'error.unauthorized': 'You are not authorized to perform this action.',
    'error.not_found': 'The requested resource was not found.',
    'error.validation': 'Please check your input and try again.',
    'error.insufficient_balance': 'Insufficient RC balance.',
    'error.task_not_available': 'This task is no longer available.',
    'error.already_completed': 'You have already completed this task.'
  },
  
  hi: {
    // Navigation
    'nav.home': 'होम',
    'nav.leaderboard': 'लीडरबोर्ड',
    'nav.community': 'समुदाय',
    'nav.achievements': 'उपलब्धियां',
    'nav.redeem': 'रिडीम',
    'nav.brand_portal': 'ब्रांड पोर्टल',
    'nav.admin': 'एडमिन पैनल',
    
    // Home Page
    'home.welcome': 'SpinNRewards में आपका स्वागत है',
    'home.balance': 'आपका RC बैलेंस',
    'home.daily_checkin': 'दैनिक चेक-इन',
    'home.spin_wheel': 'स्पिन व्हील',
    'home.available_tasks': 'उपलब्ध कार्य',
    'home.recent_activity': 'हाल की गतिविधि',
    
    // Leaderboard
    'leaderboard.title': 'लीडरबोर्ड',
    'leaderboard.description': 'अन्य उपयोगकर्ताओं के साथ प्रतिस्पर्धा करें और रैंकिंग में ऊपर चढ़ें',
    'leaderboard.all_time': 'सर्वकालिक',
    'leaderboard.weekly': 'इस सप्ताह',
    'leaderboard.referrals': 'रेफरल',
    'leaderboard.streaks': 'स्ट्रीक',
    'leaderboard.current_rank': 'आपकी वर्तमान रैंक',
    'leaderboard.top_earners': 'टॉप अर्नर',
    'leaderboard.monthly_contest': 'मासिक रेफरल प्रतियोगिता',
    
    // Community
    'community.title': 'समुदाय',
    'community.description': 'टिप्स साझा करें, उपलब्धियों का जश्न मनाएं, और अन्य उपयोगकर्ताओं से जुड़ें',
    'community.new_post': 'नई पोस्ट',
    'community.create_post': 'नई पोस्ट बनाएं',
    'community.post_title': 'शीर्षक',
    'community.post_content': 'सामग्री',
    'community.post_type': 'पोस्ट प्रकार',
    'community.post_type_tip': '💡 टिप',
    'community.post_type_achievement': '🏆 उपलब्धि',
    'community.post_type_question': '❓ प्रश्न',
    'community.post_type_celebration': '🎉 उत्सव',
    'community.reply': 'उत्तर',
    'community.like': 'पसंद',
    'community.share': 'साझा करें',
    
    // Achievements
    'achievements.title': 'उपलब्धियां',
    'achievements.description': 'चुनौतियों को पूरा करें और अपनी प्रगति के लिए पुरस्कार अर्जित करें',
    'achievements.progress': 'प्रगति',
    'achievements.unlocked': 'अनलॉक किया गया',
    'achievements.reward': 'पुरस्कार',
    'achievements.almost_there': 'लगभग पहुंच गए!',
    'achievements.close_to_unlocking': 'आप जिन उपलब्धियों को अनलॉक करने के करीब हैं',
    
    // Tasks
    'tasks.title': 'कार्य',
    'tasks.complete': 'पूरा करें',
    'tasks.completed': 'पूर्ण',
    'tasks.verify': 'सत्यापित करें',
    'tasks.sponsored': 'प्रायोजित कार्य',
    'tasks.difficulty_easy': 'आसान',
    'tasks.difficulty_medium': 'मध्यम',
    'tasks.difficulty_hard': 'कठिन',
    
    // Redemption
    'redeem.title': 'पुरस्कार रिडीम करें',
    'redeem.balance': 'उपलब्ध बैलेंस',
    'redeem.mobile_recharge': 'मोबाइल रिचार्ज',
    'redeem.gift_cards': 'गिफ्ट कार्ड',
    'redeem.cryptocurrency': 'क्रिप्टोकरेंसी',
    'redeem.minimum_amount': 'न्यूनतम',
    'redeem.processing_time': 'प्रसंस्करण समय',
    
    // Common
    'common.loading': 'लोड हो रहा है...',
    'common.error': 'त्रुटि',
    'common.success': 'सफलता',
    'common.cancel': 'रद्द करें',
    'common.submit': 'जमा करें',
    'common.save': 'सेव करें',
    'common.delete': 'हटाएं',
    'common.edit': 'संपादित करें',
    'common.view': 'देखें',
    'common.close': 'बंद करें',
    'common.confirm': 'पुष्टि करें',
    'common.back': 'वापस',
    'common.next': 'अगला',
    'common.previous': 'पिछला',
    'common.search': 'खोजें',
    'common.filter': 'फ़िल्टर',
    'common.sort': 'क्रमबद्ध करें',
    'common.total': 'कुल',
    'common.available': 'उपलब्ध',
    'common.completed': 'पूर्ण',
    'common.pending': 'लंबित',
    'common.active': 'सक्रिय',
    'common.inactive': 'निष्क्रिय',
    
    // Currency
    'currency.rc': 'RC',
    'currency.inr': '₹',
    'currency.usd': '$',
    
    // Time
    'time.seconds': 'सेकंड',
    'time.minutes': 'मिनट',
    'time.hours': 'घंटे',
    'time.days': 'दिन',
    'time.weeks': 'सप्ताह',
    'time.months': 'महीने',
    'time.years': 'वर्ष',
    
    // Notifications
    'notification.task_completed': 'कार्य सफलतापूर्वक पूरा हुआ!',
    'notification.reward_earned': 'आपने {amount} RC अर्जित किया!',
    'notification.daily_checkin': 'दैनिक चेक-इन पूरा हुआ!',
    'notification.spin_completed': 'स्पिन व्हील पूरा हुआ!',
    'notification.achievement_unlocked': 'उपलब्धि अनलॉक हुई!',
    'notification.post_created': 'पोस्ट सफलतापूर्वक बनाई गई!',
    'notification.reply_posted': 'उत्तर पोस्ट किया गया!',
    
    // Errors
    'error.generic': 'कुछ गलत हुआ। कृपया पुनः प्रयास करें।',
    'error.network': 'नेटवर्क त्रुटि। कृपया अपना कनेक्शन जांचें।',
    'error.unauthorized': 'आप इस कार्य को करने के लिए अधिकृत नहीं हैं।',
    'error.not_found': 'अनुरोधित संसाधन नहीं मिला।',
    'error.validation': 'कृपया अपना इनपुट जांचें और पुनः प्रयास करें।',
    'error.insufficient_balance': 'अपर्याप्त RC बैलेंस।',
    'error.task_not_available': 'यह कार्य अब उपलब्ध नहीं है।',
    'error.already_completed': 'आपने पहले ही यह कार्य पूरा कर लिया है।'
  }
};

// Currency conversion rates (to INR)
const CURRENCY_RATES: Record<string, { code: string; symbol: string; rate: number }> = {
  'IN': { code: 'INR', symbol: '₹', rate: 1.0 },
  'US': { code: 'USD', symbol: '$', rate: 0.012 },
  'GB': { code: 'GBP', symbol: '£', rate: 0.0095 },
  'AU': { code: 'AUD', symbol: 'A$', rate: 0.018 },
  'CA': { code: 'CAD', symbol: 'C$', rate: 0.016 },
  'SG': { code: 'SGD', symbol: 'S$', rate: 0.016 },
  'default': { code: 'USD', symbol: '$', rate: 0.012 }
};

export class LocalizationService {
  private currentLanguage: SupportedLanguage = 'en';
  private currentCurrency: { code: string; symbol: string; rate: number } = CURRENCY_RATES['default'];

  // Set user language preference
  setLanguage(language: string): void {
    if (SUPPORTED_LANGUAGES.includes(language as SupportedLanguage)) {
      this.currentLanguage = language as SupportedLanguage;
    }
  }

  // Set user currency based on location
  setCurrencyByCountry(countryCode: string): void {
    this.currentCurrency = CURRENCY_RATES[countryCode] || CURRENCY_RATES['default'];
  }

  // Get translated text
  translate(key: string, variables: Record<string, string | number> = {}): string {
    const translations = TRANSLATIONS[this.currentLanguage];
    let text = translations[key] || key;
    
    // Replace variables in text
    Object.entries(variables).forEach(([variable, value]) => {
      text = text.replace(`{${variable}}`, value.toString());
    });
    
    return text;
  }

  // Alias for translate
  t(key: string, variables: Record<string, string | number> = {}): string {
    return this.translate(key, variables);
  }

  // Convert RC to local currency
  convertRCToCurrency(rcAmount: number): { amount: number; symbol: string; code: string } {
    const inrValue = rcAmount / 100; // 100 RC = 1 INR
    const localAmount = inrValue * this.currentCurrency.rate;
    
    return {
      amount: Math.round(localAmount * 100) / 100, // Round to 2 decimal places
      symbol: this.currentCurrency.symbol,
      code: this.currentCurrency.code
    };
  }

  // Convert currency to RC
  convertCurrencyToRC(currencyAmount: number): number {
    const inrValue = currencyAmount / this.currentCurrency.rate;
    return Math.round(inrValue * 100); // Convert to RC
  }

  // Format currency amount
  formatCurrency(amount: number, showCode: boolean = false): string {
    const formatted = new Intl.NumberFormat(this.getLocale(), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
    
    const result = `${this.currentCurrency.symbol}${formatted}`;
    return showCode ? `${result} ${this.currentCurrency.code}` : result;
  }

  // Format RC amount
  formatRC(amount: number): string {
    const formatted = new Intl.NumberFormat(this.getLocale()).format(amount);
    return `${formatted} RC`;
  }

  // Format date according to locale
  formatDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat(this.getLocale(), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(dateObj);
  }

  // Format relative time (e.g., "2 hours ago")
  formatRelativeTime(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diff = now.getTime() - dateObj.getTime();
    
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (minutes < 60) {
      return this.translate('time.minutes_ago', { count: minutes });
    } else if (hours < 24) {
      return this.translate('time.hours_ago', { count: hours });
    } else {
      return this.translate('time.days_ago', { count: days });
    }
  }

  // Get current language
  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  // Get current currency info
  getCurrentCurrency(): { code: string; symbol: string; rate: number } {
    return this.currentCurrency;
  }

  // Get locale string for Intl APIs
  private getLocale(): string {
    return this.currentLanguage === 'hi' ? 'hi-IN' : 'en-US';
  }

  // Detect user language from browser
  detectLanguageFromBrowser(): SupportedLanguage {
    if (typeof window !== 'undefined') {
      const browserLang = window.navigator.language || 'en';
      
      if (browserLang.startsWith('hi')) {
        return 'hi';
      }
    }
    
    return 'en';
  }

  // Detect user location for currency (mock implementation)
  async detectLocationForCurrency(): Promise<string> {
    try {
      // In a real implementation, this would use IP geolocation
      // For demo, we'll return India as default
      return 'IN';
    } catch (error) {
      console.error('Error detecting location:', error);
      return 'IN'; // Default to India
    }
  }

  // Get localization data for frontend
  getLocalizationData(): LocalizationData {
    return {
      translations: TRANSLATIONS[this.currentLanguage],
      currency: this.currentCurrency,
      dateFormat: this.currentLanguage === 'hi' ? 'DD/MM/YYYY' : 'MM/DD/YYYY',
      numberFormat: {
        decimal: this.currentLanguage === 'hi' ? '.' : '.',
        thousand: this.currentLanguage === 'hi' ? ',' : ','
      }
    };
  }

  // Initialize localization service
  async initialize(userLanguage?: string, userCountry?: string): Promise<void> {
    // Set language
    if (userLanguage) {
      this.setLanguage(userLanguage);
    } else {
      this.setLanguage(this.detectLanguageFromBrowser());
    }
    
    // Set currency
    if (userCountry) {
      this.setCurrencyByCountry(userCountry);
    } else {
      const detectedCountry = await this.detectLocationForCurrency();
      this.setCurrencyByCountry(detectedCountry);
    }
  }
}

export const localizationService = new LocalizationService();