import React, { useState } from 'react';
import { useUser } from '../../context/userContext';
import { API_PATHS } from '../../utils/apiPaths';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import toast from 'react-hot-toast';

const PaymentDebug = () => {
  const { user } = useUser();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [backendMode, setBackendMode] = useState('local');

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { message, type, timestamp }]);
  };

  const clearLogs = () => setLogs([]);

  const testRazorpayConfig = async () => {
    if (!user?.token) {
      addLog('❌ No user token available', 'error');
      return;
    }

    setLoading(true);
    addLog('🔧 Testing Razorpay Configuration...', 'info');

    try {
      const configUrl = API_PATHS.BILLING.RAZORPAY_CONFIG;
      addLog(`🔗 Testing URL: ${configUrl}`, 'info');
      
      const response = await fetch(configUrl, {
        method: 'GET',
        headers: {
          'x-auth-token': user.token,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const config = await response.json();
        addLog('✅ Configuration endpoint working', 'success');
        addLog(`📊 Key ID Present: ${config.keyIdPresent}`, config.keyIdPresent ? 'success' : 'error');
        addLog(`📊 Key Secret Present: ${config.keySecretPresent}`, config.keySecretPresent ? 'success' : 'error');
        addLog(`📊 Razorpay Instance: ${config.razorpayInstanceCreated}`, config.razorpayInstanceCreated ? 'success' : 'error');
        addLog(`📊 Environment: ${config.environment}`, 'info');

        if (!config.keyIdPresent || !config.keySecretPresent) {
          addLog('🚨 ISSUE: Missing Razorpay environment variables on deployed backend!', 'error');
          addLog('📝 Action: Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on Render', 'error');
        }
      } else {
        const error = await response.text();
        addLog(`❌ Config check failed (${response.status}): ${error}`, 'error');
        
        if (response.status === 404) {
          addLog('📝 Config endpoint not found - backend may not have debug routes', 'warning');
          addLog('💡 This suggests we\'re using the deployed backend on Render', 'info');
        }
      }
    } catch (error) {
      addLog(`🚨 Network error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const testRazorpayCheckout = async () => {
    if (!user?.token) {
      addLog('❌ No user token available', 'error');
      return;
    }

    setLoading(true);
    addLog('💳 Testing Razorpay Checkout Creation...', 'info');

    try {
      const response = await fetch(API_PATHS.BILLING.RAZORPAY_CHECKOUT, {
        method: 'POST',
        headers: {
          'x-auth-token': user.token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          planType: 'lifetime'
        })
      });

      addLog(`📊 Response Status: ${response.status}`, response.ok ? 'success' : 'error');

      if (response.ok) {
        const data = await response.json();
        addLog('✅ Razorpay checkout successful', 'success');
        addLog(`📋 Order ID: ${data.orderId}`, 'success');
        addLog(`💰 Amount: ${data.amount}`, 'success');
        addLog(`🔑 Key Present: ${data.key ? 'Yes' : 'No'}`, data.key ? 'success' : 'error');
      } else {
        const error = await response.json();
        addLog(`❌ Checkout failed: ${error.message}`, 'error');
        if (error.details) {
          addLog(`📝 Details: ${JSON.stringify(error.details)}`, 'error');
        }
      }
    } catch (error) {
      addLog(`🚨 Network error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const testSubscriptionStatus = async () => {
    if (!user?.token) {
      addLog('❌ No user token available', 'error');
      return;
    }

    setLoading(true);
    addLog('📊 Testing Subscription Status...', 'info');

    try {
      const response = await fetch(API_PATHS.BILLING.GET_SUBSCRIPTION, {
        method: 'GET',
        headers: {
          'x-auth-token': user.token
        }
      });

      if (response.ok) {
        const data = await response.json();
        addLog('✅ Subscription status retrieved', 'success');
        addLog(`📋 Current Plan: ${data.plan}`, 'info');
        addLog(`💎 Premium Status: ${data.isPremium}`, 'info');
        addLog(`🎯 Can Create Resume: ${data.canCreateResume}`, 'info');
      } else {
        const error = await response.text();
        addLog(`❌ Status check failed: ${error}`, 'error');
      }
    } catch (error) {
      addLog(`🚨 Network error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const getLogColor = (type) => {
    switch (type) {
      case 'success': return 'text-green-600';
      case 'error': return 'text-red-600';
      case 'info': default: return 'text-gray-700';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            🔧 Payment System Debug Tool
            <Button 
              onClick={clearLogs} 
              variant="outline" 
              size="sm"
            >
              Clear Logs
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!user ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Please login to use the debug tool</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* User Info */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-semibold mb-2">👤 Current User</h3>
                <p>Email: {user.email}</p>
                <p>Plan: {user.plan || 'free'}</p>
                <p>Premium: {user.isPremium ? 'Yes' : 'No'}</p>
                <p>Token: {user.token ? '✅ Available' : '❌ Missing'}</p>
              </div>

              {/* Test Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Button 
                  onClick={testRazorpayConfig}
                  disabled={loading}
                  className="w-full"
                >
                  Test Config
                </Button>
                <Button 
                  onClick={testRazorpayCheckout}
                  disabled={loading}
                  className="w-full"
                >
                  Test Checkout
                </Button>
                <Button 
                  onClick={testSubscriptionStatus}
                  disabled={loading}
                  className="w-full"
                >
                  Test Status
                </Button>
              </div>

              {/* Logs */}
              <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                <h3 className="font-semibold mb-2">📝 Debug Logs</h3>
                {logs.length === 0 ? (
                  <p className="text-gray-500">No logs yet. Click a test button to start.</p>
                ) : (
                  <div className="space-y-1">
                    {logs.map((log, index) => (
                      <div key={index} className="text-sm font-mono">
                        <span className="text-gray-400">[{log.timestamp}]</span>
                        <span className={`ml-2 ${getLogColor(log.type)}`}>
                          {log.message}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentDebug;