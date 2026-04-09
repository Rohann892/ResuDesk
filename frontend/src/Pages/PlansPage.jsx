import React, { useState } from 'react';
import { useUser } from '../context/userContext';
import { useDarkMode } from '../context/darkModeContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { 
  Check, 
  Crown, 
  CreditCard, 
  Shield, 
  Zap, 
  Star, 
  Users, 
  Clock, 
  Download,
  FileText,
  Sparkles,
  Target,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  ArrowLeft,
  Home
} from 'lucide-react';
import axiosInstance from '../utils/axiosInstance';
import { API_PATHS } from '../utils/apiPaths';
import { showSuccessToast, showErrorToast } from '../components/NotificationSystem';

const PlansPage = () => {
  const { user, resumeCount, fetchResumeCount } = useUser();
  const { isDarkMode } = useDarkMode();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('razorpay');

  React.useEffect(() => {
    if (user) {
      fetchResumeCount();
    }
  }, [user]);

  const handlePayment = async () => {
    if (!user) {
      showErrorToast('Please login to continue');
      navigate('/login');
      return;
    }

    // If user already has premium access, redirect
    if (user.plan === 'lifetime' || user.isPremium) {
      showSuccessToast('You already have lifetime access!');
      navigate('/dashboard');
      return;
    }

    setLoading(true);
    try {
      if (selectedProvider === 'razorpay') {
        await handleRazorpayPayment();
      } else {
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
      const response = await axiosInstance.post(API_PATHS.BILLING.RAZORPAY_CHECKOUT, {
        planType: 'lifetime'
      });

      const { orderId, amount, currency, key, userEmail, userName } = response.data;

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
            await axiosInstance.post(API_PATHS.BILLING.RAZORPAY_VERIFY, {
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

      window.location.href = response.data.url;
    } catch (error) {
      console.error('Stripe payment error:', error);
      throw error;
    }
  };

  const features = [
    {
      category: "Resume Creation",
      items: [
        "Create unlimited professional resumes",
        "16+ premium templates & themes",
        "Real-time preview & editing",
        "Mobile-responsive design"
      ]
    },
    {
      category: "AI-Powered Features",
      items: [
        "AI resume content suggestions",
        "Smart keyword optimization",
        "ATS compatibility checker",
        "Professional writing assistance"
      ]
    },
    {
      category: "Export & Sharing",
      items: [
        "High-quality PDF export",
        "Multiple download formats (PDF, PNG, JPG)",
        "Easy resume sharing links",
        "Print-optimized layouts"
      ]
    },
    {
      category: "Premium Support",
      items: [
        "Priority customer support",
        "Advanced customization options",
        "Regular template updates",
        "Lifetime access guarantee"
      ]
    }
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Software Engineer",
      content: "This AI resume builder helped me land my dream job at a top tech company. The ATS optimization feature is a game-changer!",
      rating: 5
    },
    {
      name: "Mike Chen",
      role: "Marketing Manager",
      content: "The templates are beautiful and professional. I've created 5+ resumes for different positions and got interviews for all of them.",
      rating: 5
    },
    {
      name: "Emily Davis",
      role: "Data Analyst",
      content: "Best $29 I've ever spent! The lifetime access means I never have to worry about subscription fees again.",
      rating: 5
    }
  ];

  const currentPlan = user && (user.plan === 'lifetime' || user.isPremium) 
    ? { name: 'Lifetime', active: true }
    : { name: 'Free', active: false, resumes: resumeCount };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-white to-purple-50'}`}>
      {/* Navigation Header */}
      <nav className={`sticky top-0 z-50 backdrop-blur-md ${isDarkMode ? 'bg-gray-900/90 border-gray-700' : 'bg-white/90 border-gray-200'} border-b`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            {/* Logo */}
            <div className="flex items-center">
              <button
                onClick={() => navigate('/')}
                className="flex items-center space-x-3 group"
              >
                <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-gradient-to-r from-violet-600 to-purple-600' : 'bg-gradient-to-r from-blue-600 to-purple-600'} shadow-lg group-hover:shadow-xl transition-all duration-200`}>
                  <Sparkles className="h-8 w-8 text-white" />
                </div>
                <span className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  AI Resume Builder
                </span>
              </button>
            </div>

            {/* Navigation Actions */}
            <div className="flex items-center space-x-4">
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                className={`${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              
              <Button
                onClick={() => navigate('/')}
                variant="outline"
                className={`${isDarkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
              >
                <Home className="h-4 w-4 mr-2" />
                Home
              </Button>

              {user && (
                <Button
                  onClick={() => navigate('/dashboard')}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
                >
                  Dashboard
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className={`relative overflow-hidden ${isDarkMode ? 'bg-gradient-to-r from-gray-800 to-gray-900' : 'bg-gradient-to-r from-blue-600 to-purple-700'} text-white`}>
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <Crown className="h-16 w-16 text-yellow-300" />
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Unlock Your Career Potential
            </h1>
            <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto opacity-90">
              Get lifetime access to our AI-powered resume builder and create unlimited professional resumes that get you hired.
            </p>
            
            {user && !currentPlan.active && (
              <div className="bg-red-500 bg-opacity-20 border border-red-300 rounded-lg p-4 mb-8 max-w-md mx-auto">
                <p className="text-lg font-medium">
                  You're currently using {currentPlan.resumes}/3 free resumes
                </p>
                <div className="w-full bg-red-300 bg-opacity-30 rounded-full h-2 mt-2">
                  <div 
                    className="bg-red-300 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${((currentPlan.resumes || 0) / 3) * 100}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-center">
              <Button 
                onClick={() => handlePayment()}
                size="lg"
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xl px-8 py-4 rounded-full transform hover:scale-105 transition-all duration-200"
              >
                {user && currentPlan.active 
                  ? 'You Have Lifetime Access!' 
                  : 'Get Lifetime Access for $29'
                }
                <ArrowRight className="ml-2 h-6 w-6" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className={`py-16 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div className="p-6">
              <Users className={`h-12 w-12 mx-auto mb-4 ${isDarkMode ? 'text-violet-400' : 'text-blue-600'}`} />
              <div className={`text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>50,000+</div>
              <div className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Happy Users</div>
            </div>
            <div className="p-6">
              <FileText className={`h-12 w-12 mx-auto mb-4 ${isDarkMode ? 'text-violet-400' : 'text-blue-600'}`} />
              <div className={`text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>100,000+</div>
              <div className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Resumes Created</div>
            </div>
            <div className="p-6">
              <TrendingUp className={`h-12 w-12 mx-auto mb-4 ${isDarkMode ? 'text-violet-400' : 'text-blue-600'}`} />
              <div className={`text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>85%</div>
              <div className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Success Rate</div>
            </div>
            <div className="p-6">
              <Clock className={`h-12 w-12 mx-auto mb-4 ${isDarkMode ? 'text-violet-400' : 'text-blue-600'}`} />
              <div className={`text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>5 min</div>
              <div className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Average Creation Time</div>
            </div>
          </div>
        </div>
      </div>

      {/* Plan Comparison */}
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Choose Your Plan
            </h2>
            <p className="text-xl text-gray-600">
              Simple, transparent pricing. No hidden fees, no surprises.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Free Plan */}
            <Card className="relative overflow-hidden">
              <CardHeader className="text-center p-8">
                <div className="mb-4">
                  <FileText className="h-12 w-12 text-gray-600 mx-auto" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">Free Plan</h3>
                <div className="text-4xl font-bold text-gray-900 mt-4">$0</div>
                <div className="text-gray-600">Forever</div>
              </CardHeader>
              <CardContent className="p-8 pt-0">
                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-green-500" />
                    <span>Up to 3 resumes</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-green-500" />
                    <span>Basic templates</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-green-500" />
                    <span>PDF export</span>
                  </div>
                  <div className="flex items-center gap-3 text-gray-400">
                    <span className="w-5 h-5 flex items-center justify-center">✕</span>
                    <span>AI optimization</span>
                  </div>
                  <div className="flex items-center gap-3 text-gray-400">
                    <span className="w-5 h-5 flex items-center justify-center">✕</span>
                    <span>Premium templates</span>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => navigate('/signup')}
                  disabled={user && currentPlan.name === 'Free'}
                >
                  {user && currentPlan.name === 'Free' ? 'Current Plan' : 'Get Started'}
                </Button>
              </CardContent>
            </Card>

            {/* Lifetime Plan */}
            <Card className="relative overflow-hidden border-2 border-blue-500 shadow-xl">
              <div className="absolute top-0 right-0 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 text-sm font-medium rounded-bl-lg">
                🔥 MOST POPULAR
              </div>
              
              <CardHeader className="text-center p-8">
                <div className="mb-4">
                  <Crown className="h-12 w-12 text-blue-600 mx-auto" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">Lifetime Plan</h3>
                <div className="text-5xl font-bold text-blue-600 mt-4">$29</div>
                <div className="text-gray-600">One-time payment</div>
                <Badge className="mt-2 bg-green-100 text-green-700">
                  Limited Time Offer
                </Badge>
              </CardHeader>
              <CardContent className="p-8 pt-0">
                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-medium">Unlimited resumes</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-medium">16+ premium templates</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-medium">AI-powered optimization</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-medium">ATS compatibility checker</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-medium">Priority support</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="font-medium">All future updates</span>
                  </div>
                </div>

                {/* Payment Provider Selection */}
                <div className="mb-6">
                  <p className="text-sm font-medium text-gray-700 mb-3">Choose payment method:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setSelectedProvider('razorpay')}
                      className={`p-3 border-2 rounded-lg transition-all ${
                        selectedProvider === 'razorpay' 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-medium text-sm">Razorpay</div>
                      <div className="text-lg font-bold text-blue-600">₹2,290</div>
                    </button>
                    <button
                      onClick={() => setSelectedProvider('stripe')}
                      className={`p-3 border-2 rounded-lg transition-all ${
                        selectedProvider === 'stripe' 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-medium text-sm">Stripe</div>
                      <div className="text-lg font-bold text-blue-600">$29</div>
                    </button>
                  </div>
                </div>

                <Button 
                  onClick={handlePayment}
                  disabled={loading || (user && currentPlan.active)}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 font-bold text-lg py-3"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </div>
                  ) : user && currentPlan.active ? (
                    'You Have This Plan!'
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-5 w-5" />
                      Get Lifetime Access
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Land Your Dream Job
            </h2>
            <p className="text-xl text-gray-600">
              Our comprehensive suite of features helps you create resumes that stand out.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {features.map((category, categoryIndex) => (
              <div key={categoryIndex}>
                <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <Sparkles className="h-6 w-6 text-blue-600" />
                  {category.category}
                </h3>
                <div className="space-y-4">
                  {category.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              What Our Users Say
            </h2>
            <p className="text-xl text-gray-600">
              Join thousands of professionals who've transformed their careers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="p-6">
                <CardContent>
                  <div className="flex mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-gray-700 mb-4 italic">
                    "{testimonial.content}"
                  </p>
                  <div>
                    <div className="font-medium text-gray-900">{testimonial.name}</div>
                    <div className="text-gray-600 text-sm">{testimonial.role}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Trust & Security */}
      <div className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Secure & Trusted
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="p-6">
              <Shield className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Bank-Grade Security</h3>
              <p className="text-gray-600">Your payment information is encrypted and secure with industry-standard SSL protection.</p>
            </div>
            <div className="p-6">
              <Zap className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Instant Activation</h3>
              <p className="text-gray-600">Get immediate access to all premium features right after your successful payment.</p>
            </div>
            <div className="p-6">
              <Crown className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Lifetime Guarantee</h3>
              <p className="text-gray-600">Pay once and enjoy unlimited access forever. No recurring fees, no surprises.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="py-16 bg-gradient-to-r from-blue-600 to-purple-700 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold mb-6">
            Ready to Transform Your Career?
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of professionals who've already upgraded to lifetime access.
          </p>
          <Button 
            onClick={handlePayment}
            size="lg"
            disabled={loading || (user && currentPlan.active)}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xl px-12 py-4 rounded-full transform hover:scale-105 transition-all duration-200"
          >
            {user && currentPlan.active 
              ? 'You Have Lifetime Access!' 
              : 'Get Lifetime Access for $29'
            }
          </Button>
          <div className="mt-4 text-sm opacity-75">
            One-time payment • Instant access • 30-day money-back guarantee
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlansPage;
