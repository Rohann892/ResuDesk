import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import xssClean from 'xss-clean';
import { connectDB } from './config/db.js';
import userRouter from './routes/userRoutes.js';
import path from 'path';
import { fileURLToPath } from 'url';
import resumeRoutes from './routes/resumeRoutes.js';
import billingRoutes from './routes/billingRoutes.js';
import { globalLimiter, authLimiter } from './middleware/rateLimiters.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 4000;

// Enhanced CORS configuration for production deployment
const corsOptions = {
  origin: function (origin, callback) {
    console.log('CORS Origin Check:', origin); // Debug log

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    // Parse CORS_ORIGIN if it contains multiple URLs separated by commas
    const corsOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(url => url.trim()) : [];
    
    const allowedOrigins = [
      // Development origins
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:3000',
      'https://localhost:5173',
      'https://localhost:5174',
      // Environment-based origins
      ...corsOrigins, // Spread the parsed CORS origins
      process.env.FRONTEND_URL,
      // Production frontend URL - this is the main one we need
      'https://ai-resume-builder-1-moid.onrender.com',
      // Remove backend URL from CORS origins as it doesn't need to access itself
    ].filter(Boolean); // Remove undefined values

    console.log('Allowed Origins:', allowedOrigins); // Debug log

    if (allowedOrigins.indexOf(origin) !== -1) {
      console.log('✅ CORS: Origin allowed:', origin);
      callback(null, true);
    } else {
      // In development, allow all origins
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ CORS: Development mode - allowing origin:', origin);
        callback(null, true);
      } else {
        console.log('❌ CORS: Origin blocked:', origin);
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-auth-token',
    'Origin',
    'X-Requested-With',
    'Accept'
  ],
  exposedHeaders: ['x-auth-token']
};

// Security middleware
app.use(helmet());
app.use(mongoSanitize());
app.use(xssClean());

// Apply CORS middleware first
app.use(cors(corsOptions));

// Handle preflight requests explicitly before other middleware
app.options('*', cors(corsOptions));

// Add additional CORS debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path} from origin: ${req.get('Origin') || 'no origin'}`);
  next();
});

// Rate limiters
app.use(globalLimiter);

// Regular JSON parsing for other routes (webhooks handle their own parsing)
app.use((req, res, next) => {
  // Skip JSON parsing for Stripe webhooks (needs raw body)
  if (req.path === '/api/billing/stripe/webhook') {
    return next();
  }
  express.json({ limit: '10mb' })(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// connect db
connectDB();

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Backend server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

// API status endpoint
app.get('/api/status', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'API is running',
    services: {
      database: 'connected',
      ai: process.env.GEMINI_API_KEY ? 'configured' : 'not configured',
      cors: 'enabled'
    }
  });
});

// routes
app.use('/api/auth', authLimiter, userRouter);   // limit brute force
app.use('/api/resumes', resumeRoutes);
app.use('/api/billing', billingRoutes);

// ✅ serve uploads folder correctly with proper CORS
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res) => {
      res.setHeader('Access-Control-Allow-Origin', 'https://ai-resume-builder-2-pqet.onrender.com');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    },
  })
);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Global error handler:', err.stack);
  res.status(500).json({
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

if (process.env.NODE_ENV === 'production') {
  // Serve static frontend files
  app.use(express.static(path.join(__dirname, '../frontend/dist')));

  // Render frontend for any other unknown routes (React Router fallback)
  app.use('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '../frontend/dist', 'index.html'));
  });
} else {
  // Main route (development)
  app.get('/', (_, res) => {
    res.json({
      message: 'AI Resume Builder API is running!',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0'
    });
  });

  // 404 handler (development)
  app.use('*', (_, res) => {
    res.status(404).json({
      message: 'Route not found',
      availableRoutes: [
        'GET /',
        'GET /health',
        'POST /api/auth/register',
        'POST /api/auth/login'
      ]
    });
  });
}

// ✅ only ONE listen
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
