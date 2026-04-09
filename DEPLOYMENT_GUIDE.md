# 🚀 AI Resume Builder - Deployment Guide

This guide will help you properly deploy both frontend and backend so they work together.

## 🔍 Current Issue Analysis

The main problem is **URL mismatch** between frontend and backend:
- Frontend might be calling the wrong backend URL
- CORS configuration might not match the actual deployment URLs
- Backend and frontend URLs might be confused

## 📋 Step-by-Step Deployment Fix

### 1. 🎯 Identify Your Actual Deployment URLs

First, you need to know:
- **Backend URL**: Where your backend is deployed (e.g., `https://your-backend-app.onrender.com`)
- **Frontend URL**: Where your frontend is deployed (e.g., `https://your-frontend-app.onrender.com`)

### 2. 🔧 Update Backend Configuration

Update `backend/.env`:

```env
# CORS Configuration - ADD YOUR ACTUAL FRONTEND URL HERE
CORS_ORIGIN=https://your-actual-frontend-url.onrender.com
FRONTEND_URL=https://your-actual-frontend-url.onrender.com

# Other settings remain the same
NODE_ENV=production
PORT=4000
MONGO_URI=mongodb+srv://fukrainsaan0707:resume123@cluster0.mlha9ew.mongodb.net/RESUME
# ... rest of your config
```

### 3. 🎨 Update Frontend Configuration

Update `frontend/.env`:

```env
# Backend API URL - UPDATE WITH YOUR ACTUAL BACKEND URL
VITE_API_BASE_URL=https://your-actual-backend-url.onrender.com

# App Configuration
VITE_APP_NAME=AI Resume Builder
VITE_APP_VERSION=1.0.0
```

Also update `frontend/src/utils/apiPaths.jsx`:

```javascript
// Backend URL configuration
const PRODUCTION_BACKEND_URL = "https://your-actual-backend-url.onrender.com";
const DEVELOPMENT_BACKEND_URL = "http://localhost:4000";
```

### 4. 🔍 Test the Connection

1. **Deploy the backend first** with updated environment variables
2. **Test backend health**: Go to `https://your-backend-url.onrender.com/health`
   - Should return: `{"status":"ok","message":"Backend server is running"}`
3. **Deploy the frontend** with updated backend URL
4. **Open the frontend** and check browser console for connection logs

### 5. 🐛 Use the Built-in Debugger

The app now has a connection debugger:
- Look for a "🔧 Debug" button in the bottom-right corner
- Click it to test your backend connection
- It will show you exactly what's wrong and suggest fixes

## 🔧 Common Issues & Solutions

### Issue 1: "ERR_NETWORK" or "Backend server is unreachable"

**Cause**: Frontend trying to connect to wrong backend URL

**Solution**: 
1. Check your actual backend URL in the hosting platform
2. Update `VITE_API_BASE_URL` in frontend `.env`
3. Update `apiPaths.jsx` with correct backend URL

### Issue 2: CORS Policy Error

**Cause**: Backend CORS not configured for your frontend URL

**Solution**:
1. Add your frontend URL to `CORS_ORIGIN` in backend `.env`
2. Redeploy the backend
3. Wait a few minutes for the changes to take effect

### Issue 3: 502 Bad Gateway or 503 Service Unavailable

**Cause**: Backend not properly started or crashed

**Solution**:
1. Check backend logs in your hosting platform
2. Ensure all environment variables are set
3. Check if MongoDB connection is working
4. Verify the build succeeded

### Issue 4: Requests timeout

**Cause**: Render free tier puts services to sleep

**Solution**:
1. Make a few requests to wake up the backend
2. Consider upgrading to paid tier for production
3. Implement a ping service to keep backend awake

## 📊 Deployment Checklist

### Backend Deployment:
- [ ] Environment variables set correctly
- [ ] CORS_ORIGIN contains actual frontend URL
- [ ] MongoDB connection string is correct
- [ ] Gemini API key is set
- [ ] Build completed successfully
- [ ] Health endpoint responds: `/health`

### Frontend Deployment:
- [ ] VITE_API_BASE_URL points to actual backend
- [ ] apiPaths.jsx has correct backend URL
- [ ] Build completed successfully
- [ ] Can access the frontend URL

### Integration Test:
- [ ] Frontend loads without errors
- [ ] Login/registration works
- [ ] API calls succeed (check Network tab)
- [ ] No CORS errors in console
- [ ] Connection debugger shows "✅ Connected"

## 🚨 Emergency Quick Fix

If you need a quick fix and don't know the exact URLs:

1. **Find your backend URL**: Check your hosting platform dashboard
2. **Update frontend immediately**:
   ```bash
   # In frontend directory
   echo 'VITE_API_BASE_URL=https://your-backend-url-here' > .env
   ```
3. **Update backend CORS**:
   ```bash
   # In backend directory, update .env
   CORS_ORIGIN=https://your-frontend-url-here
   ```
4. **Redeploy both services**

## 🔍 Testing Your Deployment

1. **Backend Health Check**:
   ```bash
   curl https://your-backend-url.onrender.com/health
   ```

2. **Frontend Connection**: Open browser console and look for:
   ```
   🔧 Axios Instance Configuration:
   - Base URL: https://your-backend-url.onrender.com
   - Environment: production
   ```

3. **API Test**: Try registering a new account to test end-to-end functionality

## 📞 Getting Help

If you're still having issues:

1. **Check the connection debugger** in your frontend
2. **Look at browser console** for detailed error messages
3. **Check backend logs** in your hosting platform
4. **Use the health endpoints** to verify services are running

The debugger will give you specific error messages and suggested fixes based on the actual problem.

---

**Remember**: Both services need to be deployed and properly configured before they can communicate with each other. Start with the backend, then the frontend!