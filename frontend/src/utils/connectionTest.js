// Connection Testing Utility
// Test backend connectivity and diagnose connection issues

import { BASE_URL } from './apiPaths';

/**
 * Test if backend is reachable
 * @returns {Promise<Object>} - Connection test results
 */
export const testBackendConnection = async () => {
  const results = {
    backendUrl: BASE_URL,
    isConnected: false,
    responseTime: null,
    error: null,
    serverInfo: null
  };

  console.log(`🔗 Testing connection to backend: ${BASE_URL}`);
  
  const startTime = Date.now();
  
  try {
    // Test health endpoint first
    let response = await fetch(`${BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    results.responseTime = Date.now() - startTime;

    if (response.ok) {
      results.isConnected = true;
      results.serverInfo = await response.json();
      console.log('✅ Backend connection successful!', results.serverInfo);
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

  } catch (error) {
    console.error('❌ Backend connection failed:', error);
    results.error = error.message;
    results.isConnected = false;

    // Try main route as fallback
    try {
      console.log('🔄 Trying main route as fallback...');
      const fallbackResponse = await fetch(`${BASE_URL}/`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (fallbackResponse.ok) {
        results.isConnected = true;
        results.serverInfo = await fallbackResponse.json();
        results.error = 'Health endpoint failed, but main route works';
        console.log('✅ Fallback connection successful!', results.serverInfo);
      }
    } catch (fallbackError) {
      console.error('❌ Fallback also failed:', fallbackError);
      results.error = `Primary: ${error.message}, Fallback: ${fallbackError.message}`;
    }
  }

  return results;
};

/**
 * Test API endpoints availability
 * @returns {Promise<Object>} - API test results
 */
export const testApiEndpoints = async () => {
  const endpoints = [
    { name: 'Health Check', url: `${BASE_URL}/health` },
    { name: 'API Status', url: `${BASE_URL}/api/status` },
    { name: 'Main Route', url: `${BASE_URL}/` }
  ];

  const results = {};

  for (const endpoint of endpoints) {
    console.log(`🧪 Testing ${endpoint.name}...`);
    
    try {
      const response = await fetch(endpoint.url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      results[endpoint.name] = {
        status: response.status,
        ok: response.ok,
        statusText: response.statusText,
        data: response.ok ? await response.json() : null
      };

      if (response.ok) {
        console.log(`✅ ${endpoint.name} - OK`);
      } else {
        console.log(`❌ ${endpoint.name} - ${response.status} ${response.statusText}`);
      }

    } catch (error) {
      console.error(`❌ ${endpoint.name} - Error:`, error.message);
      results[endpoint.name] = {
        status: 0,
        ok: false,
        error: error.message
      };
    }
  }

  return results;
};

/**
 * Display comprehensive connection diagnostics
 */
export const runConnectionDiagnostics = async () => {
  console.group('🔍 Running Connection Diagnostics...');
  
  // Basic connection test
  const connectionTest = await testBackendConnection();
  console.log('Connection Test Results:', connectionTest);
  
  // API endpoints test
  const apiTest = await testApiEndpoints();
  console.log('API Endpoints Test Results:', apiTest);
  
  // Environment info
  console.log('Environment Info:', {
    frontend_env: import.meta.env.MODE,
    api_base_url: import.meta.env.VITE_API_BASE_URL,
    determined_backend_url: BASE_URL,
    origin: window.location.origin,
    user_agent: navigator.userAgent.slice(0, 100) + '...'
  });
  
  console.groupEnd();
  
  return {
    connection: connectionTest,
    endpoints: apiTest,
    timestamp: new Date().toISOString()
  };
};

/**
 * Get suggested fixes based on connection issues
 * @param {Object} diagnostics - Results from runConnectionDiagnostics
 * @returns {Array} - Array of suggested fixes
 */
export const getSuggestedFixes = (diagnostics) => {
  const fixes = [];
  
  if (!diagnostics.connection.isConnected) {
    fixes.push({
      issue: 'Backend not reachable',
      fixes: [
        'Check if backend is deployed and running',
        'Verify backend URL in frontend configuration',
        'Check for CORS issues in browser console',
        'Ensure backend environment variables are set',
        'Check if backend service is healthy on hosting platform'
      ]
    });
  }
  
  if (diagnostics.connection.error?.includes('CORS')) {
    fixes.push({
      issue: 'CORS policy error',
      fixes: [
        'Update CORS_ORIGIN in backend .env file',
        'Add frontend URL to backend CORS allowlist',
        'Check if OPTIONS preflight requests are handled',
        'Ensure CORS middleware is properly configured'
      ]
    });
  }
  
  if (diagnostics.connection.responseTime > 10000) {
    fixes.push({
      issue: 'Slow response time',
      fixes: [
        'Backend server might be in sleep mode (Render free tier)',
        'Try making a few requests to wake up the server',
        'Consider upgrading hosting plan for better performance'
      ]
    });
  }
  
  return fixes;
};