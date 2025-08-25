import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { getTelegramWebApp, getTelegramUser, initTelegramWebApp } from "@/lib/telegram";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  CreditCard, 
  Smartphone, 
  Gift, 
  Gamepad2,
  ExternalLink,
  Coins,
  AlertCircle,
  CheckCircle,
  ArrowLeft 
} from "lucide-react";

interface RedeemPageProps {
  userId?: string;
}

interface User {
  id: string;
  telegramId: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  coins: number;
  level: number;
  referralCode: string;
}

interface UserBalance {
  balance: number;
  userId: string;
  username: string;
}

interface CurrencyInfo {
  code: string;
  symbol: string;
  rate: number;
}

interface RedemptionOption {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  minAmount: number;
  minCoins: number;
  exchangeRate: string;
  formUrl: string;
  available: boolean;
  comingSoon?: boolean;
}

// Currency conversion rates (base: INR)
const CURRENCY_RATES: { [key: string]: CurrencyInfo } = {
  'IN': { code: 'INR', symbol: '₹', rate: 1 },
  'US': { code: 'USD', symbol: '$', rate: 0.012 },
  'GB': { code: 'GBP', symbol: '£', rate: 0.0095 },
  'AU': { code: 'AUD', symbol: 'A$', rate: 0.018 },
  'CA': { code: 'CAD', symbol: 'C$', rate: 0.016 },
  'SG': { code: 'SGD', symbol: 'S$', rate: 0.016 },
  'default': { code: 'USD', symbol: '$', rate: 0.012 }
};

export default function RedeemPage({ userId }: RedeemPageProps) {
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [currency, setCurrency] = useState<CurrencyInfo>(CURRENCY_RATES.default);
  const [user, setUser] = useState<User | null>(null);

  // Initialize Telegram WebApp and authenticate user
  useEffect(() => {
    try {
      // Initialize Telegram WebApp
      initTelegramWebApp();
      
      const webApp = getTelegramWebApp();
      const telegramUser = getTelegramUser();
      
      if (webApp && telegramUser) {
        // Authenticate with backend
        fetch('/api/auth/telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            telegramId: telegramUser.id.toString(),
            firstName: telegramUser.first_name,
            lastName: telegramUser.last_name,
            username: telegramUser.username
          })
        })
        .then(res => res.json())
        .then(data => {
          if (data.user) {
            setUser(data.user);
          }
        })
        .catch(console.error);
      }
    } catch (error) {
      console.error('Error initializing Telegram WebApp:', error);
      // Fallback: create a mock user for development
      setUser({
        id: 'dev-user',
        telegramId: '12345',
        username: 'dev_user',
        firstName: 'Dev',
        coins: 1000,
        level: 1,
        referralCode: 'DEV123'
      });
    }
  }, []);

  // Detect user location and set currency
  useEffect(() => {
    const detectCurrency = async () => {
      try {
        // Try to get location from browser API
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();
        const countryCode = data.country_code;
        
        setCurrency(CURRENCY_RATES[countryCode] || CURRENCY_RATES.default);
      } catch (error) {
        // Fallback to timezone detection
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (timezone.includes('Asia/Kolkata') || timezone.includes('Asia/Calcutta')) {
          setCurrency(CURRENCY_RATES.IN);
        } else {
          setCurrency(CURRENCY_RATES.default);
        }
      }
    };

    detectCurrency();
  }, []);

  // Use authenticated user ID
  const currentUserId = user?.id || userId;

  // Fetch user balance
  const { data: userBalance, isLoading } = useQuery<UserBalance>({
    queryKey: [`/api/user/${currentUserId}/balance`],
    enabled: !!currentUserId,
  });

  const redemptionOptions: RedemptionOption[] = [
    {
      id: 'mobile',
      title: 'Mobile/DTH Recharge',
      description: 'Instant mobile/DTH recharge for all operators',
      icon: <Smartphone className="w-6 h-6" />,
      minAmount: currency.code === 'INR' ? 200 : Math.ceil(200 * currency.rate),
      minCoins: 20000,
      exchangeRate: `100 RC = ${currency.symbol}${currency.rate.toFixed(2)} ${currency.code}`,
      formUrl: 'https://forms.gle/HgHXypj4S3k6nLb2A',
      available: currency.code === 'INR', // Only available in India

    },
    {
      id: 'gift_card',
      title: '🎁 Gift Cards (Shopping, Food, Entertainment)',
      description: 'Amazon, Flipkart, Swiggy, Zomato, JioHotstar, Netflix and more.',
      icon: <Gift className="w-6 h-6" />,
      minAmount: currency.code === 'INR' ? 150 : Math.ceil(150 * currency.rate),
      minCoins: 15000,
      exchangeRate: `100 RC = ${currency.symbol}${currency.rate.toFixed(2)} ${currency.code}`,
      formUrl: 'https://forms.gle/R3TtAbYrLcKzn15S6',
      available: true, // Available globally

    },
    {
      id: 'game_codes',
      title: '🎮 Game Codes/Game Gift Cards',
      description: 'Google Play, Steam, BGMI UC, PlayStation and more.',
      icon: <Gamepad2 className="w-6 h-6" />,
      minAmount: currency.code === 'INR' ? 200 : Math.ceil(200 * currency.rate),
      minCoins: 20000,
      exchangeRate: `100 RC = ${currency.symbol}${currency.rate.toFixed(2)} ${currency.code}`,
      formUrl: 'https://forms.gle/7S1N9LtGfBhSqzJT8',
      available: true, // Available globally

    }
  ];

  const handleRedemption = (option: RedemptionOption) => {
    if (!userBalance || userBalance.balance < option.minCoins) {
      return;
    }

    // Open Google Form in new tab with user data pre-filled
    // Google Forms pre-fill format: add ?usp=pp_url&entry.FIELD_ID=VALUE
    const formUrl = new URL(option.formUrl);
    
    // Add pre-fill parameters (you'll need to update these with actual Google Form entry IDs)
    // Example: formUrl.searchParams.append('entry.123456789', userId || ''); // User ID field
    // Example: formUrl.searchParams.append('entry.987654321', userBalance.balance.toString()); // RC Balance field
    
    // For now, we'll append as URL parameters for reference
    formUrl.searchParams.append('userId', currentUserId || '');
    formUrl.searchParams.append('username', user?.username || userBalance?.username || '');
    formUrl.searchParams.append('currentCoins', userBalance.balance.toString());
    formUrl.searchParams.append('method', option.id);
    
    window.open(formUrl.toString(), '_blank');
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 bg-white/5 rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-white/5 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-telegram-dark via-telegram to-telegram-light">
      {/* Navigation Header */}
      <header className="px-4 py-4">
        <div className="flex items-center space-x-4">
          <Link href="/">
            <Button 
              variant="ghost" 
              size="sm" 
              className="p-2 text-blue-300 hover:text-white hover:bg-white/10"
              data-testid="button-back-home"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white">Redeem Rewards</h1>
            <p className="text-sm text-blue-300">Convert your RC to real rewards</p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-6 space-y-6">
      {/* Balance Card */}
      <Card className="glass-card border-white/10">
        <CardHeader className="pb-4">
          <CardTitle className="text-white text-center">
            <Coins className="w-6 h-6 inline-block mr-2" />
            Your Balance
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <div className="text-4xl font-bold text-gold mb-2" data-testid="user-balance">
            {userBalance?.balance.toLocaleString() || 0} RC
          </div>
          <div className="text-black dark:text-blue-300">
            ≈ {currency.symbol}{(((userBalance?.balance || 0) / 100) * currency.rate).toFixed(2)} {currency.code}
          </div>
          <div className="text-sm text-black dark:text-blue-300 mt-2">
            Welcome, {userBalance?.username || 'User'}!
          </div>
        </CardContent>
      </Card>

      {/* Exchange Rate Info */}
      <Card className="glass-card border-white/10 bg-blue-900/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-center space-x-2 text-blue-300">
            <AlertCircle className="w-5 h-5" />
            <span className="font-semibold">Exchange Rate: 100 RC = {currency.symbol}1 {currency.code}</span>
          </div>
        </CardContent>
      </Card>



      {/* Redemption Options */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-white mb-4">Choose Redemption Method</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {redemptionOptions.map((option) => {
            const canAfford = (userBalance?.balance || 0) >= option.minCoins;
            const isDisabled = !option.available || !canAfford;

            return (
              <Card 
                key={option.id}
                className={`glass-card border-white/10 transition-all cursor-pointer hover:border-white/30 ${
                  isDisabled ? 'opacity-50' : 'hover:scale-105'
                } ${
                  selectedMethod === option.id ? 'border-gold' : ''
                }`}
                onClick={() => !isDisabled && setSelectedMethod(option.id)}
                data-testid={`redemption-option-${option.id}`}
              >
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center space-x-3 text-black dark:text-white">
                    <div className="text-gold">{option.icon}</div>
                    <div>
                      <div className="text-lg">{option.title}</div>
                      {option.comingSoon && (
                        <Badge variant="outline" className="ml-2">
                          Coming Soon
                        </Badge>
                      )}
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-black dark:text-blue-300 text-sm">{option.description}</p>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-black dark:text-gray-400">Minimum:</span>
                      <span className="text-black dark:text-white">{currency.symbol}{option.minAmount}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-black dark:text-gray-400">Required RC:</span>
                      <span className="text-black dark:text-white">{option.minCoins.toLocaleString()}</span>
                    </div>
                  </div>

                  <Separator className="bg-white/10" />

                  <div className="flex items-center justify-between">
                    {canAfford ? (
                      <div className="flex items-center text-green-400 text-sm">
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Eligible
                      </div>
                    ) : (
                      <div className="text-red-400 text-sm">
                        Need {(option.minCoins - (userBalance?.balance || 0)).toLocaleString()} more RC
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Redeem Button */}
      {selectedMethod && (
        <Card className="glass-card border-white/10 bg-green-900/20">
          <CardContent className="p-4">
            <div className="text-center space-y-4">
              <h3 className="text-lg font-semibold text-green-400">
                Ready to Redeem via {redemptionOptions.find(o => o.id === selectedMethod)?.title}?
              </h3>
              <p className="text-black dark:text-blue-300 text-sm">
                You'll be redirected to a Google Form to complete your redemption request.
                Our team will process it within 12-48 hours.
              </p>
              <Button
                onClick={() => {
                  const option = redemptionOptions.find(o => o.id === selectedMethod);
                  if (option) handleRedemption(option);
                }}
                className="bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white font-bold py-3 px-8 rounded-lg shadow-lg transform hover:scale-105 transition-all"
                data-testid="button-proceed-redemption"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Proceed to Redemption Form
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Processing Info */}
      <Card className="glass-card border-white/10 bg-gray-900/20">
        <CardContent className="p-4">
          <h3 className="font-semibold text-white mb-3">Processing Information</h3>
          <div className="space-y-2 text-sm text-black dark:text-blue-300">
            <div className="flex justify-between">
              <span>Mobile/UPI Recharge:</span>
              <span>12-24 hours</span>
            </div>
            <div className="flex justify-between">
              <span>Gift Cards:</span>
              <span>24-48 hours</span>
            </div>
            <div className="flex justify-between">
              <span>Game Codes:</span>
              <span>24-48 hours</span>
            </div>
          </div>
          <Separator className="bg-white/10 my-3" />
          <p className="text-xs text-gray-400">
            * All redemptions are processed manually to ensure security and accuracy.
            You'll receive updates via Telegram once processed.
          </p>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}