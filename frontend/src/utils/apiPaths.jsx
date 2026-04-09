// Backend URL configuration with fallback handling
// UPDATE THIS WITH YOUR ACTUAL BACKEND DEPLOYMENT URL
const PRODUCTION_BACKEND_URL = "https://ai-resume-builder-5qok.onrender.com"; // Replace with actual backend URL
const DEVELOPMENT_BACKEND_URL = "http://localhost:4000";

// Determine the correct backend URL
const determineBackendUrl = () => {
  // Check if we have an explicit environment variable set
  if (import.meta.env.VITE_API_BASE_URL) {
    console.log('Using API_BASE_URL from env:', import.meta.env.VITE_API_BASE_URL);
    return import.meta.env.VITE_API_BASE_URL;
  }
  
  // Check build mode
  if (import.meta.env.MODE === 'production') {
    console.log('Using production backend URL:', PRODUCTION_BACKEND_URL);
    return PRODUCTION_BACKEND_URL;
  }
  
  // Development mode - try local first, fallback to production if needed
  console.log('Using development backend URL:', DEVELOPMENT_BACKEND_URL);
  return DEVELOPMENT_BACKEND_URL;
};

export const BASE_URL = determineBackendUrl();

// routes used for frontend
export const API_PATHS = {
  AUTH: {
    LOGIN: `${BASE_URL}/api/auth/login`,
    REGISTER: `${BASE_URL}/api/auth/register`,
    GET_PROFILE: `${BASE_URL}/api/auth/profile`,
    USER: `${BASE_URL}/api/auth`,
  },

  RESUMES: {
    CREATE: `${BASE_URL}/api/resumes`,             // POST → create new resume
    GET_ALL: `${BASE_URL}/api/resumes`,            // GET → fetch all resumes
    GET_BY_ID: (id) => `${BASE_URL}/api/resumes/${id}`,   // GET → fetch single resume by ID
    UPDATE: (id) => `${BASE_URL}/api/resumes/${id}`,      // PUT/PATCH → update resume by ID
    DELETE: (id) => `${BASE_URL}/api/resumes/${id}`,      // DELETE → delete resume by ID
    UPLOAD_IMAGES: (id) => `${BASE_URL}/api/resumes/${id}/upload-images`, // POST/PUT → upload images
    AI_GENERATE: `${BASE_URL}/api/resumes/ai-generate`,   // POST → AI generate resume
    UPLOAD_PARSE: `${BASE_URL}/api/resumes/upload-parse`, // POST → upload text and parse
    UPLOAD_FILE: `${BASE_URL}/api/resumes/upload-file`,   // POST → upload file and parse
  },

  BILLING: {
    STRIPE_CHECKOUT: `${BASE_URL}/api/billing/stripe/checkout`,     // POST → create Stripe checkout
    RAZORPAY_CHECKOUT: `${BASE_URL}/api/billing/razorpay/checkout`, // POST → create Razorpay order
    RAZORPAY_VERIFY: `${BASE_URL}/api/billing/razorpay/verify`,     // POST → verify Razorpay payment
    RAZORPAY_CONFIG: `${BASE_URL}/api/billing/razorpay/config`,     // GET → check Razorpay configuration
    START_TRIAL: `${BASE_URL}/api/billing/start-trial`,             // POST → start free trial
    GET_SUBSCRIPTION: `${BASE_URL}/api/billing/subscription`,       // GET → get subscription info
    SUBSCRIPTION: `${BASE_URL}/api/billing/subscription`,           // GET → get subscription info (alias)
    CANCEL: `${BASE_URL}/api/billing/cancel`,                       // POST → cancel subscription
    HISTORY: `${BASE_URL}/api/billing/history`,                     // GET → billing history
  },
};
