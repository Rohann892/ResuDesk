import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../context/userContext";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";
import { validateEmail } from "../utils/helper";
import { 
  Eye, 
  EyeOff, 
  Mail, 
  Lock, 
  ArrowRight, 
  AlertCircle, 
  Loader2, 
  LogIn,
  Shield,
  CheckCircle,
  Star,
  Sparkles
} from "lucide-react";

const Login = () => {
  const navigate = useNavigate();
  const { updateUser } = useContext(UserContext);

  // State for form inputs
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState("");

  // Enhanced validation
  const validateForm = () => {
    if (!email.trim()) {
      setError("Please enter your email address");
      return false;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address");
      return false;
    }

    if (!password) {
      setError("Please enter your password");
      return false;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return false;
    }

    return true;
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const res = await axiosInstance.post(API_PATHS.AUTH.LOGIN, { 
        email: email.toLowerCase().trim(), 
        password 
      });

      if (res.data.token) {
        localStorage.setItem("accessToken", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        updateUser({ ...res.data.user, token: res.data.token });
        navigate("/dashboard");
      } else {
        setError("Invalid response from server");
      }
    } catch (err) {
      console.error("Login Error:", err);
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-cyan-50 relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -right-1/2 w-96 h-96 bg-gradient-to-br from-indigo-200/40 to-cyan-200/40 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-1/2 -left-1/2 w-96 h-96 bg-gradient-to-tr from-violet-200/30 to-indigo-200/30 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-gradient-to-r from-cyan-300/20 to-blue-300/20 rounded-full blur-xl animate-bounce" style={{ animationDuration: '3s' }}></div>
        <div className="absolute bottom-1/4 right-1/4 w-24 h-24 bg-gradient-to-l from-indigo-300/20 to-violet-300/20 rounded-full blur-lg animate-pulse delay-500"></div>
      </div>

      <div className="w-full max-w-md mx-auto p-4 relative z-10">
        {/* Main Login Card */}
        <div className="bg-white/70 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl shadow-indigo-100/50 transform transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl">
          
          {/* Header Section */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 via-purple-600 to-cyan-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-indigo-200/50">
                  <LogIn className="w-10 h-10 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full flex items-center justify-center">
                  <Shield className="w-3 h-3 text-white" />
                </div>
              </div>
            </div>
            <h1 className="text-3xl font-black bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 bg-clip-text text-transparent mb-3">
              Welcome Back
            </h1>
            <p className="text-slate-600 font-medium text-lg">
              Sign in to continue building amazing resumes
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6 p-4 bg-red-50/80 backdrop-blur border border-red-200/50 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="p-1 bg-red-100 rounded-full">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                </div>
                <p className="text-red-700 text-sm font-medium">{error}</p>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-slate-700">
                Email Address
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className={`w-5 h-5 transition-all duration-200 ${
                    focusedField === 'email' ? 'text-indigo-500 scale-110' : 'text-slate-400'
                  }`} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField('')}
                  className={`w-full pl-12 pr-4 py-4 bg-white/50 backdrop-blur border-2 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-0 placeholder-slate-400 ${
                    focusedField === 'email'
                      ? 'border-indigo-400 shadow-lg shadow-indigo-100 bg-white/80'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white/70'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  placeholder="Enter your email address"
                  required
                  disabled={isLoading}
                />
                {focusedField === 'email' && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-400/20 to-cyan-400/20 pointer-events-none"></div>
                )}
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-slate-700">
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className={`w-5 h-5 transition-all duration-200 ${
                    focusedField === 'password' ? 'text-indigo-500 scale-110' : 'text-slate-400'
                  }`} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField('')}
                  className={`w-full pl-12 pr-12 py-4 bg-white/50 backdrop-blur border-2 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-0 placeholder-slate-400 ${
                    focusedField === 'password'
                      ? 'border-indigo-400 shadow-lg shadow-indigo-100 bg-white/80'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white/70'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  placeholder="Enter your password"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center group-hover:scale-105 transition-transform"
                  disabled={isLoading}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5 text-slate-400 hover:text-indigo-500 transition-colors" />
                  ) : (
                    <Eye className="w-5 h-5 text-slate-400 hover:text-indigo-500 transition-colors" />
                  )}
                </button>
                {focusedField === 'password' && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-400/20 to-cyan-400/20 pointer-events-none"></div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="relative w-full py-4 px-6 bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 text-white font-bold rounded-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-indigo-200/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative flex items-center justify-center gap-3">
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-lg">Signing In...</span>
                  </>
                ) : (
                  <>
                    <span className="text-lg">Sign In</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </div>
            </button>
          </form>

          {/* Divider */}
          <div className="my-8 flex items-center">
            <div className="flex-1 border-t border-slate-200"></div>
            <div className="px-4">
              <div className="w-8 h-8 bg-gradient-to-r from-indigo-100 to-cyan-100 rounded-full flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-indigo-500" />
              </div>
            </div>
            <div className="flex-1 border-t border-slate-200"></div>
          </div>

          {/* Footer */}
          <div className="text-center space-y-4">
            <p className="text-slate-600 font-medium">
              Don't have an account?{" "}
              <button
                onClick={() => navigate("/signup")}
                className="font-bold bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent hover:from-cyan-600 hover:to-indigo-600 transition-all duration-200 focus:outline-none underline-offset-4 hover:underline"
                disabled={isLoading}
              >
                Create one here
              </button>
            </p>
          </div>

          {/* Features highlight */}
          <div className="mt-6 pt-6 border-t border-slate-200/50">
            <div className="flex items-center justify-center gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Secure Login</span>
              </div>
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-500" />
                <span>AI Powered</span>
              </div>
              <div className="flex items-center gap-1">
                <Shield className="w-3 h-3 text-blue-500" />
                <span>Data Protected</span>
              </div>
            </div>
          </div>

          {/* Terms */}
          <p className="text-xs text-slate-400 text-center mt-4">
            By signing in, you agree to our{" "}
            <span className="text-indigo-600 hover:text-indigo-700 cursor-pointer">Terms of Service</span>
            {" "}and{" "}
            <span className="text-indigo-600 hover:text-indigo-700 cursor-pointer">Privacy Policy</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;