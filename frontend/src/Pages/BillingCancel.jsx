import React from 'react';
import { XCircle, ArrowLeft, CreditCard, HelpCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BillingCancel = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center">
        {/* Cancel Icon */}
        <div className="mb-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="h-12 w-12 text-red-600" />
          </div>
        </div>

        {/* Cancel Message */}
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Payment Cancelled
        </h1>
        
        <p className="text-gray-600 mb-6">
          Your payment was cancelled or failed to process. No charges were made to your account.
        </p>

        {/* What happened */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-yellow-800 mb-2">What happened?</h3>
          <ul className="text-sm text-yellow-700 text-left space-y-1">
            <li>• Payment was cancelled during the process</li>
            <li>• Payment failed due to insufficient funds</li>
            <li>• Bank declined the transaction</li>
            <li>• Technical issue occurred</li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => navigate('/plans')}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transform hover:scale-105 transition-all duration-200 flex items-center justify-center"
          >
            <CreditCard className="h-5 w-5 mr-2" />
            Try Payment Again
          </button>
          
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition-colors duration-200 flex items-center justify-center"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Dashboard
          </button>
        </div>

        {/* Help Section */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500 mb-3">Need help with your payment?</p>
          <div className="flex justify-center space-x-4">
            <button
              onClick={() => window.open('mailto:support@airesume.com', '_blank')}
              className="inline-flex items-center text-sm text-purple-600 hover:text-purple-700"
            >
              <HelpCircle className="h-4 w-4 mr-1" />
              Contact Support
            </button>
          </div>
        </div>

        {/* Free Plan Option */}
        <div className="mt-6 bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-800 mb-2">
            <strong>Continue with Free Plan</strong>
          </p>
          <p className="text-xs text-blue-600">
            Create up to 3 resumes with basic features
          </p>
          <button
            onClick={() => navigate('/resumes')}
            className="mt-2 text-sm text-blue-600 hover:text-blue-700 underline"
          >
            Start with Free Plan →
          </button>
        </div>
      </div>
    </div>
  );
};

export default BillingCancel;