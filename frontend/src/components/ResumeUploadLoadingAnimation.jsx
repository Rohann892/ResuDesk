import React from "react";
import { Loader2, FileText, Brain, CheckCircle } from "lucide-react";

const ResumeUploadLoadingAnimation = ({ 
  progress = 0, 
  currentStep = "Processing...", 
  uploadState = "uploading" 
}) => {
  const steps = [
    { 
      id: "upload", 
      label: "Uploading file", 
      icon: FileText, 
      threshold: 25 
    },
    { 
      id: "parse", 
      label: "Parsing your resume and extracting details…", 
      icon: Brain, 
      threshold: 60 
    },
    { 
      id: "structure", 
      label: "Structuring data", 
      icon: CheckCircle, 
      threshold: 95 
    }
  ];

  const getStepStatus = (stepThreshold) => {
    if (progress >= stepThreshold) return "completed";
    if (progress >= stepThreshold - 20) return "active";
    return "pending";
  };

  return (
    <div className="flex flex-col items-center space-y-8 py-8">
      {/* Main Animation */}
      <div className="relative">
        <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center relative overflow-hidden">
          {/* Spinning background */}
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 border-r-purple-500 animate-spin"></div>
          
          {/* Content */}
          <div className="relative z-10">
            {uploadState === "parsing" ? (
              <Brain className="w-12 h-12 text-blue-600" />
            ) : (
              <FileText className="w-12 h-12 text-blue-600" />
            )}
          </div>

          {/* Progress ring */}
          <svg className="absolute inset-0 w-full h-full transform -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="60"
              stroke="rgba(59, 130, 246, 0.1)"
              strokeWidth="4"
              fill="none"
            />
            <circle
              cx="50%"
              cy="50%"
              r="60"
              stroke="url(#gradient)"
              strokeWidth="4"
              fill="none"
              strokeDasharray={`${2 * Math.PI * 60}`}
              strokeDashoffset={`${2 * Math.PI * 60 * (1 - progress / 100)}`}
              className="transition-all duration-500 ease-out"
            />
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="w-full max-w-md space-y-4">
        {steps.map((step, index) => {
          const status = getStepStatus(step.threshold);
          const IconComponent = step.icon;

          return (
            <div
              key={step.id}
              className={`flex items-center space-x-4 p-3 rounded-lg transition-all duration-300 ${
                status === "active"
                  ? "bg-blue-50 border border-blue-200"
                  : status === "completed"
                  ? "bg-green-50 border border-green-200"
                  : "bg-gray-50 border border-gray-200"
              }`}
            >
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  status === "completed"
                    ? "bg-green-500 text-white"
                    : status === "active"
                    ? "bg-blue-500 text-white"
                    : "bg-gray-300 text-gray-600"
                }`}
              >
                {status === "completed" ? (
                  <CheckCircle className="w-4 h-4" />
                ) : status === "active" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <IconComponent className="w-4 h-4" />
                )}
              </div>
              
              <div className="flex-1">
                <div
                  className={`text-sm font-medium ${
                    status === "completed"
                      ? "text-green-800"
                      : status === "active"
                      ? "text-blue-800"
                      : "text-gray-600"
                  }`}
                >
                  {step.label}
                </div>
              </div>

              {status === "completed" && (
                <CheckCircle className="w-5 h-5 text-green-500" />
              )}
            </div>
          );
        })}
      </div>

      {/* Current Step and Progress */}
      <div className="text-center space-y-2">
        <div className="text-lg font-semibold text-gray-800">
          {currentStep}
        </div>
        <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
          <span>{progress}% complete</span>
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full max-w-md">
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Encouraging text */}
      <div className="text-center max-w-sm">
        <p className="text-sm text-gray-500 leading-relaxed">
          {uploadState === "parsing" 
            ? "Our AI is carefully analyzing your resume to extract all important details like experience, skills, and education."
            : "Please wait while we process your resume. This usually takes just a few seconds."
          }
        </p>
      </div>
    </div>
  );
};

export default ResumeUploadLoadingAnimation;