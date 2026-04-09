import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useUser } from '../../context/userContext';
import { BASE_URL } from '../../utils/apiPaths';
import toast from 'react-hot-toast';
import {
  CreditCard,
  Calendar,
  TrendingUp,
  Download,
  AlertCircle,
  Crown,
  Clock,
  CheckCircle
} from 'lucide-react';

const BillingDashboard = () => {
  const { user } = useUser();
  const [subscription, setSubscription] = useState(null);
  const [billingHistory, setBillingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchSubscriptionData();
    fetchBillingHistory();
  }, []);

  const fetchSubscriptionData = async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/billing/subscription`, {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSubscription(data);
      }
    } catch (error) {
      console.error('Error fetching subscription:', error);
      toast.error('Failed to load subscription information');
    } finally {
      setLoading(false);
    }
  };

  const fetchBillingHistory = async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/billing/history`, {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setBillingHistory(data.history || []);
      }
    } catch (error) {
      console.error('Error fetching billing history:', error);
    }
  };

  const handleStartTrial = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/api/billing/start-trial`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        toast.success('7-day free trial started!');
        fetchSubscriptionData();
      } else {
        const data = await response.json();
        toast.error(data.message || 'Failed to start trial');
      }
    } catch (error) {
      console.error('Error starting trial:', error);
      toast.error('Failed to start trial');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!window.confirm('Are you sure you want to cancel your subscription? You will still have access until the end of your billing period.')) {
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/api/billing/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        toast.success('Subscription cancelled successfully');
        fetchSubscriptionData();
      } else {
        const data = await response.json();
        toast.error(data.message || 'Failed to cancel subscription');
      }
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      toast.error('Failed to cancel subscription');
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount, currency = 'USD') => {
    const value = currency === 'INR' ? amount / 100 : amount / 100;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency === 'INR' ? 'INR' : 'USD'
    }).format(value);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'trialing': return 'bg-blue-500';
      case 'past_due': return 'bg-yellow-500';
      case 'canceled': return 'bg-red-500';
      case 'incomplete': return 'bg-gray-500';
      default: return 'bg-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Subscription Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5" />
            Subscription Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Badge 
                  variant={subscription?.isPremium ? "success" : "secondary"}
                  className="text-sm"
                >
                  {subscription?.plan?.toUpperCase() || 'FREE'}
                </Badge>
                {subscription?.subscriptionStatus && (
                  <Badge 
                    variant="outline"
                    className={`${getStatusColor(subscription.subscriptionStatus)} text-white`}
                  >
                    {subscription.subscriptionStatus}
                  </Badge>
                )}
              </div>
              
              {subscription?.isTrialActive && (
                <div className="flex items-center gap-2 text-blue-600 mb-2">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    {subscription.trialDaysLeft} days left in trial
                  </span>
                </div>
              )}
              
              {subscription?.hasPremiumAccess ? (
                <p className="text-sm text-gray-600">
                  You have premium access with unlimited resumes and templates
                </p>
              ) : (
                <p className="text-sm text-gray-600">
                  Limited to 1 resume on free plan
                </p>
              )}
            </div>
            
            <div className="text-right">
              {subscription?.currentPeriodEnd && (
                <p className="text-sm text-gray-600">
                  {subscription.subscriptionStatus === 'canceled' ? 'Ends' : 'Renews'} on{' '}
                  {formatDate(subscription.currentPeriodEnd)}
                </p>
              )}
              {subscription?.canStartTrial && (
                <Button 
                  onClick={handleStartTrial}
                  disabled={actionLoading}
                  className="mt-2"
                >
                  Start 7-Day Free Trial
                </Button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {!subscription?.hasPremiumAccess && !subscription?.canStartTrial && (
              <Button className="bg-gradient-to-r from-purple-600 to-blue-600">
                Upgrade to Premium
              </Button>
            )}
            
            {subscription?.subscriptionStatus === 'active' && (
              <Button 
                variant="outline" 
                onClick={handleCancelSubscription}
                disabled={actionLoading}
              >
                Cancel Subscription
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Plan Features */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Free Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                1 Resume
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                Basic Templates
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                AI Resume Assistance
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
          <CardHeader>
            <CardTitle className="text-purple-700">Premium Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-purple-500" />
                Unlimited Resumes
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-purple-500" />
                Premium Templates
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-purple-500" />
                Advanced AI Features
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-purple-500" />
                Priority Support
              </li>
            </ul>
            
            <div className="mt-4 pt-4 border-t border-purple-200">
              <p className="text-sm text-purple-600 font-medium">7-day free trial included</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Billing History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Billing History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {billingHistory.length === 0 ? (
            <div className="text-center py-8">
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No billing history yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {billingHistory.map((transaction) => (
                <div 
                  key={transaction._id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      transaction.status === 'completed' ? 'bg-green-500' :
                      transaction.status === 'failed' ? 'bg-red-500' :
                      'bg-yellow-500'
                    }`}></div>
                    <div>
                      <p className="font-medium">
                        {formatCurrency(transaction.amount, transaction.currency)}
                      </p>
                      <p className="text-sm text-gray-600">
                        {transaction.description || 'Premium Subscription'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-sm font-medium">
                      {formatDate(transaction.createdAt)}
                    </p>
                    <Badge 
                      variant={transaction.status === 'completed' ? 'success' : 'secondary'}
                      className="text-xs"
                    >
                      {transaction.status}
                    </Badge>
                  </div>
                  
                  {transaction.invoice?.downloadUrl && (
                    <Button variant="ghost" size="sm">
                      <Download className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BillingDashboard;