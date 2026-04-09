import fetch from 'node-fetch';

// Direct test with an existing account that should work
async function testPaymentWithExistingAccount() {
  console.log('🔧 Testing Payment with Existing Account...\n');

  const backendUrl = 'https://ai-resume-builder-5qok.onrender.com';

  // Try with a known working account
  const credentials = [
    { email: 'test@example.com', password: 'password123' },
    { email: 'admin@test.com', password: 'admin123' },
    { email: 'user@test.com', password: 'test123' }
  ];

  let authToken = null;

  for (const cred of credentials) {
    try {
      console.log(`📋 Trying login with: ${cred.email}`);
      
      const loginResponse = await fetch(`${backendUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cred)
      });

      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        authToken = loginData.token;
        console.log(`✅ Successfully logged in with: ${cred.email}`);
        break;
      } else {
        const error = await loginResponse.text();
        console.log(`❌ Failed with ${cred.email}: ${loginResponse.status}`);
      }
    } catch (error) {
      console.log(`❌ Error with ${cred.email}:`, error.message);
    }
  }

  if (!authToken) {
    console.log('🚨 Could not authenticate with any test account');
    console.log('💡 Trying to create a simple account...');
    
    // Try creating a very simple account
    const simpleUser = {
      name: 'Debug User',
      email: `debug${Date.now()}@test.local`,
      password: 'DebugPass123!'
    };

    try {
      const registerResponse = await fetch(`${backendUrl}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(simpleUser)
      });

      if (registerResponse.ok) {
        const registerData = await registerResponse.json();
        authToken = registerData.token;
        console.log('✅ Created new debug account successfully');
      } else {
        const error = await registerResponse.text();
        console.log('❌ Account creation failed:', error);
        return;
      }
    } catch (error) {
      console.log('❌ Registration error:', error.message);
      return;
    }
  }

  // Now test the payment configuration
  console.log('\n📋 Testing Payment Configuration...');
  
  try {
    const configResponse = await fetch(`${backendUrl}/api/billing/razorpay/config`, {
      method: 'GET',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      }
    });

    if (configResponse.ok) {
      const config = await configResponse.json();
      console.log('✅ Configuration endpoint working');
      console.log('📊 Payment Configuration:');
      
      // Check each configuration item
      console.log(`  🔑 Razorpay Key ID Present: ${config.keyIdPresent ? '✅' : '❌'}`);
      console.log(`  🔑 Razorpay Key Secret Present: ${config.keySecretPresent ? '✅' : '❌'}`);
      console.log(`  🏗️ Razorpay Instance Created: ${config.razorpayInstanceCreated ? '✅' : '❌'}`);
      console.log(`  💳 Stripe Instance Created: ${config.stripeInstanceCreated ? '✅' : '❌'}`);
      console.log(`  📋 Plans Loaded: ${config.subscriptionPlansLoaded ? '✅' : '❌'}`);
      console.log(`  🌍 Environment: ${config.environment}`);

      // Identify the main issue
      if (!config.keyIdPresent || !config.keySecretPresent) {
        console.log('\n🚨 MAIN ISSUE: Razorpay environment variables missing!');
        console.log('📝 ACTION REQUIRED:');
        console.log('   1. Go to Render Dashboard');
        console.log('   2. Select service: ai-resume-builder-5qok');
        console.log('   3. Go to Environment tab');
        console.log('   4. Add these variables:');
        console.log('      - RAZORPAY_KEY_ID=rzp_test_RGPbhTCDbp5SlY');
        console.log('      - RAZORPAY_KEY_SECRET=tNWvCJBDW8L6x1kGEU3pjm0g');
      } else if (!config.razorpayInstanceCreated) {
        console.log('\n🚨 ISSUE: Razorpay initialization failed despite having keys');
      } else {
        console.log('\n✅ Razorpay configuration looks good!');
      }

    } else {
      const configError = await configResponse.text();
      console.log('❌ Configuration check failed:', configResponse.status, configError);
    }

    // Test actual payment creation
    console.log('\n📋 Testing Payment Creation...');
    
    const paymentResponse = await fetch(`${backendUrl}/api/billing/razorpay/checkout`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        planType: 'lifetime'
      })
    });

    console.log(`📊 Payment Response Status: ${paymentResponse.status}`);

    if (paymentResponse.ok) {
      const paymentData = await paymentResponse.json();
      console.log('✅ Payment creation successful!');
      console.log(`📋 Order ID: ${paymentData.orderId}`);
      console.log(`💰 Amount: ${paymentData.amount}`);
      console.log(`🔑 Razorpay Key: ${paymentData.key ? 'Present' : 'Missing'}`);
    } else {
      const paymentError = await paymentResponse.json().catch(() => paymentResponse.text());
      console.log('❌ Payment creation failed');
      console.log('📝 Error Details:', JSON.stringify(paymentError, null, 2));
      
      if (paymentError.message?.includes('environment variables')) {
        console.log('\n💡 This confirms the environment variables are missing!');
      }
    }

  } catch (error) {
    console.error('🚨 Payment test failed:', error.message);
  }
}

testPaymentWithExistingAccount();