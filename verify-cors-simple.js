import https from 'https';

const FRONTEND_URL = 'https://ai-resume-builder-2-pqet.onrender.com';
const BACKEND_URL = 'https://ai-resume-builder-5qok.onrender.com';

console.log('🔍 Simple CORS Verification...\n');

// Test CORS preflight for login endpoint
function testCORSPreflight() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'ai-resume-builder-5qok.onrender.com',
      port: 443,
      path: '/api/auth/login',
      method: 'OPTIONS',
      headers: {
        'Origin': FRONTEND_URL,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type,x-auth-token'
      }
    };

    const req = https.request(options, (res) => {
      console.log(`✅ OPTIONS request status: ${res.statusCode}`);
      
      const corsHeaders = {
        'access-control-allow-origin': res.headers['access-control-allow-origin'],
        'access-control-allow-methods': res.headers['access-control-allow-methods'],
        'access-control-allow-headers': res.headers['access-control-allow-headers'],
        'access-control-allow-credentials': res.headers['access-control-allow-credentials']
      };

      console.log('📋 CORS Headers:');
      Object.entries(corsHeaders).forEach(([key, value]) => {
        if (value) {
          console.log(`   ${key}: ${value}`);
        }
      });

      if (corsHeaders['access-control-allow-origin'] === FRONTEND_URL || 
          corsHeaders['access-control-allow-origin'] === '*') {
        console.log('✅ CORS: Origin is allowed');
        resolve(true);
      } else {
        console.log('❌ CORS: Origin is NOT allowed');
        console.log(`   Expected: ${FRONTEND_URL}`);
        console.log(`   Got: ${corsHeaders['access-control-allow-origin']}`);
        resolve(false);
      }
    });

    req.on('error', (error) => {
      console.log(`❌ Request failed: ${error.message}`);
      reject(error);
    });

    req.setTimeout(10000, () => {
      console.log('⏱️ Request timeout');
      req.destroy();
      reject(new Error('Timeout'));
    });

    req.end();
  });
}

// Test actual POST request to backend
function testActualRequest() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      email: 'test@example.com',
      password: 'testpassword'
    });

    const options = {
      hostname: 'ai-resume-builder-5qok.onrender.com',
      port: 443,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Origin': FRONTEND_URL,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log(`✅ POST request status: ${res.statusCode}`);
        
        const corsHeader = res.headers['access-control-allow-origin'];
        if (corsHeader) {
          console.log(`✅ Response has CORS header: ${corsHeader}`);
        } else {
          console.log('❌ Response missing CORS header');
        }

        try {
          const response = JSON.parse(data);
          console.log('📦 Response:', response);
        } catch (e) {
          console.log('📦 Response (raw):', data);
        }

        resolve(true);
      });
    });

    req.on('error', (error) => {
      console.log(`❌ POST request failed: ${error.message}`);
      reject(error);
    });

    req.setTimeout(15000, () => {
      console.log('⏱️ POST request timeout');
      req.destroy();
      reject(new Error('Timeout'));
    });

    req.write(postData);
    req.end();
  });
}

async function runVerification() {
  try {
    console.log('1️⃣ Testing CORS Preflight...');
    await testCORSPreflight();
    
    console.log('\n2️⃣ Testing Actual POST Request...');
    await testActualRequest();
    
    console.log('\n🎉 CORS verification completed!');
    
  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
  }
}

runVerification();