import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

interface ReferralStats {
  total: number;
  verified: number;
  pending: number;
  totalEarnings: number;
}

interface Referral {
  id: string;
  status: 'pending' | 'verified' | 'rejected';
  reward: number;
  bonusSpins: number;
  createdAt: string;
  verifiedAt?: string;
}

interface ReferralSystemProps {
  userId?: string;
  referralCode?: string;
}

export default function ReferralSystem({ userId, referralCode }: ReferralSystemProps) {
  const { toast } = useToast();

  // Fetch referral data
  const { data: referralData } = useQuery({
    queryKey: ['/api/user', userId, 'referrals'],
    enabled: !!userId,
  });

  const stats: ReferralStats = referralData?.stats || {
    total: 0,
    verified: 0,
    pending: 0,
    totalEarnings: 0
  };

  const referrals: Referral[] = referralData?.referrals || [];

  const referralLink = referralCode 
    ? `https://t.me/RewardCoinBot?start=${referralCode}`
    : 'Loading...';

  const copyReferralLink = () => {
    if (referralCode) {
      navigator.clipboard.writeText(referralLink);
      toast({
        title: "Link Copied! 📋",
        description: "Share this link with your friends to earn rewards",
      });
    }
  };

  const shareOnTelegram = () => {
    if (referralCode) {
      const message = encodeURIComponent(
        `🎯 Join RewardCoin Bot and start earning! 
        
💰 Spin the wheel daily for rewards
🎁 Complete tasks for extra coins
💎 No investment required - completely free!

Join now: ${referralLink}`
      );
      window.open(`https://t.me/share/url?url=${referralLink}&text=${message}`, '_blank');
    }
  };

  return (
    <div className="space-y-4">
      {/* Referral Stats */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h3 className="font-semibold mb-3 text-center" data-testid="referral-stats-title">
            👥 Your Referral Network
          </h3>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-gold" data-testid="referral-total">
                {stats.total}
              </div>
              <div className="text-sm text-blue-300">Total Referrals</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-400" data-testid="referral-earnings">
                {stats.totalEarnings.toLocaleString()} RC
              </div>
              <div className="text-sm text-blue-300">Total Earnings</div>
            </div>
          </div>
          
          {stats.pending > 0 && (
            <div className="mt-3 p-2 bg-yellow-900/20 rounded-lg border border-yellow-600/50">
              <p className="text-xs text-yellow-300 text-center" data-testid="pending-referrals">
                {stats.pending} referrals pending verification (3-day waiting period)
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Referral Rewards Info */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h4 className="font-semibold mb-3" data-testid="referral-rewards-title">🎁 Referral Rewards</h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm">Each friend joins:</span>
              <span className="font-semibold text-gold" data-testid="referral-reward-amount">+1,500 RC</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Bonus spin reward:</span>
              <span className="font-semibold text-gold" data-testid="referral-bonus-spin">+1 Extra Spin</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Verification period:</span>
              <span className="text-xs text-gray-400" data-testid="referral-verification-period">3 days</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Referral Link */}
      <Card className="glass-card border-white/10">
        <CardContent className="p-4">
          <h4 className="font-semibold mb-3" data-testid="referral-link-title">📨 Your Referral Link</h4>
          <div className="flex space-x-2 mb-3">
            <Input
              type="text"
              value={referralLink}
              className="flex-1 bg-white/10 border-white/20 text-sm"
              readOnly
              data-testid="referral-link-input"
            />
            <Button
              size="sm"
              onClick={copyReferralLink}
              disabled={!referralCode}
              data-testid="button-copy-link"
            >
              📋
            </Button>
          </div>
          <Button
            className="w-full bg-gradient-to-r from-telegram to-telegram-light hover:from-telegram-dark hover:to-telegram text-white font-semibold py-3 rounded-lg transition-all"
            onClick={shareOnTelegram}
            disabled={!referralCode}
            data-testid="button-share-telegram"
          >
            <span className="mr-2">📤</span>Share on Telegram
          </Button>
        </CardContent>
      </Card>

      {/* Referral History */}
      {referrals.length > 0 && (
        <Card className="glass-card border-white/10">
          <CardContent className="p-4">
            <h4 className="font-semibold mb-3" data-testid="referral-history-title">📈 Recent Referrals</h4>
            <div className="space-y-2">
              {referrals.slice(0, 5).map((referral, index) => (
                <div 
                  key={referral.id}
                  className="flex justify-between items-center p-2 bg-white/5 rounded-lg"
                  data-testid={`referral-item-${index}`}
                >
                  <div>
                    <span className="text-sm font-medium">
                      {referral.status === 'verified' ? '✅' : '⏳'} Referral #{index + 1}
                    </span>
                    <div className="text-xs text-gray-400">
                      {new Date(referral.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-sm font-semibold ${
                      referral.status === 'verified' ? 'text-green-400' : 'text-yellow-400'
                    }`}>
                      {referral.status === 'verified' ? '+1,500 RC' : 'Pending'}
                    </div>
                    <div className="text-xs text-gray-400">
                      {referral.status === 'verified' ? 'Verified' : 'Waiting'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Anti-fraud Notice */}
      <Card className="bg-blue-900/20 border-blue-600/50">
        <CardContent className="p-3">
          <p className="text-xs text-blue-300 text-center" data-testid="antifraud-notice">
            <span className="mr-1">🔒</span>
            Anti-fraud protection: Max 3 accounts per IP, 2 per device. Violations result in account suspension.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
