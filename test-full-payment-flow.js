import fetch from 'node-fetch';

async function testCompletePaymentFlow() {
  console.log('🎯 Testing Complete Payment Flow...\n');

  const backendUrl = 'http://localhost:4000';
  let authToken = null;
  let userId = null;

  try {
    // Step 1: Create account
    const testUser = {
      name: 'Payment Flow Test',
      email: `flowtest_${Date.now()}@test.com`,
      password: 'TestFlow123!'
    };

    console.log('📋 Step 1: Creating test account...');
    const registerResponse = await fetch(`${backendUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });

    if (registerResponse.ok) {
      const registerData = await registerResponse.json();
      authToken = registerData.token;
      userId = registerData.user.id || registerData.user._id;
      console.log('✅ Account created successfully');
    } else {
      const error = await registerResponse.text();
      console.log('❌ Account creation failed:', error);
      return;
    }

    // Step 2: Check initial subscription status
    console.log('\n📋 Step 2: Checking initial subscription status...');
    const initialStatusResponse = await fetch(`${backendUrl}/api/billing/subscription`, {
      method: 'GET',
      headers: { 'x-auth-token': authToken }
    });

    if (initialStatusResponse.ok) {
      const initialStatus = await initialStatusResponse.json();
      console.log('✅ Initial status retrieved');
      console.log(`  Plan: ${initialStatus.plan || 'free'}`);
      console.log(`  Premium: ${initialStatus.isPremium || false}`);
      console.log(`  Can Create Resume: ${initialStatus.canCreateResume}`);
    }

    // Step 3: Create Razorpay payment
    console.log('\n📋 Step 3: Creating Razorpay payment order...');
    const paymentResponse = await fetch(`${backendUrl}/api/billing/razorpay/checkout`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ planType: 'lifetime' })
    });

    let orderId = null;
    let paymentId = null;

    if (paymentResponse.ok) {
      const paymentData = await paymentResponse.json();
      orderId = paymentData.orderId;
      console.log('✅ Payment order created successfully');
      console.log(`  Order ID: ${orderId}`);
      console.log(`  Amount: ${paymentData.amount}`);
      console.log(`  Currency: ${paymentData.currency}`);
      console.log(`  Razorpay Key: ${paymentData.key}`);

      // Simulate payment ID (in real scenario, this comes from Razorpay)
      paymentId = `pay_${Date.now()}`;
      console.log(`  Simulated Payment ID: ${paymentId}`);
    } else {
      const error = await paymentResponse.text();
      console.log('❌ Payment order creation failed:', error);
      return;
    }

    // Step 4: Test payment verification (simulate successful payment)
    console.log('\n📋 Step 4: Testing payment verification...');
    
    // Create a mock signature for testing
    const crypto = await import('crypto');
    const generatedSignature = crypto.createHmac('sha256', 'tNWvCJBDW8L6x1kGEU3pjm0g')
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const verifyResponse = await fetch(`${backendUrl}/api/billing/razorpay/verify`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: generatedSignature,
        planType: 'lifetime'
      })
    });

    if (verifyResponse.ok) {
      const verifyData = await verifyResponse.json();
      console.log('✅ Payment verification successful');
      console.log('📋 Verification Response:', verifyData.message);
    } else {
      const verifyError = await verifyResponse.text();
      console.log('❌ Payment verification failed:', verifyError);
    }

    // Step 5: Check updated subscription status
    console.log('\n📋 Step 5: Checking updated subscription status...');
    const finalStatusResponse = await fetch(`${backendUrl}/api/billing/subscription`, {
      method: 'GET',
      headers: { 'x-auth-token': authToken }
    });

    if (finalStatusResponse.ok) {
      const finalStatus = await finalStatusResponse.json();
      console.log('✅ Final status retrieved');
      console.log(`  Plan: ${finalStatus.plan}`);
      console.log(`  Premium: ${finalStatus.isPremium}`);
      console.log(`  Can Create Resume: ${finalStatus.canCreateResume}`);
      console.log(`  Premium Since: ${finalStatus.premiumSince || 'Not set'}`);

      if (finalStatus.plan === 'lifetime' && finalStatus.isPremium) {
        console.log('\n🎉 SUCCESS! Payment flow completed successfully!');
        console.log('💎 User is now on lifetime plan with unlimited resume creation');
      } else {
        console.log('\n⚠️ Plan upgrade may not have completed properly');
      }
    }

    // Step 6: Test resume creation (should be unlimited now)
    console.log('\n📋 Step 6: Testing resume creation with lifetime plan...');
    const resumeResponse = await fetch(`${backendUrl}/api/resumes`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title: 'Test Resume After Payment' })
    });

    if (resumeResponse.ok) {
      const resumeData = await resumeResponse.json();
      console.log('✅ Resume creation successful');
      console.log(`  Resume ID: ${resumeData._id}`);
      console.log('💎 Unlimited resume creation is working!');
    } else {
      const resumeError = await resumeResponse.text();
      console.log('❌ Resume creation failed:', resumeError);
    }

  } catch (error) {
    console.error('🚨 Payment flow test failed:', error.message);
  }
}

testCompletePaymentFlow();