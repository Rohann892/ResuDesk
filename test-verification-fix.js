import fetch from 'node-fetch';
import crypto from 'crypto';

async function testVerificationFix() {
  console.log('🔧 Testing Payment Verification Fix...\n');

  const backendUrl = 'http://localhost:4000';

  // Use a simple existing account (if fails, we'll create one)
  let authToken = null;
  const testEmail = `verifytest_${Date.now()}@test.com`;

  try {
    console.log('📋 Step 1: Creating minimal account...');
    const registerResponse = await fetch(`${backendUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Verify Test',
        email: testEmail,
        password: 'Test123!'
      })
    });

    if (!registerResponse.ok) {
      const error = await registerResponse.text();
      console.log('❌ Registration failed:', error);
      
      // If rate limited, wait a bit
      if (error.includes('rate limit') || error.includes('Too many')) {
        console.log('⏳ Rate limited, waiting 5 seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // Try again
        const retryResponse = await fetch(`${backendUrl}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Verify Test Retry',
            email: `verifytest_retry_${Date.now()}@test.com`,
            password: 'Test123!'
          })
        });
        
        if (retryResponse.ok) {
          const data = await retryResponse.json();
          authToken = data.token;
          console.log('✅ Account created on retry');
        } else {
          console.log('❌ Retry also failed, exiting test');
          return;
        }
      } else {
        return;
      }
    } else {
      const registerData = await registerResponse.json();
      authToken = registerData.token;
      console.log('✅ Account created successfully');
    }

    // Step 2: Create payment order
    console.log('\n📋 Step 2: Creating payment order...');
    const checkoutResponse = await fetch(`${backendUrl}/api/billing/razorpay/checkout`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ planType: 'lifetime' })
    });

    if (!checkoutResponse.ok) {
      const error = await checkoutResponse.text();
      console.log('❌ Checkout failed:', error);
      return;
    }

    const checkoutData = await checkoutResponse.json();
    const orderId = checkoutData.orderId;
    const testPaymentId = `pay_verification_test_${Date.now()}`;
    
    console.log('✅ Payment order created');
    console.log(`📋 Order ID: ${orderId}`);
    console.log(`💳 Test Payment ID: ${testPaymentId}`);

    // Step 3: Generate correct signature for verification
    console.log('\n📋 Step 3: Generating payment signature...');
    const signatureBody = `${orderId}|${testPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', 'tNWvCJBDW8L6x1kGEU3pjm0g') // Using the actual secret from .env
      .update(signatureBody)
      .digest('hex');

    console.log(`📝 Signature Body: ${signatureBody}`);
    console.log(`🔐 Generated Signature: ${expectedSignature}`);

    // Step 4: Test the verification endpoint
    console.log('\n📋 Step 4: Testing payment verification...');
    const verifyResponse = await fetch(`${backendUrl}/api/billing/razorpay/verify`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: testPaymentId,
        razorpay_signature: expectedSignature,
        planType: 'lifetime'
      })
    });

    console.log(`📊 Verification Status: ${verifyResponse.status}`);

    if (verifyResponse.ok) {
      const verifyData = await verifyResponse.json();
      console.log('✅ PAYMENT VERIFICATION SUCCESSFUL!');
      console.log('📋 Response:', verifyData.message);
      console.log(`💎 Plan: ${verifyData.plan}`);
      console.log(`💳 Premium: ${verifyData.isPremium}`);
    } else {
      const verifyError = await verifyResponse.text();
      console.log('❌ Verification failed:', verifyError);
    }

    // Step 5: Check if user was actually upgraded
    console.log('\n📋 Step 5: Checking user subscription status...');
    const statusResponse = await fetch(`${backendUrl}/api/billing/subscription`, {
      method: 'GET',
      headers: { 'x-auth-token': authToken }
    });

    if (statusResponse.ok) {
      const statusData = await statusResponse.json();
      console.log('📊 Final Status Check:');
      console.log(`  Plan: ${statusData.plan}`);
      console.log(`  Premium: ${statusData.isPremium}`);
      console.log(`  Can Create Resume: ${statusData.canCreateResume}`);
      console.log(`  Premium Since: ${statusData.premiumSince || 'Not set'}`);

      if (statusData.plan === 'lifetime' && statusData.isPremium) {
        console.log('\n🎉 SUCCESS! User profile updated correctly!');
        console.log('💎 Payment verification and user upgrade working perfectly!');
      } else {
        console.log('\n⚠️ User profile not updated properly after payment verification');
      }
    }

  } catch (error) {
    console.error('🚨 Test failed:', error.message);
  }
}

testVerificationFix();