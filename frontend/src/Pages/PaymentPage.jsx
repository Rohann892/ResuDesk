import React, { useState, useEffect } from 'react';
import { useUser } from '../context/userContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Check, Crown, ArrowLeft, CreditCard, Shield, Zap } from 'lucide-react';
import axiosInstance from '../utils/axiosInstance';
import { API_PATHS } from '../utils/apiPaths';
import toast from 'react-hot-toast';
import { showSuccessToast, showErrorToast } from '../components/NotificationSystem';

const PaymentPage = () => {
  const { user, resumeCount, fetchResumeCount } = useUser();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('lifetime');

  useEffect(() => {
    if (user) {
      fetchResumeCount();
    }
  }, [user]);

  // If user already has premium access, redirect to dashboard
  useEffect(() => {
    if (user && (user.plan === 'lifetime' || user.isPremium)) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handlePayment = async (provider) => {
    if (!user) {
      showErrorToast('Please login to continue');
      navigate('/login');
      return;
    }

    setLoading(true);
    try {
      if (provider === 'razorpay') {
        await handleRazorpayPayment();
      } else if (provider === 'stripe') {
        await handleStripePayment();
      }
    } catch (error) {
      console.error('Payment error:', error);
      showErrorToast('Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRazorpayPayment = async () => {
    try {
      // Create order
      const response = await axiosInstance.post(API_PATHS.BILLING.RAZORPAY_CHECKOUT, {
        planType: 'lifetime'
      });

      const { orderId, amount, currency, key, userEmail, userName } = response.data;

      // Initialize Razorpay
      const options = {
        key,
        amount,
        currency,
        name: 'AI Resume Builder',
        description: 'Lifetime Plan - Unlimited Resumes',
        order_id: orderId,
        prefill: {
          name: userName,
          email: userEmail,
        },
        theme: {
          color: '#3B82F6',
        },
        handler: async (response) => {
          try {
            // Verify payment
            const verifyResponse = await axiosInstance.post(API_PATHS.BILLING.RAZORPAY_VERIFY, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planType: 'lifetime'
            });

            showSuccessToast('Payment successful! Lifetime plan activated.');
            navigate('/billing/success');
          } catch (error) {
            console.error('Payment verification failed:', error);
            showErrorToast('Payment verification failed');
            navigate('/billing/cancel');
          }
        },
        modal: {
          ondismiss: () => {
            showErrorToast('Payment cancelled');
          }
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Razorpay payment error:', error);
      throw error;
    }
  };

  const handleStripePayment = async () => {
    try {
      const response = await axiosInstance.post(API_PATHS.BILLING.STRIPE_CHECKOUT, {
        planType: 'lifetime',
        successUrl: `${window.location.origin}/billing/success`,
        cancelUrl: `${window.location.origin}/billing/cancel`
      });

      // Redirect to Stripe checkout
      window.location.href = response.data.url;
    } catch (error) {
      console.error('Stripe payment error:', error);
      throw error;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Please Sign In
          </h2>
          <p className="text-gray-600 mb-6">
            You need to be signed in to purchase a plan.
          </p>
          <Button onClick={() => navigate('/login')}>
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                Upgrade to Lifetime
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            You've Reached Your Free Limit
          </h1>
          <p className="text-xl text-gray-600 mb-6">
            You've created {resumeCount}/3 free resumes. Upgrade to create unlimited resumes.
          </p>
          
          {/* Progress Bar */}
          <div className="max-w-md mx-auto bg-gray-200 rounded-full h-3 mb-8">
            <div 
              className="bg-red-500 h-3 rounded-full transition-all duration-300"
              style={{ width: `${(resumeCount / 3) * 100}%` }}
            />
          </div>

          <Badge variant="destructive" className="text-lg px-4 py-2 mb-4">
            Free Limit Reached: {resumeCount}/3 Resumes
          </Badge>
          
          <div className="flex justify-center gap-4">
            <Button
              onClick={() => navigate('/plans')}
              variant="outline"
              className="border-blue-500 text-blue-600 hover:bg-blue-50"
            >
              View All Plans & Benefits
            </Button>
          </div>
        </div>

        {/* Pricing Card */}
        <div className="max-w-md mx-auto">
          <Card className="relative overflow-hidden border-2 border-blue-500 shadow-xl">
            {/* Popular Badge */}
            <div className="absolute top-0 right-0 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-1 text-sm font-medium rounded-bl-lg">
              Best Value
            </div>

            <div className="p-8">
              <div className="text-center mb-6">
                <Crown className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                <h2 className="text-3xl font-bold text-gray-900">Lifetime Plan</h2>
                <p className="text-gray-600 mt-2">One-time payment, unlimited access</p>
              </div>

              {/* Price */}
              <div className="text-center mb-8">
                <div className="text-5xl font-bold text-gray-900">$29</div>
                <div className="text-gray-600">One-time payment</div>
                <div className="text-sm text-green-600 font-medium mt-2">
                  🎉 Limited time offer!
                </div>
              </div>

              {/* Features */}
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Create unlimited resumes</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Access to all premium templates</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">AI-powered resume optimization</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">ATS score checker</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">PDF export & sharing</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Priority customer support</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Lifetime access - no recurring fees</span>
                </div>
              </div>

              {/* Payment Buttons */}
              <div className="space-y-3">
                <Button
                  onClick={() => handlePayment('razorpay')}
                  disabled={loading}
                  className="w-full bg-[#3395ff] hover:bg-[#2b7ce8] text-white font-medium py-3 text-lg"
                  size="lg"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Pay with Razorpay ₹2,290
                    </div>
                  )}
                </Button>

                <div className="text-center text-sm text-gray-500">
                  or
                </div>

                <Button
                  onClick={() => handlePayment('stripe')}
                  disabled={loading}
                  variant="outline"
                  className="w-full border-2 border-gray-300 hover:border-gray-400 font-medium py-3 text-lg"
                  size="lg"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Pay with Stripe $29
                    </div>
                  )}
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Shield className="h-4 w-4" />
                    <span>Secure Payment</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Zap className="h-4 w-4" />
                    <span>Instant Activation</span>
                  </div>
                </div>
                <div className="text-center text-xs text-gray-500 mt-2">
                  Your payment is protected by industry-standard encryption
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* FAQ Section */}
        <div className="mt-16 max-w-2xl mx-auto">
          <h3 className="text-2xl font-bold text-center text-gray-900 mb-8">
            Frequently Asked Questions
          </h3>
          
          <div className="space-y-6">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">
                What happens after I purchase the lifetime plan?
              </h4>
              <p className="text-gray-600">
                Your account will be immediately upgraded to lifetime access. You'll be able to create unlimited resumes and access all premium features forever.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">
                Is this really a one-time payment?
              </h4>
              <p className="text-gray-600">
                Yes! You pay once and get lifetime access. No recurring charges, no hidden fees.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">
                Is my payment secure?
              </h4>
              <p className="text-gray-600">
                Absolutely. We use Razorpay and Stripe, industry-leading payment processors with bank-grade security.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;