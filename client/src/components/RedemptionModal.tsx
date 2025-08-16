import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface RedemptionModalProps {
  userId?: string;
  userCoins: number;
  onClose: () => void;
}

interface RedemptionTier {
  id: string;
  title: string;
  icon: string;
  description: string;
  minAmount: number;
  minCoins: number;
  type: 'mobile' | 'gift_card' | 'crypto';
}

const redemptionTiers: RedemptionTier[] = [
  {
    id: 'mobile',
    title: 'Mobile Recharge',
    icon: '📱',
    description: '₹10 - ₹500',
    minAmount: 10,
    minCoins: 1000, // ₹10 = 1000 RC
    type: 'mobile'
  },
  {
    id: 'gift_card',
    title: 'Gift Cards',
    icon: '🎮',
    description: 'Amazon, Flipkart, etc.',
    minAmount: 100,
    minCoins: 10000, // ₹100 = 10000 RC
    type: 'gift_card'
  },
  {
    id: 'crypto',
    title: 'Cryptocurrency',
    icon: '₿',
    description: 'BTC, ETH, USDT',
    minAmount: 1200,
    minCoins: 120000, // ₹1200 = 120000 RC
    type: 'crypto'
  }
];

export default function RedemptionModal({ userId, userCoins, onClose }: RedemptionModalProps) {
  const { toast } = useToast();
  const [selectedTier, setSelectedTier] = useState<RedemptionTier | null>(null);
  const [amount, setAmount] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [giftCardType, setGiftCardType] = useState('');
  const [cryptoWallet, setCryptoWallet] = useState('');
  const [cryptoType, setCryptoType] = useState('');

  // Fetch user redemption history
  const { data: redemptionsData } = useQuery({
    queryKey: ['/api/user', userId, 'redemptions'],
    enabled: !!userId,
  });

  // Redemption mutation
  const redeemMutation = useMutation({
    mutationFn: (data: {
      userId: string;
      type: string;
      amount: number;
      details: any;
    }) => apiRequest('POST', '/api/redemptions', data),
    onSuccess: () => {
      toast({
        title: "Redemption Requested! 🎉",
        description: "Your request is being processed. You'll receive confirmation within 24-48 hours.",
      });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Redemption Failed",
        description: error.message || "Please check your details and try again",
        variant: "destructive",
      });
    }
  });

  const handleRedeem = () => {
    if (!selectedTier || !userId || !amount) return;

    const redeemAmount = parseFloat(amount);
    const requiredCoins = redeemAmount * 100; // 100 RC = ₹1

    if (redeemAmount < selectedTier.minAmount) {
      toast({
        title: "Minimum Amount Required",
        description: `Minimum redemption for ${selectedTier.title}: ₹${selectedTier.minAmount}`,
        variant: "destructive",
      });
      return;
    }

    if (requiredCoins > userCoins) {
      toast({
        title: "Insufficient Coins",
        description: `You need ${requiredCoins.toLocaleString()} RC but only have ${userCoins.toLocaleString()} RC`,
        variant: "destructive",
      });
      return;
    }

    let details: any = {};

    if (selectedTier.type === 'mobile') {
      if (!mobileNumber || mobileNumber.length !== 10) {
        toast({
          title: "Invalid Mobile Number",
          description: "Please enter a valid 10-digit mobile number",
          variant: "destructive",
        });
        return;
      }
      details.mobile = mobileNumber;
    } else if (selectedTier.type === 'gift_card') {
      if (!giftCardType) {
        toast({
          title: "Gift Card Type Required",
          description: "Please select a gift card type",
          variant: "destructive",
        });
        return;
      }
      details.giftCardType = giftCardType;
    } else if (selectedTier.type === 'crypto') {
      if (!cryptoWallet || !cryptoType) {
        toast({
          title: "Crypto Details Required",
          description: "Please provide wallet address and cryptocurrency type",
          variant: "destructive",
        });
        return;
      }
      details.cryptoWallet = cryptoWallet;
      details.cryptoType = cryptoType;
    }

    redeemMutation.mutate({
      userId,
      type: selectedTier.type,
      amount: redeemAmount,
      details
    });
  };

  const redemptions = redemptionsData?.redemptions || [];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div 
        className="glass-card rounded-xl p-6 max-w-sm w-full border border-white/10 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold" data-testid="redemption-title">🎁 Redeem Rewards</h3>
          <button 
            className="text-gray-400 hover:text-white"
            onClick={onClose}
            data-testid="button-close-modal"
          >
            ✕
          </button>
        </div>

        {!selectedTier ? (
          <>
            {/* Available Balance */}
            <Card className="bg-gradient-to-r from-telegram/20 to-telegram-light/20 border-telegram/50 mb-4">
              <CardContent className="p-3 text-center">
                <div className="text-sm text-blue-300">Available Balance</div>
                <div className="text-xl font-bold text-gold" data-testid="available-balance">
                  {userCoins.toLocaleString()} RC
                </div>
                <div className="text-xs text-gray-400">
                  ≈ ₹{(userCoins / 100).toFixed(2)}
                </div>
              </CardContent>
            </Card>

            {/* Redemption Options */}
            <div className="space-y-3">
              {redemptionTiers.map((tier) => {
                const canAfford = userCoins >= tier.minCoins;
                
                return (
                  <div 
                    key={tier.id}
                    className={`bg-white/5 rounded-lg p-4 border border-white/10 cursor-pointer transition-all ${
                      canAfford ? 'hover:bg-white/10' : 'opacity-50 cursor-not-allowed'
                    }`}
                    onClick={() => canAfford && setSelectedTier(tier)}
                    data-testid={`redemption-tier-${tier.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{tier.icon}</span>
                        <div>
                          <h4 className="font-semibold">{tier.title}</h4>
                          <p className="text-sm text-blue-300">{tier.description}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm text-gold">
                          {tier.minCoins.toLocaleString()}+ RC
                        </span>
                        {!canAfford && (
                          <div className="text-xs text-red-400">Insufficient coins</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Recent Redemptions */}
            {redemptions.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold mb-2 text-sm" data-testid="recent-redemptions-title">
                  📋 Recent Redemptions
                </h4>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {redemptions.slice(0, 3).map((redemption: any, index: number) => (
                    <div 
                      key={redemption.id}
                      className="text-xs bg-white/5 rounded p-2 flex justify-between"
                      data-testid={`recent-redemption-${index}`}
                    >
                      <span>₹{redemption.amount} - {redemption.type}</span>
                      <span className={`capitalize ${
                        redemption.status === 'completed' ? 'text-green-400' :
                        redemption.status === 'processing' ? 'text-yellow-400' :
                        'text-blue-400'
                      }`}>
                        {redemption.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Redemption Form */}
            <div className="space-y-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedTier(null)}
                className="mb-2"
                data-testid="button-back"
              >
                ← Back to Options
              </Button>

              <Card className="bg-white/5 border-white/10">
                <CardContent className="p-3">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="text-2xl">{selectedTier.icon}</span>
                    <div>
                      <h4 className="font-semibold" data-testid="selected-tier-title">{selectedTier.title}</h4>
                      <p className="text-sm text-blue-300">{selectedTier.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div>
                <Label htmlFor="amount" className="text-sm font-medium mb-2 block">
                  Amount (₹)
                </Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder={`Minimum ₹${selectedTier.minAmount}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="bg-white/10 border-white/20"
                  data-testid="input-amount"
                />
                {amount && (
                  <p className="text-xs text-gray-400 mt-1" data-testid="coins-required">
                    Required: {(parseFloat(amount) * 100).toLocaleString()} RC
                  </p>
                )}
              </div>

              {selectedTier.type === 'mobile' && (
                <div>
                  <Label htmlFor="mobile" className="text-sm font-medium mb-2 block">
                    Mobile Number
                  </Label>
                  <Input
                    id="mobile"
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="bg-white/10 border-white/20"
                    maxLength={10}
                    data-testid="input-mobile"
                  />
                </div>
              )}

              {selectedTier.type === 'gift_card' && (
                <div>
                  <Label htmlFor="giftcard" className="text-sm font-medium mb-2 block">
                    Gift Card Type
                  </Label>
                  <Select value={giftCardType} onValueChange={setGiftCardType}>
                    <SelectTrigger className="bg-white/10 border-white/20" data-testid="select-gift-card">
                      <SelectValue placeholder="Select gift card type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="amazon">Amazon</SelectItem>
                      <SelectItem value="flipkart">Flipkart</SelectItem>
                      <SelectItem value="myntra">Myntra</SelectItem>
                      <SelectItem value="zomato">Zomato</SelectItem>
                      <SelectItem value="swiggy">Swiggy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {selectedTier.type === 'crypto' && (
                <>
                  <div>
                    <Label htmlFor="cryptotype" className="text-sm font-medium mb-2 block">
                      Cryptocurrency Type
                    </Label>
                    <Select value={cryptoType} onValueChange={setCryptoType}>
                      <SelectTrigger className="bg-white/10 border-white/20" data-testid="select-crypto-type">
                        <SelectValue placeholder="Select cryptocurrency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BTC">Bitcoin (BTC)</SelectItem>
                        <SelectItem value="ETH">Ethereum (ETH)</SelectItem>
                        <SelectItem value="USDT">Tether (USDT)</SelectItem>
                        <SelectItem value="BNB">Binance Coin (BNB)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="wallet" className="text-sm font-medium mb-2 block">
                      Wallet Address
                    </Label>
                    <Input
                      id="wallet"
                      type="text"
                      placeholder="Your crypto wallet address"
                      value={cryptoWallet}
                      onChange={(e) => setCryptoWallet(e.target.value)}
                      className="bg-white/10 border-white/20"
                      data-testid="input-crypto-wallet"
                    />
                  </div>
                </>
              )}

              <Button
                className="w-full bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white font-bold py-3 rounded-lg"
                onClick={handleRedeem}
                disabled={redeemMutation.isPending || !amount}
                data-testid="button-submit-redemption"
              >
                {redeemMutation.isPending ? 'Processing...' : 'Submit Redemption'}
              </Button>
            </div>
          </>
        )}

        <p className="text-xs text-gray-400 mt-4 text-center" data-testid="processing-note">
          Redemption processed via Google Forms. Allow 24-48 hours for processing.
        </p>
      </div>
    </div>
  );
}
