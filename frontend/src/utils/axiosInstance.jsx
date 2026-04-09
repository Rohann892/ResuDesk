import axios from "axios";
import { BASE_URL } from "./apiPaths";

// Add connection debugging
console.log('🔧 Axios Instance Configuration:');
console.log('- Base URL:', BASE_URL);
console.log('- Environment:', import.meta.env.MODE);
console.log('- Explicit API URL from env:', import.meta.env.VITE_API_BASE_URL);

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // Increased timeout for backend cold starts and file processing
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});



// request interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken");
    if (accessToken) {
      config.headers["x-auth-token"] = accessToken; // Backend expects x-auth-token, not Bearer
    }



    return config;
  },
  (error) => Promise.reject(error)
);

// response interceptor
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('Axios interceptor error:', error);
    
    if (error.response) {
      // Server responded with error status
      console.error('Response error:', error.response.status, error.response.data);
      
      if (error.response.status === 401) {
        // Only redirect to login if we're not already on login/signup pages
        const currentPath = window.location.pathname;
        if (currentPath !== '/' && currentPath !== '/signup' && currentPath !== '/login') {
          // Clear stored auth data
          localStorage.removeItem("accessToken");
          localStorage.removeItem("user");
          window.location.href = "/";
        }
      }
    } else if (error.request) {
      // Request was made but no response received
      console.error('Network error - no response received:', error.request);
      console.error('Attempted URL:', error.config?.url);
      console.error('Request method:', error.config?.method);
      console.error('Base URL:', BASE_URL);
      
      // Specific error messages based on error type
      if (error.code === 'ERR_NETWORK') {
        error.message = `Backend server is unreachable at ${BASE_URL}. Please check if the backend is running.`;
      } else if (error.code === 'ECONNABORTED') {
        error.message = 'Request timeout - The server took too long to respond.';
      } else {
        error.message = `Network error connecting to ${BASE_URL} - Please check your connection and backend status.`;
      }
    } else {
      // Something else happened
      console.error('Request setup error:', error.message);
      console.error('Config:', error.config);
    }
    
    return Promise.reject(error);
  }
);

export default axiosInstance;
