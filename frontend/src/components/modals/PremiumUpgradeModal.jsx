import React, { useState } from 'react';
import { X, Crown, Check, Clock, Zap } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useUser } from '../../context/userContext';
import toast from 'react-hot-toast';

const PremiumUpgradeModal = ({ isOpen, onClose, triggerReason = 'limit' }) => {
  const { user } = useUser();
  const [paymentProvider, setPaymentProvider] = useState('stripe');
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const plans = {
    monthly: {
      stripe: { price: '$9.99', originalPrice: null },
      razorpay: { price: '₹799', originalPrice: null }
    },
    yearly: {
      stripe: { price: '$99.99', originalPrice: '$119.88', save: '$19.89' },
      razorpay: { price: '₹7,999', originalPrice: '₹9,588', save: '₹1,589' }
    }
  };

  const currentPlan = plans[selectedPlan][paymentProvider];

  const handleStartTrial = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/billing/start-trial', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        toast.success('7-day free trial started!');
        onClose();
        // Refresh the page or update user context
        window.location.reload();
      } else {
        const data = await response.json();
        toast.error(data.message || 'Failed to start trial');
      }
    } catch (error) {
      console.error('Error starting trial:', error);
      toast.error('Failed to start trial');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const endpoint = paymentProvider === 'stripe' 
        ? '/api/billing/stripe/checkout'
        : '/api/billing/razorpay/checkout';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          planType: selectedPlan,
          successUrl: `${window.location.origin}/billing/success`,
          cancelUrl: `${window.location.origin}/billing/cancel`
        })
      });

      const data = await response.json();

      if (response.ok) {
        if (paymentProvider === 'stripe') {
          window.location.href = data.url;
        } else {
          handleRazorpayCheckout(data);
        }
      } else {
        toast.error(data.message || 'Failed to create subscription');
      }
    } catch (error) {
      console.error('Error creating subscription:', error);
      toast.error('Failed to create subscription');
    } finally {
      setLoading(false);
    }
  };

  const handleRazorpayCheckout = (data) => {
    if (!window.Razorpay) {
      toast.error('Razorpay not loaded. Please refresh and try again.');
      return;
    }

    const options = {
      key: data.key,
      subscription_id: data.subscriptionId,
      name: 'AI Resume Builder',
      description: `Premium ${selectedPlan} subscription`,
      handler: function(response) {
        toast.success('Subscription activated successfully!');
        onClose();
        window.location.href = '/billing/success';
      },
      prefill: {
        name: user.name,
        email: user.email
      },
      theme: {
        color: '#7c3aed'
      },
      modal: {
        ondismiss: function() {
          setLoading(false);
        }
      }
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  const getTitleByReason = () => {
    switch (triggerReason) {
      case 'limit':
        return 'Upgrade to Create More Resumes';
      case 'template':
        return 'Unlock Premium Templates';
      case 'ai':
        return 'Access Advanced AI Features';
      default:
        return 'Upgrade to Premium';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="relative p-6 pb-4">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Crown className="w-8 h-8 text-white" />
            </div>
            
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {getTitleByReason()}
            </h2>
            
            <p className="text-gray-600">
              Start your 7-day free trial and unlock all premium features
            </p>
          </div>
        </div>

        {/* Payment Provider Toggle */}
        <div className="px-6 mb-4">
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setPaymentProvider('stripe')}
              className={`flex-1 py-2 px-3 text-sm rounded-md transition-colors ${
                paymentProvider === 'stripe'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600'
              }`}
            >
              International ($)
            </button>
            <button
              onClick={() => setPaymentProvider('razorpay')}
              className={`flex-1 py-2 px-3 text-sm rounded-md transition-colors ${
                paymentProvider === 'razorpay'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600'
              }`}
            >
              India (₹)
            </button>
          </div>
        </div>

        {/* Plan Selection */}
        <div className="px-6 mb-6">
          <div className="space-y-3">
            {/* Monthly Plan */}
            <div 
              className={`border rounded-lg p-4 cursor-pointer transition-all ${
                selectedPlan === 'monthly' 
                  ? 'border-purple-500 bg-purple-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setSelectedPlan('monthly')}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Monthly</span>
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedPlan === 'monthly' 
                        ? 'border-purple-500 bg-purple-500' 
                        : 'border-gray-300'
                    }`}>
                      {selectedPlan === 'monthly' && (
                        <div className="w-full h-full rounded-full bg-white scale-50"></div>
                      )}
                    </div>
                  </div>
                  <span className="text-sm text-gray-600">Best for trying out</span>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold">{plans.monthly[paymentProvider].price}</div>
                  <div className="text-sm text-gray-600">/month</div>
                </div>
              </div>
            </div>

            {/* Yearly Plan */}
            <div 
              className={`border rounded-lg p-4 cursor-pointer transition-all relative ${
                selectedPlan === 'yearly' 
                  ? 'border-purple-500 bg-purple-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setSelectedPlan('yearly')}
            >
              <Badge className="absolute -top-2 left-4 bg-green-500 text-white text-xs">
                Save {plans.yearly[paymentProvider].save}
              </Badge>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Annual</span>
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedPlan === 'yearly' 
                        ? 'border-purple-500 bg-purple-500' 
                        : 'border-gray-300'
                    }`}>
                      {selectedPlan === 'yearly' && (
                        <div className="w-full h-full rounded-full bg-white scale-50"></div>
                      )}
                    </div>
                  </div>
                  <span className="text-sm text-gray-600">Best value</span>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold">{plans.yearly[paymentProvider].price}</div>
                  <div className="text-sm text-gray-600">/year</div>
                  {plans.yearly[paymentProvider].originalPrice && (
                    <div className="text-xs text-gray-400 line-through">
                      {plans.yearly[paymentProvider].originalPrice}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="px-6 mb-6">
          <h3 className="font-medium mb-3">What you'll get:</h3>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-sm">Unlimited resume creation</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-sm">Premium templates</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span className="text-sm">Advanced AI features</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-sm">Priority support</span>
            </div>
          </div>
        </div>

        {/* Trial Banner */}
        <div className="px-6 mb-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-blue-600" />
              <span className="font-medium text-blue-900">7-Day Free Trial</span>
            </div>
            <p className="text-sm text-blue-800">
              Try all premium features free for 7 days. Cancel anytime.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-6 pb-6 space-y-3">
          <Button
            onClick={handleStartTrial}
            disabled={loading}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            {loading ? 'Starting...' : 'Start Free Trial'}
          </Button>
          
          <Button
            onClick={handleUpgrade}
            disabled={loading}
            variant="outline"
            className="w-full"
          >
            {loading ? 'Processing...' : `Subscribe ${currentPlan.price}/${selectedPlan === 'monthly' ? 'month' : 'year'}`}
          </Button>
          
          <Button
            onClick={onClose}
            variant="ghost"
            className="w-full"
          >
            Maybe Later
          </Button>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 text-center">
          <p className="text-xs text-gray-500">
            🔒 Secure payment • Cancel anytime • No hidden fees
          </p>
        </div>
      </div>
    </div>
  );
};

export default PremiumUpgradeModal;