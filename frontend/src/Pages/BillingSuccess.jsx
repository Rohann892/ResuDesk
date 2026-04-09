import React, { useEffect, useState } from 'react';
import { CheckCircle, Crown, ArrowRight, Download, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/userContext';

const BillingSuccess = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    setShowConfetti(true);
    // Remove confetti after animation
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 flex items-center justify-center p-4">
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-10">
          <div className="confetti-animation">
            {[...Array(50)].map((_, i) => (
              <div
                key={i}
                className="confetti-piece"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 3}s`,
                  backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'][Math.floor(Math.random() * 5)]
                }}
              />
            ))}
          </div>
        </div>
      )}

      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center relative overflow-hidden">
        {/* Success Icon */}
        <div className="mb-6 relative">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
          <Crown className="h-8 w-8 text-yellow-500 absolute -top-2 -right-2 animate-pulse" />
        </div>

        {/* Success Message */}
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          🎉 Payment Successful!
        </h1>
        
        <p className="text-lg text-gray-600 mb-6">
          Welcome to <span className="font-semibold text-purple-600">Lifetime Premium!</span>
        </p>

        {/* Features Unlocked */}
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">✨ You now have access to:</h3>
          <ul className="text-sm text-gray-600 space-y-2">
            <li className="flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
              Unlimited Resume Creation
            </li>
            <li className="flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
              Premium Templates & Themes
            </li>
            <li className="flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
              AI-Powered Content Generation
            </li>
            <li className="flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
              High-Quality PDF Export
            </li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => navigate('/resumes')}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transform hover:scale-105 transition-all duration-200 flex items-center justify-center"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Your First Resume
          </button>
          
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition-colors duration-200 flex items-center justify-center"
          >
            Go to Dashboard
            <ArrowRight className="h-5 w-5 ml-2" />
          </button>
        </div>

        {/* User Info */}
        {user && (
          <div className="mt-6 text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
            <p>Plan activated for: <span className="font-semibold">{user.email}</span></p>
            <p className="mt-1">Plan: <span className="font-semibold text-purple-600">Lifetime Premium</span></p>
          </div>
        )}
      </div>

      <style jsx>{`
        .confetti-animation {
          position: relative;
          width: 100%;
          height: 100%;
        }
        
        .confetti-piece {
          position: absolute;
          width: 10px;
          height: 10px;
          animation: confetti-fall 3s linear infinite;
        }
        
        @keyframes confetti-fall {
          0% {
            transform: translateY(-100vh) rotateZ(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotateZ(360deg);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default BillingSuccess;