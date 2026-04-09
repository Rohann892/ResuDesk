// Direct Payment API Test - Debug the payment issues
import fetch from 'node-fetch';

async function testPaymentSystem() {
  console.log('🔧 Testing Payment System...\n');

  const backendUrl = 'https://ai-resume-builder-5qok.onrender.com';
  let authToken = null;

  // Step 1: Create a test account with unique timestamp to avoid rate limiting
  const timestamp = Date.now();
  const testUser = {
    name: 'Payment Test User',
    email: `payment_test_${timestamp}@example.com`,
    password: 'TestPassword123!'
  };

  try {
    console.log('📋 Step 1: Creating test account...');
    console.log('Email:', testUser.email);

    const registerResponse = await fetch(`${backendUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testUser)
    });

    if (registerResponse.ok) {
      const registerData = await registerResponse.json();
      authToken = registerData.token;
      console.log('✅ Account created successfully');
      console.log('🔑 Auth token received:', authToken ? 'Yes' : 'No');
    } else {
      const errorText = await registerResponse.text();
      console.log('❌ Account creation failed:', registerResponse.status, errorText);
      
      // Try to login with a potentially existing account
      console.log('\n📋 Attempting to login with existing test account...');
      const loginResponse = await fetch(`${backendUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });

      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        authToken = loginData.token;
        console.log('✅ Logged in with existing account');
      } else {
        const loginError = await loginResponse.text();
        console.log('❌ Login also failed:', loginError);
        console.log('🚨 Cannot proceed without authentication');
        return;
      }
    }

    if (!authToken) {
      console.log('🚨 No auth token available, cannot test payment APIs');
      return;
    }

    // Step 2: Test payment configuration
    console.log('\n📋 Step 2: Testing payment configuration...');
    const configResponse = await fetch(`${backendUrl}/api/billing/razorpay/config`, {
      method: 'GET',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      }
    });

    if (configResponse.ok) {
      const config = await configResponse.json();
      console.log('✅ Configuration endpoint accessible');
      console.log('📊 Configuration Status:');
      Object.entries(config).forEach(([key, value]) => {
        const status = value ? '✅' : '❌';
        console.log(`  ${status} ${key}: ${value}`);
      });

      if (!config.razorpayInstanceCreated) {
        console.log('\n🚨 CRITICAL: Razorpay not initialized on backend!');
      }
    } else {
      const configError = await configResponse.text();
      console.log('❌ Configuration check failed:', configResponse.status, configError);
    }

    // Step 3: Test Razorpay checkout creation
    console.log('\n📋 Step 3: Testing Razorpay checkout creation...');
    const razorpayResponse = await fetch(`${backendUrl}/api/billing/razorpay/checkout`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        planType: 'lifetime'
      })
    });

    console.log(`📊 Razorpay Response Status: ${razorpayResponse.status}`);

    if (razorpayResponse.ok) {
      const razorpayData = await razorpayResponse.json();
      console.log('✅ Razorpay checkout creation successful');
      console.log('📋 Order Details:');
      console.log(`  Order ID: ${razorpayData.orderId}`);
      console.log(`  Amount: ${razorpayData.amount}`);
      console.log(`  Currency: ${razorpayData.currency}`);
      console.log(`  Key Available: ${razorpayData.key ? 'Yes' : 'No'}`);
    } else {
      const razorpayError = await razorpayResponse.json().catch(() => razorpayResponse.text());
      console.log('❌ Razorpay checkout failed');
      console.log('📝 Error Details:', JSON.stringify(razorpayError, null, 2));
    }

    // Step 4: Test Stripe checkout (to see if it's causing interference)
    console.log('\n📋 Step 4: Testing Stripe checkout (for comparison)...');
    const stripeResponse = await fetch(`${backendUrl}/api/billing/stripe/checkout`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        planType: 'lifetime',
        successUrl: 'https://example.com/success',
        cancelUrl: 'https://example.com/cancel'
      })
    });

    console.log(`📊 Stripe Response Status: ${stripeResponse.status}`);

    if (stripeResponse.ok) {
      const stripeData = await stripeResponse.json();
      console.log('✅ Stripe checkout creation successful');
      console.log('📋 Session URL available:', stripeData.url ? 'Yes' : 'No');
    } else {
      const stripeError = await stripeResponse.json().catch(() => stripeResponse.text());
      console.log('❌ Stripe checkout failed (expected if not configured)');
      console.log('📝 Error Details:', JSON.stringify(stripeError, null, 2));
    }

    // Step 5: Test subscription status
    console.log('\n📋 Step 5: Testing subscription status...');
    const statusResponse = await fetch(`${backendUrl}/api/billing/subscription`, {
      method: 'GET',
      headers: {
        'x-auth-token': authToken
      }
    });

    if (statusResponse.ok) {
      const statusData = await statusResponse.json();
      console.log('✅ Subscription status retrieved');
      console.log(`📋 Current Plan: ${statusData.plan}`);
      console.log(`💎 Premium Status: ${statusData.isPremium}`);
      console.log(`🎯 Can Create Resume: ${statusData.canCreateResume}`);
    } else {
      const statusError = await statusResponse.text();
      console.log('❌ Status retrieval failed:', statusError);
    }

  } catch (error) {
    console.error('🚨 Test failed with error:', error.message);
    console.error('Stack:', error.stack);
  }

  console.log('\n🏁 Payment system test completed.');
}

// Run the test
testPaymentSystem();