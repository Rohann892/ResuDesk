import fetch from 'node-fetch';

async function testLocalPayment() {
  console.log('🔧 Testing Local Payment System...\n');

  const backendUrl = 'http://localhost:4000';
  let authToken = null;

  try {
    // Create a test account
    const testUser = {
      name: 'Local Test',
      email: `localtest_${Date.now()}@test.com`,
      password: 'Test123!'
    };

    console.log('📋 Creating local test account...');
    const registerResponse = await fetch(`${backendUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });

    if (registerResponse.ok) {
      const registerData = await registerResponse.json();
      authToken = registerData.token;
      console.log('✅ Local account created successfully');
    } else {
      const error = await registerResponse.text();
      console.log('❌ Local registration failed:', error);
      return;
    }

    // Test the config endpoint
    console.log('\n📋 Testing local payment configuration...');
    const configResponse = await fetch(`${backendUrl}/api/billing/razorpay/config`, {
      method: 'GET',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      }
    });

    if (configResponse.ok) {
      const config = await configResponse.json();
      console.log('✅ Local configuration endpoint working');
      console.log('📊 Local Configuration:');
      Object.entries(config).forEach(([key, value]) => {
        console.log(`  ${key}: ${value}`);
      });
    } else {
      const error = await configResponse.text();
      console.log('❌ Local config failed:', error);
    }

    // Test payment creation
    console.log('\n📋 Testing local payment creation...');
    const paymentResponse = await fetch(`${backendUrl}/api/billing/razorpay/checkout`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ planType: 'lifetime' })
    });

    if (paymentResponse.ok) {
      const paymentData = await paymentResponse.json();
      console.log('✅ Local payment creation successful!');
      console.log('📋 Local Payment Data:');
      console.log(`  Order ID: ${paymentData.orderId}`);
      console.log(`  Amount: ${paymentData.amount}`);
      console.log(`  Key: ${paymentData.key}`);
    } else {
      const error = await paymentResponse.json().catch(() => paymentResponse.text());
      console.log('❌ Local payment failed:', JSON.stringify(error, null, 2));
    }

  } catch (error) {
    console.error('🚨 Local test error:', error.message);
  }
}

testLocalPayment();