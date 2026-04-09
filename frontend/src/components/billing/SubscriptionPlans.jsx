import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useUser } from '../../context/userContext';
import { API_PATHS } from '../../utils/apiPaths';
import toast from 'react-hot-toast';
import {
  CheckCircle,
  Crown,
  Zap,
  Shield,
  Headphones,
  Star,
  ArrowRight
} from 'lucide-react';

const SubscriptionPlans = ({ onClose }) => {
  const { user } = useUser();
  const [selectedPlan, setSelectedPlan] = useState('lifetime');
  const [paymentProvider, setPaymentProvider] = useState('razorpay');
  const [loading, setLoading] = useState(false);

  const plans = {
    monthly: {
      stripe: { price: '$9.99', amount: 999, currency: 'USD' },
      razorpay: { price: '₹799', amount: 79900, currency: 'INR' }
    },
    yearly: {
      stripe: { price: '$99.99', amount: 9999, currency: 'USD', save: '$19.89' },
      razorpay: { price: '₹7,999', amount: 799900, currency: 'INR', save: '₹1,589' }
    },
    lifetime: {
      stripe: { price: '$29', amount: 2900, currency: 'USD', save: 'Best Value!' },
      razorpay: { price: '₹2,290', amount: 229000, currency: 'INR', save: 'Best Value!' }
    }
  };

  const features = [
    { icon: <Crown className="h-5 w-5" />, text: "Unlimited Resumes" },
    { icon: <Star className="h-5 w-5" />, text: "Premium Templates" },
    { icon: <Zap className="h-5 w-5" />, text: "Advanced AI Features" },
    { icon: <Shield className="h-5 w-5" />, text: "Export in Multiple Formats" },
    { icon: <Headphones className="h-5 w-5" />, text: "Priority Support" },
  ];

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const endpoint = paymentProvider === 'stripe' 
        ? API_PATHS.BILLING.STRIPE_CHECKOUT
        : API_PATHS.BILLING.RAZORPAY_CHECKOUT;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'x-auth-token': user.token,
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
          // Redirect to Stripe Checkout
          window.location.href = data.url;
        } else {
          // Handle Razorpay checkout
          handleRazorpayCheckout(data);
        }
      } else {
        console.error('Payment error:', data);
        
        // If Stripe fails and suggests Razorpay, automatically switch
        if (data.suggestedProvider === 'razorpay' && paymentProvider === 'stripe') {
          toast.error('Stripe payment unavailable. Switching to Razorpay...');
          setPaymentProvider('razorpay');
          return; // Don't show additional error
        }
        
        toast.error(data.message || 'Failed to create subscription');
        
        // Show additional details if available
        if (data.details) {
          console.log('Payment error details:', data.details);
        }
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
      name: 'AI Resume Builder',
      description: selectedPlan === 'lifetime' ? 'Lifetime Plan - Unlimited Resumes' : `Premium ${selectedPlan} subscription`,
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

    // Handle lifetime payments differently
    if (selectedPlan === 'lifetime') {
      options.order_id = data.orderId;
      options.amount = data.amount;
      options.currency = data.currency;
      options.handler = async function(response) {
        try {
          // Verify payment on the server
          const verifyResponse = await fetch(API_PATHS.BILLING.RAZORPAY_VERIFY, {
            method: 'POST',
            headers: {
              'x-auth-token': user.token,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planType: 'lifetime'
            })
          });

          if (verifyResponse.ok) {
            const verifyData = await verifyResponse.json();
            
            // Update user context with new plan information
            if (user.updateUser) {
              user.updateUser({
                ...user,
                plan: 'lifetime',
                isPremium: true,
                premiumSince: new Date().toISOString()
              });
            }
            
            toast.success('🎉 Lifetime plan activated successfully! You can now create unlimited resumes!');
            
            // Close the modal if it exists
            if (onClose) onClose();
            
            // Redirect to success page or dashboard
            setTimeout(() => {
              window.location.href = '/billing/success';
            }, 1500);
          } else {
            const errorData = await verifyResponse.json();
            toast.error(`Payment verification failed: ${errorData.message || 'Unknown error'}`);
            window.location.href = '/billing/cancel';
          }
        } catch (error) {
          console.error('Payment verification error:', error);
          toast.error('Payment verification failed');
          window.location.href = '/billing/cancel';
        }
      };
    } else {
      // Handle subscription payments
      options.subscription_id = data.subscriptionId;
      options.handler = function(response) {
        toast.success('Subscription activated successfully!');
        window.location.href = '/billing/success';
      };
    }

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  const currentPlan = plans[selectedPlan][paymentProvider];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Upgrade to Premium
        </h2>
        <p className="text-lg text-gray-600">
          Unlock unlimited resumes and premium features
        </p>
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200 inline-block">
          <p className="text-blue-800 font-medium">
            🎉 7-day free trial included with all plans
          </p>
        </div>
      </div>

      {/* Payment Provider Selection */}
      <div className="mb-6">
        <div className="flex justify-center space-x-4">
          <button
            onClick={() => setPaymentProvider('stripe')}
            className={`px-4 py-2 rounded-lg border transition-colors ${
              paymentProvider === 'stripe'
                ? 'bg-blue-500 text-white border-blue-500'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300'
            }`}
          >
            International ($)
          </button>
          <button
            onClick={() => setPaymentProvider('razorpay')}
            className={`px-4 py-2 rounded-lg border transition-colors ${
              paymentProvider === 'razorpay'
                ? 'bg-blue-500 text-white border-blue-500'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300'
            }`}
          >
            India (₹)
          </button>
        </div>
      </div>

      {/* Plan Toggle */}
      <div className="flex justify-center mb-8">
        <div className="bg-gray-100 p-1 rounded-lg flex">
          <button
            onClick={() => setSelectedPlan('monthly')}
            className={`px-4 py-2 rounded-md transition-all text-sm ${
              selectedPlan === 'monthly'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setSelectedPlan('yearly')}
            className={`px-4 py-2 rounded-md transition-all relative text-sm ${
              selectedPlan === 'yearly'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Annual
            <Badge variant="success" className="absolute -top-2 -right-2 text-xs">
              Save {plans.yearly[paymentProvider].save}
            </Badge>
          </button>
          <button
            onClick={() => setSelectedPlan('lifetime')}
            className={`px-4 py-2 rounded-md transition-all relative text-sm ${
              selectedPlan === 'lifetime'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Lifetime
            <Badge className="absolute -top-2 -right-2 text-xs bg-gradient-to-r from-purple-600 to-blue-600 text-white">
              🔥 HOT
            </Badge>
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Free Plan */}
        <Card className="border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Free Plan</span>
              <Badge variant="secondary">Current</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <span className="text-3xl font-bold">$0</span>
              <span className="text-gray-600">/month</span>
            </div>
            
            <ul className="space-y-3 mb-6">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">3 Free Resumes</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">Basic Templates</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">AI Assistance</span>
              </li>
            </ul>
            
            <Button variant="outline" className="w-full" disabled>
              Current Plan
            </Button>
          </CardContent>
        </Card>

        {/* Premium Plan */}
        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50 relative">
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
            <Badge className="bg-gradient-to-r from-purple-600 to-blue-600 text-white">
              Most Popular
            </Badge>
          </div>
          
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-700">
              <Crown className="h-5 w-5" />
              Premium Plan
            </CardTitle>
          </CardHeader>
          
          <CardContent>
            <div className="mb-6">
              <span className="text-3xl font-bold text-purple-700">
                {currentPlan.price}
              </span>
              {selectedPlan !== 'lifetime' && (
                <span className="text-gray-600">
                  /{selectedPlan === 'monthly' ? 'month' : 'year'}
                </span>
              )}
              {selectedPlan === 'lifetime' && (
                <div className="text-sm text-green-600 font-medium">
                  One-time payment • {currentPlan.save}
                </div>
              )}
              {selectedPlan === 'yearly' && (
                <div className="text-sm text-green-600 font-medium">
                  Save {currentPlan.save} annually
                </div>
              )}
            </div>
            
            <ul className="space-y-3 mb-6">
              {features.map((feature, index) => (
                <li key={index} className="flex items-center gap-2">
                  <div className="text-purple-500">{feature.icon}</div>
                  <span className="text-sm">{feature.text}</span>
                </li>
              ))}
            </ul>
            
            <Button 
              onClick={handleSubscribe}
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {loading ? (
                'Processing...'
              ) : (
                <>
                  {selectedPlan === 'lifetime' ? 'Get Lifetime Access' : 'Start Free Trial'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
            
            <p className="text-xs text-gray-500 text-center mt-3">
              {selectedPlan === 'lifetime' 
                ? 'One-time payment • Lifetime access • No recurring fees'
                : `7-day free trial, then ${currentPlan.price}/${selectedPlan === 'monthly' ? 'month' : 'year'}`
              }
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Features Comparison */}
      <div className="mt-12">
        <h3 className="text-xl font-semibold text-center mb-6">
          Why Choose Premium?
        </h3>
        
        <div className="grid md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Crown className="h-6 w-6 text-purple-600" />
            </div>
            <h4 className="font-medium mb-2">Unlimited Everything</h4>
            <p className="text-sm text-gray-600">
              Create unlimited resumes with no restrictions
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Zap className="h-6 w-6 text-blue-600" />
            </div>
            <h4 className="font-medium mb-2">Advanced AI</h4>
            <p className="text-sm text-gray-600">
              Get smarter suggestions and better optimization
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Shield className="h-6 w-6 text-green-600" />
            </div>
            <h4 className="font-medium mb-2">Premium Support</h4>
            <p className="text-sm text-gray-600">
              Get priority support and exclusive features
            </p>
          </div>
        </div>
      </div>

      {onClose && (
        <div className="text-center mt-8">
          <Button variant="ghost" onClick={onClose}>
            Maybe Later
          </Button>
        </div>
      )}
    </div>
  );
};

export default SubscriptionPlans;