// Quick deployment URL checker
// Run this with: node check-deployment.js

const https = require('https');
const http = require('http');

// URLs to test - UPDATE THESE WITH YOUR ACTUAL DEPLOYMENT URLS
const BACKEND_URLS = [
  'https://ai-resume-builder-5qok.onrender.com', // Current backend URL
  'https://ai-resume-builder-2-pqet.onrender.com', // Alternative backend URL
  // Add more URLs if you have multiple deployments
];

const FRONTEND_URLS = [
  'https://ai-resume-builder-2-pqet.onrender.com', // Current frontend URL  
  'https://ai-resume-builder-5qok.onrender.com', // Alternative frontend URL
  // Add more URLs if you have multiple deployments
];

function testUrl(url, endpoint = '') {
  return new Promise((resolve) => {
    const fullUrl = url + endpoint;
    const client = fullUrl.startsWith('https') ? https : http;
    
    console.log(`Testing: ${fullUrl}`);
    
    const req = client.get(fullUrl, { timeout: 10000 }, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            url: fullUrl,
            status: res.statusCode,
            success: res.statusCode < 300,
            data: jsonData,
            type: jsonData.message ? 'backend' : 'unknown'
          });
        } catch {
          resolve({
            url: fullUrl,
            status: res.statusCode,
            success: res.statusCode < 300,
            data: data.substring(0, 100) + '...',
            type: data.includes('<!DOCTYPE html>') ? 'frontend' : 'unknown'
          });
        }
      });
    });
    
    req.on('error', (err) => {
      resolve({
        url: fullUrl,
        status: 0,
        success: false,
        error: err.message,
        type: 'error'
      });
    });
    
    req.on('timeout', () => {
      resolve({
        url: fullUrl,
        status: 0,
        success: false,
        error: 'Timeout',
        type: 'error'
      });
    });
  });
}

async function checkDeployments() {
  console.log('🔍 AI Resume Builder - Deployment URL Checker\n');
  
  console.log('📊 Testing Backend URLs...');
  console.log('===============================');
  
  const backendResults = [];
  
  for (const url of BACKEND_URLS) {
    // Test main endpoint
    const mainResult = await testUrl(url);
    backendResults.push({ ...mainResult, endpoint: 'main' });
    
    // Test health endpoint
    const healthResult = await testUrl(url, '/health');
    backendResults.push({ ...healthResult, endpoint: 'health' });
    
    // Test API status endpoint  
    const statusResult = await testUrl(url, '/api/status');
    backendResults.push({ ...statusResult, endpoint: 'api-status' });
  }
  
  console.log('\n🎨 Testing Frontend URLs...');
  console.log('===============================');
  
  const frontendResults = [];
  
  for (const url of FRONTEND_URLS) {
    const result = await testUrl(url);
    frontendResults.push(result);
  }
  
  console.log('\n📋 RESULTS SUMMARY');
  console.log('==================');
  
  console.log('\n🔧 BACKEND Services:');
  backendResults.forEach(result => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${result.url} - ${result.status} ${result.error || 'OK'}`);
    if (result.success && result.data?.message) {
      console.log(`   → ${result.data.message}`);
    }
  });
  
  console.log('\n🎨 FRONTEND Services:');
  frontendResults.forEach(result => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${result.url} - ${result.status} ${result.error || 'OK'}`);
  });
  
  // Generate recommendations
  console.log('\n💡 RECOMMENDATIONS');
  console.log('==================');
  
  const workingBackend = backendResults.find(r => r.success && r.endpoint === 'health');
  const workingFrontend = frontendResults.find(r => r.success && r.type === 'frontend');
  
  if (workingBackend) {
    const backendUrl = workingBackend.url.replace('/health', '');
    console.log(`✅ Working Backend Found: ${backendUrl}`);
    console.log(`   Update frontend .env: VITE_API_BASE_URL=${backendUrl}`);
  } else {
    console.log('❌ No working backend found. Check your backend deployment.');
  }
  
  if (workingFrontend) {
    console.log(`✅ Working Frontend Found: ${workingFrontend.url}`);
    console.log(`   Update backend .env: CORS_ORIGIN=${workingFrontend.url}`);
  } else {
    console.log('❌ No working frontend found. Check your frontend deployment.');
  }
  
  if (workingBackend && workingFrontend) {
    console.log('\n🎉 CONFIGURATION TO USE:');
    console.log('========================');
    console.log('Backend .env:');
    console.log(`CORS_ORIGIN=${workingFrontend.url}`);
    console.log(`FRONTEND_URL=${workingFrontend.url}`);
    console.log('\nFrontend .env:');
    console.log(`VITE_API_BASE_URL=${workingBackend.url.replace('/health', '')}`);
  }
}

// Run the check
checkDeployments().catch(console.error);