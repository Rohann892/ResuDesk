import rateLimit from "express-rate-limit";

const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || `${15 * 60 * 1000}`, 10); // 15 minutes
const max = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "1000", 10); // Increased from 100 to 1000

export const globalLimiter = rateLimit({
  windowMs,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  // Skip health check endpoints to prevent 429 errors
  skip: (req) => {
    return req.path === '/health' || req.path === '/api/status' || req.path === '/';
  },
  message: {
    message: "Too many requests. Please try again later.",
  },
});

export const authLimiter = rateLimit({
  windowMs,
  max: parseInt(process.env.RATE_LIMIT_AUTH_MAX || "50", 10), // Increased from 10 to 50
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many auth attempts. Please try again later.",
  },
});

export const checkoutLimiter = rateLimit({
  windowMs,
  max: parseInt(process.env.RATE_LIMIT_CHECKOUT_MAX || "5", 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many checkout attempts. Please try again later.",
  },
});