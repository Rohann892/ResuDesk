#!/usr/bin/env node

/**
 * CORS Fix Test Script
 * Tests the connection between frontend and backend after CORS fixes
 */

import https from 'https';
import http from 'http';

const FRONTEND_URL = 'https://ai-resume-builder-2-pqet.onrender.com';
const BACKEND_URL = 'https://ai-resume-builder-5qok.onrender.com';

console.log('🔍 Testing CORS Fix Implementation...\n');

// Test 1: Check if backend is responding
async function testBackendHealth() {
  console.log('1️⃣ Testing Backend Health...');
  
  return new Promise((resolve, reject) => {
    const req = https.get(`${BACKEND_URL}/health`, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          console.log(`   ✅ Backend Health: ${result.status}`);
          console.log(`   📊 Environment: ${result.environment}`);
          resolve(true);
        } catch (error) {
          console.log(`   ❌ Backend Health Check Failed: ${error.message}`);
          reject(false);
        }
      });
    });
    
    req.on('error', (error) => {
      console.log(`   ❌ Backend Connection Failed: ${error.message}`);
      reject(false);
    });
    
    req.setTimeout(10000, () => {
      console.log(`   ⏱️ Backend Health Check Timeout`);
      req.destroy();
      reject(false);
    });
  });
}

// Test 2: Check CORS preflight
async function testCORSPreflight() {
  console.log('\\n2️⃣ Testing CORS Preflight...');
  
  return new Promise((resolve, reject) => {
    const postData = '';
    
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
      console.log(`   📡 Status Code: ${res.statusCode}`);
      
      const corsHeaders = {
        'access-control-allow-origin': res.headers['access-control-allow-origin'],
        'access-control-allow-methods': res.headers['access-control-allow-methods'],
        'access-control-allow-headers': res.headers['access-control-allow-headers'],
        'access-control-allow-credentials': res.headers['access-control-allow-credentials']
      };
      
      console.log('   🎯 CORS Headers:');
      Object.entries(corsHeaders).forEach(([key, value]) => {
        if (value) {
          console.log(`      ${key}: ${value}`);
        }
      });
      
      // Check if the origin is allowed
      if (corsHeaders['access-control-allow-origin'] === FRONTEND_URL) {
        console.log('   ✅ CORS: Frontend origin allowed');
        resolve(true);
      } else if (corsHeaders['access-control-allow-origin'] === '*') {
        console.log('   ⚠️ CORS: Wildcard origin (less secure but working)');
        resolve(true);
      } else {
        console.log('   ❌ CORS: Frontend origin NOT allowed');
        console.log(`   Expected: ${FRONTEND_URL}`);
        console.log(`   Got: ${corsHeaders['access-control-allow-origin']}`);
        reject(false);
      }
    });
    
    req.on('error', (error) => {
      console.log(`   ❌ CORS Preflight Failed: ${error.message}`);
      reject(false);
    });
    
    req.setTimeout(10000, () => {
      console.log(`   ⏱️ CORS Preflight Timeout`);
      req.destroy();
      reject(false);
    });
    
    req.write(postData);
    req.end();
  });
}

// Test 3: Check if frontend is accessible
async function testFrontendAccess() {
  console.log('\\n3️⃣ Testing Frontend Access...');
  
  return new Promise((resolve, reject) => {
    const req = https.get(FRONTEND_URL, (res) => {
      console.log(`   📡 Frontend Status Code: ${res.statusCode}`);
      
      if (res.statusCode === 200) {
        console.log('   ✅ Frontend is accessible');
        resolve(true);
      } else {
        console.log(`   ❌ Frontend returned status: ${res.statusCode}`);
        reject(false);
      }
    });
    
    req.on('error', (error) => {
      console.log(`   ❌ Frontend Access Failed: ${error.message}`);
      reject(false);
    });
    
    req.setTimeout(10000, () => {
      console.log(`   ⏱️ Frontend Access Timeout`);
      req.destroy();
      reject(false);
    });
  });
}

// Test 4: Test API endpoint
async function testAPIEndpoint() {
  console.log('\\n4️⃣ Testing API Endpoint...');
  
  return new Promise((resolve, reject) => {
    const req = https.get(`${BACKEND_URL}/api/status`, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          console.log(`   ✅ API Status: ${result.status}`);
          console.log(`   🔧 Services:`, result.services);
          resolve(true);
        } catch (error) {
          console.log(`   ❌ API Endpoint Test Failed: ${error.message}`);
          reject(false);
        }
      });
    });
    
    req.on('error', (error) => {
      console.log(`   ❌ API Endpoint Connection Failed: ${error.message}`);
      reject(false);
    });
    
    req.setTimeout(10000, () => {
      console.log(`   ⏱️ API Endpoint Test Timeout`);
      req.destroy();
      reject(false);
    });
  });
}

// Run all tests
async function runTests() {
  const tests = [
    { name: 'Backend Health', fn: testBackendHealth },
    { name: 'CORS Preflight', fn: testCORSPreflight },
    { name: 'Frontend Access', fn: testFrontendAccess },
    { name: 'API Endpoint', fn: testAPIEndpoint }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    try {
      await test.fn();
      passed++;
    } catch (error) {
      failed++;
    }
  }
  
  console.log('\\n📊 Test Results:');
  console.log(`   ✅ Passed: ${passed}`);
  console.log(`   ❌ Failed: ${failed}`);
  
  if (failed === 0) {
    console.log('\\n🎉 All tests passed! CORS should be working correctly.');
    console.log('\\n📝 Next Steps:');
    console.log('   1. Open your frontend in a browser');
    console.log('   2. Try to login/register');
    console.log('   3. Check browser console for any remaining CORS errors');
  } else {
    console.log('\\n⚠️ Some tests failed. Check the issues above.');
    console.log('\\n🔧 Troubleshooting:');
    console.log('   1. Ensure both services are deployed and running');
    console.log('   2. Check Render environment variables');
    console.log('   3. Verify URLs match exactly (no extra slashes)');
  }
}

// Run the tests
runTests().catch(console.error);