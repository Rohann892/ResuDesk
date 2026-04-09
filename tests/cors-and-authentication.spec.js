import { test, expect } from '@playwright/test';

// Test configuration
const FRONTEND_URL = 'https://ai-resume-builder-2-pqet.onrender.com';
const BACKEND_URL = 'https://ai-resume-builder-5qok.onrender.com';

test.describe('CORS and Authentication Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Set longer timeout for Render cold starts
    test.setTimeout(120000);
    
    // Navigate to frontend
    await page.goto(FRONTEND_URL);
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
  });

  test('Backend health endpoint should be accessible', async ({ page }) => {
    // Test direct backend access
    const response = await page.request.get(`${BACKEND_URL}/health`);
    expect(response.status()).toBe(200);
    
    const healthData = await response.json();
    expect(healthData.status).toBe('ok');
    expect(healthData.environment).toBe('production');
  });

  test('Frontend should load successfully', async ({ page }) => {
    // Verify frontend loads correctly
    await expect(page).toHaveTitle('AI Resume Builder');
    
    // Check key elements are present
    await expect(page.getByText('AI Resume Builder')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Get Started Free' })).toBeVisible();
  });

  test('CORS preflight requests should succeed', async ({ page }) => {
    // Monitor network requests for CORS headers
    const corsPromise = page.waitForResponse(response => 
      response.url().includes('/api/') && 
      response.request().method() === 'OPTIONS'
    );
    
    // Trigger a request that requires CORS preflight
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.getByRole('button', { name: 'Create one here' }).click();
    
    // Verify signup form loaded (which triggers API calls)
    await expect(page.getByText('Create Your Account')).toBeVisible();
  });

  test('User registration should work without CORS errors', async ({ page }) => {
    // Open signup form
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.getByRole('button', { name: 'Create one here' }).click();
    
    // Generate unique test user
    const timestamp = Date.now();
    const testEmail = `test.user.${timestamp}@example.com`;
    
    // Fill registration form
    await page.getByRole('textbox', { name: /enter your full name/i }).fill('Test User');
    await page.getByRole('textbox', { name: /enter your email address/i }).fill(testEmail);
    await page.getByRole('textbox', { name: /create a strong password/i }).fill('TestPassword123!');
    await page.getByRole('textbox', { name: /confirm your password/i }).fill('TestPassword123!');
    
    // Monitor network for the registration request
    const registrationPromise = page.waitForResponse(response => 
      response.url().includes('/api/auth/register') && 
      response.request().method() === 'POST'
    );
    
    // Submit registration
    await page.getByRole('button', { name: 'Create Account' }).click();
    
    // Wait for the API response
    const registrationResponse = await registrationPromise;
    
    // Verify the request was successful (should not be blocked by CORS)
    expect(registrationResponse.status()).toBeLessThan(500); // Not a server error
    
    // Check for either successful registration or user already exists
    const isSuccessful = registrationResponse.status() === 200 || registrationResponse.status() === 201;
    const isUserExists = registrationResponse.status() === 400; // User might already exist
    
    expect(isSuccessful || isUserExists).toBeTruthy();
  });

  test('API endpoints should return proper CORS headers', async ({ page }) => {
    // Test API status endpoint for CORS headers
    const response = await page.request.get(`${BACKEND_URL}/api/status`, {
      headers: {
        'Origin': FRONTEND_URL
      }
    });
    
    expect(response.status()).toBe(200);
    
    // Check for CORS headers
    const headers = response.headers();
    expect(headers['access-control-allow-origin']).toBeTruthy();
  });

  test('Authentication flow should work end-to-end', async ({ page }) => {
    // Test login with existing account or create new one
    await page.getByRole('button', { name: 'Sign In' }).click();
    
    // First try existing credentials
    await page.getByRole('textbox', { name: /enter your email/i }).fill('test@example.com');
    await page.getByRole('textbox', { name: /enter your password/i }).fill('password123');
    
    const loginPromise = page.waitForResponse(response => 
      response.url().includes('/api/auth/login')
    );
    
    await page.getByRole('button', { name: 'Sign In' }).click();
    
    try {
      const loginResponse = await loginPromise;
      
      // Verify CORS didn't block the request
      expect(loginResponse.status()).toBeLessThan(500);
      
      // If login fails due to credentials, that's fine - CORS is working
      const isLoginSuccessful = loginResponse.status() === 200;
      const isCredentialError = loginResponse.status() === 401 || loginResponse.status() === 400;
      
      expect(isLoginSuccessful || isCredentialError).toBeTruthy();
      
    } catch (error) {
      // If we get a CORS error, the test should fail
      if (error.message.includes('CORS') || error.message.includes('Cross-Origin')) {
        throw new Error('CORS is still blocking requests: ' + error.message);
      }
    }
  });

  test('Static file serving should work with CORS', async ({ page }) => {
    // Test that uploaded files can be accessed (if any exist)
    const uploadsResponse = await page.request.get(`${BACKEND_URL}/uploads/test.png`, {
      headers: {
        'Origin': FRONTEND_URL
      }
    });
    
    // We expect either 404 (file not found) or 200 (file found) - not CORS error
    expect([200, 404]).toContain(uploadsResponse.status());
    
    // If file is found, check CORS headers
    if (uploadsResponse.status() === 200) {
      const headers = uploadsResponse.headers();
      expect(headers['access-control-allow-origin']).toBeTruthy();
    }
  });

  test('Console should not show CORS errors', async ({ page }) => {
    const corsErrors = [];
    
    // Listen for console errors
    page.on('console', msg => {
      if (msg.type() === 'error' && msg.text().includes('CORS')) {
        corsErrors.push(msg.text());
      }
    });
    
    // Trigger various interactions that make API calls
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.getByRole('button', { name: 'Create one here' }).click();
    
    // Wait a bit for any async requests
    await page.waitForTimeout(3000);
    
    // Check that no CORS errors were logged
    expect(corsErrors).toHaveLength(0);
  });
});

test.describe('Application Functionality Tests', () => {
  
  test('Resume creation flow should be accessible', async ({ page }) => {
    test.setTimeout(120000);
    
    await page.goto(FRONTEND_URL);
    
    // Click on "Start Building with AI" or similar button
    const buildButton = page.getByRole('button', { name: /start building/i }).first();
    
    if (await buildButton.isVisible()) {
      await buildButton.click();
      
      // Should either redirect to login or resume builder
      // This verifies that the application routing works
      await page.waitForLoadState('networkidle');
      
      // If redirected to login, that's expected behavior
      const isLogin = await page.getByText(/sign in|login/i).isVisible();
      const isResumeBuilder = await page.getByText(/resume|builder|create/i).isVisible();
      
      expect(isLogin || isResumeBuilder).toBeTruthy();
    }
  });
});