// Comprehensive Error Handler Utility
// Provides centralized error handling for the application

/**
 * Extract meaningful error message from various error types
 * @param {Error} error - Error object from axios or other sources
 * @returns {string} - User-friendly error message
 */
export const getErrorMessage = (error) => {
  // Handle axios errors
  if (error.response) {
    // Server responded with error status
    const { status, data } = error.response;
    
    if (data && data.message) {
      return data.message;
    }
    
    switch (status) {
      case 400:
        return 'Bad request - Please check your input and try again.';
      case 401:
        return 'Authentication failed - Please log in again.';
      case 403:
        return 'Access denied - You do not have permission for this action.';
      case 404:
        return 'Resource not found - The requested item does not exist.';
      case 408:
        return 'Request timeout - Please try again.';
      case 429:
        return 'Too many requests - Please wait a moment before trying again.';
      case 500:
        return 'Server error - Please try again later.';
      case 502:
        return 'Service temporarily unavailable - Please try again later.';
      case 503:
        return 'Service unavailable - Please try again later.';
      default:
        return `Server error (${status}) - Please try again later.`;
    }
  } else if (error.request) {
    // Request was made but no response received
    return 'Network error - Please check your connection and try again.';
  } else if (error.code === 'ECONNABORTED') {
    // Request timeout
    return 'Request timeout - Please try again with a smaller file or check your connection.';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred.';
  }
};

/**
 * Handle resume-specific errors
 * @param {Error} error - Error from resume operations
 * @returns {string} - Resume-specific error message
 */
export const handleResumeError = (error) => {
  const message = getErrorMessage(error);
  
  // Add resume-specific context
  if (message.includes('file upload') || message.includes('parsing')) {
    return `Resume upload failed: ${message}`;
  } else if (message.includes('AI') || message.includes('generate')) {
    return `Resume generation failed: ${message}`;
  } else if (message.includes('network') || message.includes('connection')) {
    return `Connection error: ${message} The resume builder requires an active internet connection.`;
  }
  
  return message;
};

/**
 * Handle authentication errors
 * @param {Error} error - Auth-related error
 * @returns {string} - Auth-specific error message
 */
export const handleAuthError = (error) => {
  const message = getErrorMessage(error);
  
  if (error.response?.status === 401) {
    return 'Your session has expired. Please log in again.';
  } else if (error.response?.status === 403) {
    return 'Access denied. Please check your account permissions.';
  }
  
  return message;
};

/**
 * Handle payment-related errors
 * @param {Error} error - Payment error
 * @returns {string} - Payment-specific error message
 */
export const handlePaymentError = (error) => {
  const message = getErrorMessage(error);
  
  if (message.includes('payment') || message.includes('billing')) {
    return `Payment processing error: ${message}`;
  } else if (message.includes('subscription')) {
    return `Subscription error: ${message}`;
  }
  
  return `Payment system error: ${message}`;
};

/**
 * Check if error indicates backend unavailability
 * @param {Error} error - Error to check
 * @returns {boolean} - True if backend appears to be down
 */
export const isBackendDown = (error) => {
  return (
    error.code === 'ECONNREFUSED' ||
    error.code === 'ECONNABORTED' ||
    error.code === 'ENOTFOUND' ||
    !error.response ||
    error.response?.status === 502 ||
    error.response?.status === 503
  );
};

/**
 * Check if error is network-related
 * @param {Error} error - Error to check
 * @returns {boolean} - True if network error
 */
export const isNetworkError = (error) => {
  return (
    !error.response ||
    error.code === 'ECONNREFUSED' ||
    error.code === 'ECONNABORTED' ||
    error.code === 'ENOTFOUND' ||
    error.message?.toLowerCase().includes('network')
  );
};

/**
 * Retry configuration for different error types
 */
export const getRetryConfig = (error) => {
  if (isNetworkError(error)) {
    return {
      shouldRetry: true,
      maxRetries: 3,
      retryDelay: 1000,
      backoffMultiplier: 2
    };
  } else if (error.response?.status >= 500) {
    return {
      shouldRetry: true,
      maxRetries: 2,
      retryDelay: 2000,
      backoffMultiplier: 1.5
    };
  }
  
  return {
    shouldRetry: false,
    maxRetries: 0,
    retryDelay: 0,
    backoffMultiplier: 1
  };
};

/**
 * Log error with context for debugging
 * @param {string} context - Context where error occurred
 * @param {Error} error - Error object
 * @param {Object} additionalInfo - Additional debugging info
 */
export const logError = (context, error, additionalInfo = {}) => {
  console.group(`🚨 Error in ${context}`);
  console.error('Error:', error);
  console.error('Message:', getErrorMessage(error));
  console.error('Is Network Error:', isNetworkError(error));
  console.error('Is Backend Down:', isBackendDown(error));
  
  if (error.response) {
    console.error('Response Status:', error.response.status);
    console.error('Response Data:', error.response.data);
  }
  
  if (Object.keys(additionalInfo).length > 0) {
    console.error('Additional Info:', additionalInfo);
  }
  
  console.groupEnd();
};