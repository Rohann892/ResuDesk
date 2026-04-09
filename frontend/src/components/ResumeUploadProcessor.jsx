import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Upload, 
  FileText, 
  AlertCircle, 
  CheckCircle, 
  Loader2, 
  X,
  Eye,
  Edit,
  Download,
  Save,
  Brain,
  Sparkles,
  RefreshCw
} from "lucide-react";
import { showSuccessToast, showErrorToast } from "./NotificationSystem";
import { extractAndParseResume } from "../utils/resumeExtractor";
import LoadingSpinner from "./LoadingSpinner";
import ResumeUploadLoadingAnimation from "./ResumeUploadLoadingAnimation";

const ResumeUploadProcessor = ({ onUploadSuccess, onClose }) => {
  const navigate = useNavigate();
  const [uploadState, setUploadState] = useState("idle"); // idle, uploading, parsing, success, error
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [validationDetails, setValidationDetails] = useState(null);

  // Enhanced file validation with detailed feedback
  const validateFile = (file) => {
    const validationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      fileInfo: {
        name: file.name,
        size: file.size,
        type: file.type,
        sizeFormatted: (file.size / (1024 * 1024)).toFixed(2) + " MB"
      }
    };

    // File type validation
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    
    const allowedExtensions = ['.pdf', '.doc', '.docx', '.txt'];
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
    
    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
      validationResult.isValid = false;
      validationResult.errors.push('Invalid file format. Please upload PDF, Word (DOC/DOCX), or text files.');
    }

    // File size validation (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      validationResult.isValid = false;
      validationResult.errors.push('File size exceeds 10MB limit. Please use a smaller file.');
    }

    // File size warning (over 5MB)
    if (file.size > 5 * 1024 * 1024) {
      validationResult.warnings.push('Large file detected. Processing may take longer.');
    }

    // Empty file check
    if (file.size === 0) {
      validationResult.isValid = false;
      validationResult.errors.push('File appears to be empty. Please select a valid resume file.');
    }

    // File name validation
    if (file.name.length > 100) {
      validationResult.warnings.push('File name is very long. Consider renaming for better organization.');
    }

    return validationResult;
  };

  // Handle file upload with enhanced UX
  const handleFileUpload = async (file) => {
    try {
      setUploadState("uploading");
      setUploadProgress(0);
      setErrorMessage("");
      setUploadedFile(file);

      // Validate file first
      const validation = validateFile(file);
      setValidationDetails(validation);

      if (!validation.isValid) {
        setUploadState("error");
        setErrorMessage(validation.errors.join(" "));
        return;
      }

      // Show warnings if any
      validation.warnings.forEach(warning => {
        showErrorToast(warning, { duration: 3000 });
      });

      // Step 1: File upload preparation
      setCurrentStep("Preparing file for upload...");
      setUploadProgress(5);
      await new Promise(resolve => setTimeout(resolve, 500));

      // Step 2: File validation
      setCurrentStep("Validating file format and size...");
      setUploadProgress(15);
      await new Promise(resolve => setTimeout(resolve, 300));

      // Step 3: Upload to server
      setCurrentStep("Uploading file to server...");
      setUploadProgress(25);
      await new Promise(resolve => setTimeout(resolve, 800));

      // Step 4: Parse document structure
      setUploadState("parsing");
      setCurrentStep("Parsing your resume and extracting details…");
      setUploadProgress(40);
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Step 5: AI Processing
      setCurrentStep("Analyzing content with AI...");
      setUploadProgress(60);
      await new Promise(resolve => setTimeout(resolve, 1200));

      // Step 6: Structure data
      setCurrentStep("Structuring extracted information...");
      setUploadProgress(80);
      
      // Extract and parse resume
      const resumeData = await extractAndParseResume(file);
      setExtractedData(resumeData);

      // Step 7: Final processing
      setCurrentStep("Finalizing data preparation...");
      setUploadProgress(95);
      await new Promise(resolve => setTimeout(resolve, 500));

      // Success
      setUploadProgress(100);
      setCurrentStep("Processing complete!");
      setUploadState("success");

      showSuccessToast("🎉 Resume uploaded and parsed successfully!");

      // Call success callback if provided
      if (onUploadSuccess) {
        onUploadSuccess(resumeData);
      }

    } catch (error) {
      console.error("Upload processing error:", error);
      setUploadState("error");
      
      let errorMsg = "Failed to process resume. ";
      
      if (error.message.includes('timeout')) {
        errorMsg += "Upload timeout. Please try with a smaller file or check your connection.";
      } else if (error.message.includes('Invalid file type')) {
        errorMsg += "Invalid file format. Please upload a PDF, Word document, or text file.";
      } else if (error.message.includes('File too large')) {
        errorMsg += "File is too large. Please use a file smaller than 10MB.";
      } else if (error.message.includes('parse') || error.message.includes('extract')) {
        errorMsg += "Couldn't parse your file. Please fill details manually.";
      } else {
        errorMsg += error.message || "Please try again or fill details manually.";
      }
      
      setErrorMessage(errorMsg);
      showErrorToast(errorMsg);
    }
  };

  // Handle drag and drop
  const handleDrop = (e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  // Handle file input change
  const handleFileInputChange = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  // Next actions after successful upload
  const handleNextAction = (action) => {
    if (!extractedData) return;

    switch (action) {
      case 'edit':
        // Navigate to editor with uploaded data
        navigate(`/resumes/${extractedData._id}?uploaded=true`);
        break;
      case 'preview':
        // Open preview modal or navigate to preview
        navigate(`/resumes/${extractedData._id}/preview`);
        break;
      case 'save-draft':
        // Data already saved during upload process
        showSuccessToast("Resume draft saved successfully!");
        if (onClose) onClose();
        break;
      case 'download':
        // Navigate to download page
        navigate(`/resumes/${extractedData._id}/export`);
        break;
      default:
        if (onClose) onClose();
    }
  };

  // Restart upload process
  const handleRestart = () => {
    setUploadState("idle");
    setUploadProgress(0);
    setCurrentStep("");
    setUploadedFile(null);
    setExtractedData(null);
    setErrorMessage("");
    setValidationDetails(null);
  };

  return (
    <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-600 via-purple-600 to-cyan-600 rounded-2xl flex items-center justify-center">
            {uploadState === "success" ? (
              <CheckCircle className="w-8 h-8 text-white" />
            ) : uploadState === "error" ? (
              <AlertCircle className="w-8 h-8 text-white" />
            ) : uploadState === "uploading" || uploadState === "parsing" ? (
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            ) : (
              <Upload className="w-8 h-8 text-white" />
            )}
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {uploadState === "success" 
            ? "Resume Processed Successfully!" 
            : uploadState === "error" 
              ? "Upload Error" 
              : "Upload Your Resume"}
        </h2>
        <p className="text-gray-600">
          {uploadState === "success" 
            ? "Your resume has been parsed and is ready for editing" 
            : uploadState === "error"
              ? "There was an issue processing your resume"
              : "Upload your existing resume and we'll extract all the details automatically"}
        </p>
      </div>

      {/* Upload Area - Only show when idle */}
      {uploadState === "idle" && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="border-2 border-dashed border-gray-300 rounded-2xl p-8 text-center hover:border-blue-500 transition-colors cursor-pointer relative"
        >
          <div className="space-y-4">
            <FileText className="w-12 h-12 text-gray-400 mx-auto" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Drag & drop your resume here
              </h3>
              <p className="text-gray-500 mb-4">
                or click to browse files
              </p>
              <label className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 cursor-pointer transition-colors">
                <Upload size={20} />
                Choose File
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
              </label>
            </div>
            <div className="text-sm text-gray-400">
              Supported formats: PDF, DOC, DOCX, TXT (Max 10MB)
            </div>
          </div>
        </div>
      )}

      {/* Progress Section */}
      {(uploadState === "uploading" || uploadState === "parsing") && (
        <div className="space-y-6">
          {/* File Info */}
          {uploadedFile && validationDetails && (
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-600" />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{uploadedFile.name}</div>
                  <div className="text-sm text-gray-500">{validationDetails.fileInfo.sizeFormatted}</div>
                </div>
              </div>
            </div>
          )}

          {/* Enhanced Loading Animation */}
          <ResumeUploadLoadingAnimation 
            progress={uploadProgress}
            currentStep={currentStep}
            uploadState={uploadState}
          />
        </div>
      )}

      {/* Success Section */}
      {uploadState === "success" && extractedData && (
        <div className="space-y-6">
          {/* Extracted Data Preview */}
          <div className="bg-green-50 rounded-xl p-6 border border-green-200">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-6 h-6 text-green-600 mt-1" />
              <div className="flex-1">
                <h3 className="font-semibold text-green-900 mb-2">Successfully Extracted Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-green-700 font-medium">Name: </span>
                    <span className="text-green-800">{extractedData.profileInfo?.fullName || "Not found"}</span>
                  </div>
                  <div>
                    <span className="text-green-700 font-medium">Email: </span>
                    <span className="text-green-800">{extractedData.contactInfo?.email || "Not found"}</span>
                  </div>
                  <div>
                    <span className="text-green-700 font-medium">Experience: </span>
                    <span className="text-green-800">{extractedData.workExperience?.length || 0} positions</span>
                  </div>
                  <div>
                    <span className="text-green-700 font-medium">Skills: </span>
                    <span className="text-green-800">{extractedData.skills?.length || 0} skills</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Next Actions */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-900">What would you like to do next?</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                onClick={() => handleNextAction('edit')}
                className="flex items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors group"
              >
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Edit className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-medium text-gray-900">Edit & Correct Details</div>
                  <div className="text-sm text-gray-600">Review and modify extracted information</div>
                </div>
              </button>

              <button
                onClick={() => handleNextAction('preview')}
                className="flex items-center gap-3 p-4 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors group"
              >
                <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Eye className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-medium text-gray-900">Preview Resume</div>
                  <div className="text-sm text-gray-600">See how your resume looks</div>
                </div>
              </button>

              <button
                onClick={() => handleNextAction('download')}
                className="flex items-center gap-3 p-4 bg-green-50 hover:bg-green-100 rounded-xl transition-colors group"
              >
                <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Download className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-medium text-gray-900">Download PDF</div>
                  <div className="text-sm text-gray-600">Export as professional PDF</div>
                </div>
              </button>

              <button
                onClick={() => handleNextAction('save-draft')}
                className="flex items-center gap-3 p-4 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors group"
              >
                <div className="w-10 h-10 bg-gray-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Save className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <div className="font-medium text-gray-900">Save Draft for Later</div>
                  <div className="text-sm text-gray-600">Continue editing another time</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Section */}
      {uploadState === "error" && (
        <div className="space-y-6">
          <div className="bg-red-50 rounded-xl p-6 border border-red-200">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-red-600 mt-1" />
              <div className="flex-1">
                <h3 className="font-semibold text-red-900 mb-2">Upload Failed</h3>
                <p className="text-red-800 mb-4">{errorMessage}</p>
                
                {validationDetails && validationDetails.errors.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-red-900">Issues found:</h4>
                    <ul className="list-disc list-inside space-y-1 text-sm text-red-700">
                      {validationDetails.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Fallback Options */}
          <div className="bg-gray-50 rounded-xl p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Alternative Options</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                onClick={handleRestart}
                className="flex items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
              >
                <RefreshCw className="w-5 h-5 text-blue-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Try Again</div>
                  <div className="text-sm text-gray-600">Upload a different file</div>
                </div>
              </button>

              <button
                onClick={() => navigate("/ai-generator")}
                className="flex items-center gap-3 p-4 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors"
              >
                <Brain className="w-5 h-5 text-purple-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Use AI Generator</div>
                  <div className="text-sm text-gray-600">Create from scratch with AI</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Button */}
      {onClose && (uploadState === "idle" || uploadState === "success") && (
        <div className="flex justify-center mt-8">
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <X size={16} />
            Close
          </button>
        </div>
      )}
    </div>
  );
};

export default ResumeUploadProcessor;