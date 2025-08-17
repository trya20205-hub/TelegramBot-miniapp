import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import { 
  Home, 
  Trophy, 
  Users, 
  Target, 
  Building2, 
  BarChart3, 
  Shield, 
  Settings,
  MessageSquare,
  Gift
} from 'lucide-react';


interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

export default function Navigation() {
  const [location] = useLocation();

  const navigation: NavItem[] = [
    {
      href: '/',
      label: 'Home',
      icon: Home,
      description: 'Dashboard and daily activities'
    },
    {
      href: '/leaderboard',
      label: 'Leaderboard',
      icon: Trophy,
      description: 'Rankings and competitions'
    },
    {
      href: '/community',
      label: 'Community',
      icon: MessageSquare,
      description: 'Posts, tips, and discussions'
    },
    {
      href: '/achievements',
      label: 'Achievements',
      icon: Target,
      description: 'Progress and rewards'
    },
    {
      href: '/redeem',
      label: 'Redeem',
      icon: Gift,
      description: 'Exchange RC for rewards'
    },
    {
      href: '/brand-portal',
      label: 'Brand Portal',
      icon: Building2,
      description: 'Sponsored task marketplace'
    }
  ];

  const adminNavigation: NavItem[] = [
    {
      href: '/admin',
      label: 'Admin Panel',
      icon: Settings,
      description: 'Task management'
    },
    {
      href: '/analytics-dashboard',
      label: 'Analytics',
      icon: BarChart3,
      description: 'Platform insights'
    },
    {
      href: '/fraud-admin',
      label: 'Fraud Detection',
      icon: Shield,
      description: 'Security monitoring'
    }
  ];

  return (
    <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 h-screen overflow-y-auto">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">S</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-black dark:text-white">SpinNRewards</h1>
            <p className="text-sm text-gray-600 dark:text-gray-300">Earn & Redeem</p>
          </div>
        </div>

        <nav className="space-y-2">
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
            Main
          </div>
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  )}
                  data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                >
                  <Icon className="w-5 h-5" />
                  <div className="flex-1">
                    <div>{item.label}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {item.description}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}

          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 mt-6">
            Administration
          </div>
          {adminNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  )}
                  data-testid={`nav-admin-${item.label.toLowerCase().replace(' ', '-')}`}
                >
                  <Icon className="w-5 h-5" />
                  <div className="flex-1">
                    <div>{item.label}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {item.description}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User Stats Widget */}
        <div className="mt-4 p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg border">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-green-600" />
            <span className="text-sm font-medium text-black dark:text-white">Your Progress</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">RC Balance</span>
              <span className="font-semibold text-black dark:text-white">12,450</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">Rank</span>
              <span className="font-semibold text-black dark:text-white">#247</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">Streak</span>
              <span className="font-semibold text-black dark:text-white">12 days</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}