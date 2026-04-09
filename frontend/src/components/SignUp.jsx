import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../context/userContext";
import { validateEmail } from "../utils/helper";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";
import { 
  Eye, 
  EyeOff, 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  AlertCircle, 
  Loader2, 
  CheckCircle,
  UserPlus,
  Shield,
  Star,
  Sparkles,
  Award,
  Zap
} from "lucide-react";

const SignUp = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState("");
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    requirements: {
      length: false,
      uppercase: false,
      lowercase: false,
      number: false,
      special: false
    }
  });

  const { updateUser } = useContext(UserContext);
  const navigate = useNavigate();

  // Password strength checker
  const checkPasswordStrength = (password) => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };

    const score = Object.values(requirements).filter(Boolean).length;
    setPasswordStrength({ score, requirements });
  };

  // Enhanced validation
  const validateForm = () => {
    if (!fullName.trim()) {
      setError("Please enter your full name");
      return false;
    }

    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters long");
      return false;
    }

    if (!email) {
      setError("Please enter your email address");
      return false;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address");
      return false;
    }

    if (!password) {
      setError("Please enter a password");
      return false;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long");
      return false;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return false;
    }

    return true;
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    checkPasswordStrength(value);
  };

  const handleSignUp = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.REGISTER, {
        name: fullName.trim(),
        email: email.toLowerCase(),
        password,
      });

      const { token } = response.data;
      if (token) {
        localStorage.setItem("accessToken", token);
        localStorage.setItem("user", JSON.stringify({ name: fullName.trim(), email: email.toLowerCase() }));

        updateUser({ name: fullName.trim(), email: email.toLowerCase() });
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength.score === 0) return "bg-gray-200";
    if (passwordStrength.score <= 2) return "bg-red-400";
    if (passwordStrength.score <= 3) return "bg-yellow-400";
    if (passwordStrength.score <= 4) return "bg-blue-400";
    return "bg-green-400";
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength.score === 0) return "Enter password";
    if (passwordStrength.score <= 2) return "Weak";
    if (passwordStrength.score <= 3) return "Fair";
    if (passwordStrength.score <= 4) return "Good";
    return "Strong";
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50 relative overflow-hidden p-4">
      {/* Background Decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -right-1/2 w-96 h-96 bg-gradient-to-br from-emerald-200/40 to-teal-200/40 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-1/2 -left-1/2 w-96 h-96 bg-gradient-to-tr from-cyan-200/30 to-emerald-200/30 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-gradient-to-r from-teal-300/20 to-emerald-300/20 rounded-full blur-xl animate-bounce" style={{ animationDuration: '3s' }}></div>
        <div className="absolute bottom-1/4 right-1/4 w-24 h-24 bg-gradient-to-l from-emerald-300/20 to-cyan-300/20 rounded-full blur-lg animate-pulse delay-500"></div>
      </div>

      <div className="w-full max-w-lg mx-auto relative z-10">
        {/* Main SignUp Card */}
        <div className="bg-white/70 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl shadow-emerald-100/50 transform transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl">
          
          {/* Header Section */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-emerald-200/50">
                  <UserPlus className="w-10 h-10 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-r from-teal-400 to-cyan-500 rounded-full flex items-center justify-center">
                  <Sparkles className="w-3 h-3 text-white" />
                </div>
              </div>
            </div>
            <h1 className="text-3xl font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent mb-3">
              Create Your Account
            </h1>
            <p className="text-slate-600 font-medium text-lg">
              Join thousands building professional resumes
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
          <form onSubmit={handleSignUp} className="space-y-5">
            {/* Full Name Field */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-slate-700">
                Full Name
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User className={`w-5 h-5 transition-all duration-200 ${
                    focusedField === 'fullName' ? 'text-emerald-500 scale-110' : 'text-slate-400'
                  }`} />
                </div>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onFocus={() => setFocusedField('fullName')}
                  onBlur={() => setFocusedField('')}
                  className={`w-full pl-12 pr-4 py-4 bg-white/50 backdrop-blur border-2 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-0 placeholder-slate-400 ${
                    focusedField === 'fullName'
                      ? 'border-emerald-400 shadow-lg shadow-emerald-100 bg-white/80'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white/70'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  placeholder="Enter your full name"
                  required
                  disabled={isLoading}
                />
                {focusedField === 'fullName' && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-emerald-400/20 to-teal-400/20 pointer-events-none"></div>
                )}
              </div>
            </div>

            {/* Email Field */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-slate-700">
                Email Address
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className={`w-5 h-5 transition-all duration-200 ${
                    focusedField === 'email' ? 'text-emerald-500 scale-110' : 'text-slate-400'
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
                      ? 'border-emerald-400 shadow-lg shadow-emerald-100 bg-white/80'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white/70'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  placeholder="Enter your email address"
                  required
                  disabled={isLoading}
                />
                {focusedField === 'email' && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-emerald-400/20 to-teal-400/20 pointer-events-none"></div>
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
                    focusedField === 'password' ? 'text-emerald-500 scale-110' : 'text-slate-400'
                  }`} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField('')}
                  className={`w-full pl-12 pr-12 py-4 bg-white/50 backdrop-blur border-2 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-0 placeholder-slate-400 ${
                    focusedField === 'password'
                      ? 'border-emerald-400 shadow-lg shadow-emerald-100 bg-white/80'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white/70'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  placeholder="Create a strong password"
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
                    <EyeOff className="w-5 h-5 text-slate-400 hover:text-emerald-500 transition-colors" />
                  ) : (
                    <Eye className="w-5 h-5 text-slate-400 hover:text-emerald-500 transition-colors" />
                  )}
                </button>
                {focusedField === 'password' && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-emerald-400/20 to-teal-400/20 pointer-events-none"></div>
                )}
              </div>

              {/* Password Strength Indicator */}
              {password && (
                <div className="space-y-3 bg-white/50 backdrop-blur border border-slate-200/50 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-slate-200 rounded-full h-2.5">
                      <div 
                        className={`h-2.5 rounded-full transition-all duration-300 ${getPasswordStrengthColor()}`}
                        style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-bold text-slate-600 min-w-0">
                      {getPasswordStrengthText()}
                    </span>
                  </div>
                  
                  {/* Password Requirements */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {Object.entries(passwordStrength.requirements).map(([key, met]) => (
                      <div key={key} className={`flex items-center gap-1 ${met ? 'text-emerald-600' : 'text-slate-400'}`}>
                        <CheckCircle className={`w-3 h-3 ${met ? 'text-emerald-500' : 'text-slate-300'}`} />
                        <span className="truncate">
                          {key === 'length' && '8+ chars'}
                          {key === 'uppercase' && 'A-Z'}
                          {key === 'lowercase' && 'a-z'}
                          {key === 'number' && '0-9'}
                          {key === 'special' && '!@#'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-slate-700">
                Confirm Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className={`w-5 h-5 transition-all duration-200 ${
                    focusedField === 'confirmPassword' ? 'text-emerald-500 scale-110' : 'text-slate-400'
                  }`} />
                </div>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onFocus={() => setFocusedField('confirmPassword')}
                  onBlur={() => setFocusedField('')}
                  className={`w-full pl-12 pr-12 py-4 bg-white/50 backdrop-blur border-2 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-0 placeholder-slate-400 ${
                    focusedField === 'confirmPassword'
                      ? 'border-emerald-400 shadow-lg shadow-emerald-100 bg-white/80'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-white/70'
                  } ${confirmPassword && password !== confirmPassword ? 'border-red-300 bg-red-50/50' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
                  placeholder="Confirm your password"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center group-hover:scale-105 transition-transform"
                  disabled={isLoading}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-5 h-5 text-slate-400 hover:text-emerald-500 transition-colors" />
                  ) : (
                    <Eye className="w-5 h-5 text-slate-400 hover:text-emerald-500 transition-colors" />
                  )}
                </button>
                {focusedField === 'confirmPassword' && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-emerald-400/20 to-teal-400/20 pointer-events-none"></div>
                )}
              </div>
              {confirmPassword && password !== confirmPassword && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>Passwords do not match</span>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="relative w-full py-4 px-6 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white font-bold rounded-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-emerald-200/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 via-emerald-600 to-teal-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative flex items-center justify-center gap-3">
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-lg">Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span className="text-lg">Create Account</span>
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
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-100 to-teal-100 rounded-full flex items-center justify-center">
                <Zap className="w-4 h-4 text-emerald-500" />
              </div>
            </div>
            <div className="flex-1 border-t border-slate-200"></div>
          </div>

          {/* Footer */}
          <div className="text-center space-y-4">
            <p className="text-slate-600 font-medium">
              Already have an account?{" "}
              <button
                onClick={() => navigate("/login")}
                className="font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent hover:from-teal-600 hover:to-emerald-600 transition-all duration-200 focus:outline-none underline-offset-4 hover:underline"
                disabled={isLoading}
              >
                Sign in here
              </button>
            </p>
          </div>

          {/* Features highlight */}
          <div className="mt-6 pt-6 border-t border-slate-200/50">
            <div className="flex items-center justify-center gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <Award className="w-3 h-3 text-emerald-500" />
                <span>Professional</span>
              </div>
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-500" />
                <span>AI Enhanced</span>
              </div>
              <div className="flex items-center gap-1">
                <Shield className="w-3 h-3 text-blue-500" />
                <span>Secure</span>
              </div>
            </div>
          </div>

          {/* Terms */}
          <p className="text-xs text-slate-400 text-center mt-4">
            By creating an account, you agree to our{" "}
            <span className="text-emerald-600 hover:text-emerald-700 cursor-pointer">Terms of Service</span>
            {" "}and{" "}
            <span className="text-emerald-600 hover:text-emerald-700 cursor-pointer">Privacy Policy</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUp;