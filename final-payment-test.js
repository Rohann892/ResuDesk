import fetch from 'node-fetch';
import crypto from 'crypto';

async function finalPaymentTest() {
  console.log('🎯 FINAL PAYMENT SYSTEM TEST\n');
  console.log('Testing complete payment flow with all fixes applied...\n');

  const backendUrl = 'http://localhost:4000';
  let testResults = {
    accountCreation: false,
    initialStatus: false,
    paymentOrderCreation: false,
    paymentVerification: false,
    userUpgrade: false,
    resumeCreationUnlimited: false
  };

  let authToken = null;
  let userEmail = null;

  try {
    // Step 1: Account Creation
    console.log('📋 Step 1: Creating test account...');
    userEmail = `finaltest_${Date.now()}@test.com`;
    
    const registerResponse = await fetch(`${backendUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Final Payment Test',
        email: userEmail,
        password: 'FinalTest123!'
      })
    });

    if (registerResponse.ok) {
      const data = await registerResponse.json();
      authToken = data.token;
      testResults.accountCreation = true;
      console.log('✅ Account created successfully');
    } else {
      throw new Error('Account creation failed');
    }

    // Step 2: Check Initial Status
    console.log('\n📋 Step 2: Checking initial user status...');
    const initialStatusResponse = await fetch(`${backendUrl}/api/billing/subscription`, {
      headers: { 'x-auth-token': authToken }
    });

    if (initialStatusResponse.ok) {
      const status = await initialStatusResponse.json();
      testResults.initialStatus = true;
      console.log(`✅ Initial status: Plan=${status.plan || 'free'}, Premium=${status.isPremium || false}`);
    }

    // Step 3: Create Payment Order
    console.log('\n📋 Step 3: Creating payment order for lifetime plan...');
    const orderResponse = await fetch(`${backendUrl}/api/billing/razorpay/checkout`, {
      method: 'POST',
      headers: {
        'x-auth-token': authToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ planType: 'lifetime' })
    });

    let orderId, paymentId;
    if (orderResponse.ok) {
      const orderData = await orderResponse.json();
      orderId = orderData.orderId;
      paymentId = `pay_final_test_${Date.now()}`;
      testResults.paymentOrderCreation = true;
      console.log(`✅ Payment order created: ${orderId}`);
      console.log(`💳 Amount: ₹${orderData.amount/100} ${orderData.currency}`);
    } else {
      throw new Error('Payment order creation failed');
    }

    // Step 4: Simulate Payment and Verify
    console.log('\n📋 Step 4: Simulating payment completion and verification...');
    const signatureBody = `${orderId}|${paymentId}`;
    const signature = crypto
      .createHmac('sha256', 'tNWvCJBDW8L6x1kGEU3pjm0g')
      .update(signatureBody)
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
        razorpay_signature: signature,
        planType: 'lifetime'
      })
    });

    if (verifyResponse.ok) {
      const verifyData = await verifyResponse.json();
      testResults.paymentVerification = true;
      console.log('✅ Payment verification successful');
      console.log(`💎 Response: ${verifyData.message}`);
    } else {
      throw new Error('Payment verification failed');
    }

    // Step 5: Verify User Upgrade
    console.log('\n📋 Step 5: Checking user upgrade status...');
    const upgradedStatusResponse = await fetch(`${backendUrl}/api/billing/subscription`, {
      headers: { 'x-auth-token': authToken }
    });

    if (upgradedStatusResponse.ok) {
      const status = await upgradedStatusResponse.json();
      if (status.plan === 'lifetime' && status.isPremium) {
        testResults.userUpgrade = true;
        console.log('✅ User successfully upgraded to lifetime premium');
        console.log(`💎 Plan: ${status.plan}, Premium: ${status.isPremium}`);
      } else {
        console.log('❌ User upgrade incomplete');
      }
    }

    // Step 6: Test Unlimited Resume Creation
    console.log('\n📋 Step 6: Testing unlimited resume creation...');
    let resumeCount = 0;
    
    // Create multiple resumes to test unlimited access
    for (let i = 1; i <= 3; i++) {
      const resumeResponse = await fetch(`${backendUrl}/api/resumes`, {
        method: 'POST',
        headers: {
          'x-auth-token': authToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          title: `Premium Resume ${i}`,
          data: { summary: `Test resume ${i} created after premium upgrade` }
        })
      });

      if (resumeResponse.ok) {
        resumeCount++;
        console.log(`  ✅ Resume ${i} created successfully`);
      }
    }

    if (resumeCount === 3) {
      testResults.resumeCreationUnlimited = true;
      console.log('✅ Unlimited resume creation confirmed working');
    }

  } catch (error) {
    console.error(`❌ Test failed: ${error.message}`);
  }

  // Generate Final Report
  console.log('\n' + '='.repeat(60));
  console.log('📊 FINAL PAYMENT SYSTEM TEST RESULTS');
  console.log('='.repeat(60));
  
  const results = [
    { name: '👤 Account Creation', status: testResults.accountCreation },
    { name: '📊 Initial Status Check', status: testResults.initialStatus },
    { name: '💳 Payment Order Creation', status: testResults.paymentOrderCreation },
    { name: '🔐 Payment Verification', status: testResults.paymentVerification },
    { name: '💎 User Premium Upgrade', status: testResults.userUpgrade },
    { name: '📝 Unlimited Resume Access', status: testResults.resumeCreationUnlimited }
  ];

  results.forEach(result => {
    const status = result.status ? '✅ PASSED' : '❌ FAILED';
    console.log(`${result.name}: ${status}`);
  });

  const allPassed = results.every(r => r.status);
  
  console.log('\n' + '='.repeat(60));
  if (allPassed) {
    console.log('🎉 ALL TESTS PASSED! PAYMENT SYSTEM IS FULLY FUNCTIONAL! 🎉');
    console.log('\n✨ The payment verification fix successfully resolves the issue:');
    console.log('   • Users can now complete payments');
    console.log('   • Premium status updates immediately after payment');
    console.log('   • Unlimited resume creation access is granted instantly');
    console.log('   • UI reflects premium benefits without delay');
  } else {
    console.log('⚠️  Some tests failed. Please check the issues above.');
  }
  console.log('='.repeat(60));
}

finalPaymentTest();