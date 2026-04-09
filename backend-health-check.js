import fetch from 'node-fetch';

async function checkBackendHealth() {
  console.log('🏥 Checking Backend Health...\n');

  const backendUrl = 'https://ai-resume-builder-5qok.onrender.com';

  try {
    console.log('📋 Step 1: Basic connectivity test...');
    const healthResponse = await fetch(`${backendUrl}/health`, {
      method: 'GET',
      timeout: 30000
    });

    console.log(`Status: ${healthResponse.status}`);
    if (healthResponse.ok) {
      const healthData = await healthResponse.text();
      console.log('Response:', healthData);
    } else {
      console.log('Health check failed');
    }

    console.log('\n📋 Step 2: Testing root endpoint...');
    const rootResponse = await fetch(backendUrl, {
      method: 'GET',
      timeout: 30000
    });

    console.log(`Root Status: ${rootResponse.status}`);
    const rootData = await rootResponse.text();
    console.log('Root Response:', rootData.substring(0, 200));

    console.log('\n📋 Step 3: Testing auth endpoint (no credentials)...');
    const authResponse = await fetch(`${backendUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({}),
      timeout: 30000
    });

    console.log(`Auth Status: ${authResponse.status}`);
    const authData = await authResponse.text();
    console.log('Auth Response:', authData);

  } catch (error) {
    console.error('🚨 Backend health check failed:', error.message);
    if (error.code === 'ECONNRESET' || error.code === 'ENOTFOUND') {
      console.log('💡 This suggests the backend service might be down or unreachable');
    }
  }
}

checkBackendHealth();