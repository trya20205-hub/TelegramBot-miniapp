import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import SpinWheel from "@/components/SpinWheel";
import TaskList from "@/components/TaskList";
import ReferralSystem from "@/components/ReferralSystem";
import Leaderboard from "@/components/Leaderboard";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Settings, Brain } from "lucide-react";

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

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        ready: () => void;
        initDataUnsafe: {
          user?: TelegramUser;
          start_param?: string;
        };
        expand: () => void;
        MainButton: {
          text: string;
          show: () => void;
          hide: () => void;
          onClick: (callback: () => void) => void;
        };
      };
    };
  }
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<'spin' | 'tasks' | 'friends' | 'leaderboard'>('spin');
  const [user, setUser] = useState<User | null>(null);


  // Initialize Telegram WebApp
  useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();

      // Get user data from Telegram
      const telegramUser = tg.initDataUnsafe.user;
      const referralCode = tg.initDataUnsafe.start_param;

      if (telegramUser) {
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
    }
  }, []);

  // Fetch user data with better caching and less frequent refetching
  const { data: userData, refetch: refetchUser } = useQuery({
    queryKey: ['/api/user', user?.telegramId],
    enabled: !!user?.telegramId,
    staleTime: 5 * 60 * 1000, // 5 minutes stale time
    refetchInterval: false, // Don't auto-refetch
    refetchOnWindowFocus: false, // Don't refetch on focus
  });

  // Update user state when data changes
  useEffect(() => {
    if (userData && typeof userData === 'object' && 'user' in userData) {
      setUser((userData as any).user);
    }
  }, [userData]);

  const displayName = user?.firstName || user?.username || 'User';
  const userCoins = user?.coins || 0;
  const userLevel = user?.level || 1;

  const tabs = [
    { id: 'spin', label: 'Spin', icon: '🎯' },
    { id: 'tasks', label: 'Tasks', icon: '📋' },
    { id: 'friends', label: 'Friends', icon: '👥' },
    { id: 'leaderboard', label: 'Ranks', icon: '🏆' }
  ] as const;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-white/10">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-telegram to-telegram-light rounded-full flex items-center justify-center">
                <span className="text-white text-sm">💰</span>
              </div>
              <div>
                <h1 className="text-lg font-bold gradient-text" data-testid="app-title">RewardCoin</h1>
                <p className="text-xs text-blue-300" data-testid="app-subtitle">Spin & Earn Daily</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-semibold" data-testid="user-coins">{userCoins.toLocaleString()} RC</p>
                <p className="text-xs text-blue-300" data-testid="user-level">Level {userLevel}</p>
              </div>
              <Link href="/admin">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="p-2 text-blue-300 hover:text-white hover:bg-white/10"
                  data-testid="button-admin-access"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/ml-fraud-dashboard">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="p-2 text-purple-300 hover:text-white hover:bg-white/10"
                  data-testid="button-ml-fraud-access"
                  title="ML Fraud Detection"
                >
                  <Brain className="h-4 w-4" />
                </Button>
              </Link>
              <div className="w-10 h-10 bg-gradient-to-r from-telegram to-telegram-light rounded-full flex items-center justify-center border-2 border-telegram neon-glow" data-testid="user-avatar">
                <span className="text-white font-bold">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto">
        {/* Tab Navigation */}
        <nav className="px-4 py-3">
          <div className="flex space-x-1 bg-white/5 rounded-xl p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-all ${
                  activeTab === tab.id
                    ? 'bg-telegram text-white'
                    : 'text-blue-300 hover:bg-white/10'
                }`}
                onClick={() => setActiveTab(tab.id)}
                data-testid={`tab-${tab.id}`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </nav>

        {/* Tab Content */}
        <div className="px-4 pb-6">
          {activeTab === 'spin' && (
            <SpinWheel userId={user?.id} onCoinsUpdate={refetchUser} />
          )}
          
          {activeTab === 'tasks' && (
            <TaskList userId={user?.id} onCoinsUpdate={refetchUser} />
          )}
          
          {activeTab === 'friends' && (
            <ReferralSystem userId={user?.id} referralCode={user?.referralCode} />
          )}
          
          {activeTab === 'leaderboard' && (
            <Leaderboard userId={user?.id} />
          )}
        </div>

        {/* Redemption Button */}
        <div className="px-4 py-4">
          <Link href="/redeem" className="block">
            <Button
              className="w-full bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white font-bold py-4 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
              data-testid="button-redeem"
            >
              <span className="mr-2">🎁</span>
              Redeem Rewards
            </Button>
          </Link>
        </div>

        {/* Legal Disclaimer */}
        <div className="px-4 pb-4">
          <Card className="bg-yellow-900/20 border-yellow-600/50">
            <CardContent className="p-3">
              <p className="text-xs text-yellow-300 text-center" data-testid="legal-disclaimer">
                <span className="mr-1">ℹ️</span>
                No purchase necessary. Free spins provided daily. Game complies with applicable laws.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>


    </div>
  );
}
