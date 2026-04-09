import Resume from "../models/resumeModels.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { generateResumeWithGemini } from "../services/geminiAI.js";
import { parseResumeFromText } from "../services/resumeParsingService.js";
import { parseDocument, validateResumeFile, extractBasicInfo } from "../services/documentParser.js";

// Fix __dirname for ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to calculate resume completion percentage
const calculateResumeCompletion = (resumeData) => {
  if (!resumeData) return 0;

  const weights = {
    profileInfo: 25,
    contactInfo: 20,
    workExperience: 25,
    education: 15,
    skills: 10,
    projects: 5
  };

  let totalScore = 0;

  // Profile Info (25%)
  if (resumeData.profileInfo) {
    let profileScore = 0;
    if (resumeData.profileInfo.fullName?.trim()) profileScore += 8;
    if (resumeData.profileInfo.designation?.trim()) profileScore += 7;
    if (resumeData.profileInfo.summary?.trim() && resumeData.profileInfo.summary.length > 50) profileScore += 10;
    totalScore += Math.min(profileScore, weights.profileInfo);
  }

  // Contact Info (20%)
  if (resumeData.contactInfo) {
    let contactScore = 0;
    if (resumeData.contactInfo.email?.trim()) contactScore += 8;
    if (resumeData.contactInfo.phone?.trim()) contactScore += 6;
    if (resumeData.contactInfo.location?.trim()) contactScore += 6;
    totalScore += Math.min(contactScore, weights.contactInfo);
  }

  // Work Experience (25%)
  if (resumeData.workExperience?.length > 0) {
    const validExperiences = resumeData.workExperience.filter(exp =>
      exp.company?.trim() && exp.role?.trim() && exp.description?.trim()
    );
    const experienceScore = Math.min(validExperiences.length * 8, weights.workExperience);
    totalScore += experienceScore;
  }

  // Education (15%)
  if (resumeData.education?.length > 0) {
    const validEducation = resumeData.education.filter(edu =>
      edu.degree?.trim() && edu.institution?.trim()
    );
    const educationScore = Math.min(validEducation.length * 7, weights.education);
    totalScore += educationScore;
  }

  // Skills (10%)
  if (resumeData.skills?.length > 0) {
    const validSkills = resumeData.skills.filter(skill => skill.name?.trim());
    const skillsScore = Math.min(validSkills.length * 2, weights.skills);
    totalScore += skillsScore;
  }

  // Projects (5%)
  if (resumeData.projects?.length > 0) {
    const validProjects = resumeData.projects.filter(project =>
      project.title?.trim() && project.description?.trim()
    );
    const projectsScore = Math.min(validProjects.length * 2.5, weights.projects);
    totalScore += projectsScore;
  }

  return Math.round(Math.min(totalScore, 100));
};

// Create a new resume
const createResume = async (req, res) => {
  try {
    const {
      title,
      template,
      profileInfo,
      contactInfo,
      workExperience,
      education,
      skills,
      projects,
      certifications,
      languages,
      interests,
      completion
    } = req.body;

    // Calculate completion percentage
    const resumeData = {
      profileInfo,
      contactInfo,
      workExperience,
      education,
      skills,
      projects,
      certifications,
      languages,
      interests
    };
    const calculatedCompletion = calculateResumeCompletion(resumeData);

    const resume = new Resume({
      userId: req.user._id,
      title,
      template,
      profileInfo,
      contactInfo,
      workExperience,
      education,
      skills,
      projects,
      certifications,
      languages,
      interests,
      completion: completion || calculatedCompletion
    });

    await resume.save();

    res.status(201).json({
      message: "Resume created successfully",
      resumeId: resume._id,   // ✅ Send this explicitly
      resume
    });
  } catch (error) {
    res.status(500).json({ message: "Error creating resume", error: error.message });
  }
};


// Fetch all resumes of logged-in user
const getUserResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user._id });
    res.json(resumes);
  } catch (error) {
    res.status(500).json({ message: "Error fetching resumes", error: error.message });
  }
};

// Fetch a single resume by ID
const getResumeById = async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user._id });
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    res.json(resume);
  } catch (error) {
    res.status(500).json({ message: "Error fetching resume", error: error.message });
  }
};

// Update a resume
const updateResume = async (req, res) => {
  try {
    // Calculate completion percentage before updating
    const updatedData = { ...req.body };
    updatedData.completion = calculateResumeCompletion(updatedData);

    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updatedData,
      { new: true }
    );
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    res.json({ message: "Resume updated successfully", resume });
  } catch (error) {
    res.status(500).json({ message: "Error updating resume", error: error.message });
  }
};

// Upload resume image (dummy example: you can plug in multer or cloud storage here)
const uploadResumeImage = async (req, res) => {
  try {
    // Example: assume image URL/path comes in body
    const { imageUrl } = req.body;

    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { "profileInfo.profilePreviewUrl": imageUrl } },
      { new: true }
    );

    if (!resume) return res.status(404).json({ message: "Resume not found" });

    res.json({ message: "Image uploaded successfully", resume });
  } catch (error) {
    res.status(500).json({ message: "Error uploading image", error: error.message });
  }
};

// Delete a resume
const deleteResume = async (req, res) => {
  try {
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!resume) return res.status(404).json({ message: "Resume not found" });

    const uploadsFolder = path.join(__dirname, "../uploads");

    if (resume.thumbnailLink) {
  const oldThumbnailFilename = path.basename(resume.thumbnailLink);
  const oldThumbnailPath = path.join(uploadsFolder, oldThumbnailFilename);
  if (fs.existsSync(oldThumbnailPath)) {
    fs.unlinkSync(oldThumbnailPath);
  }

}

if (resume.profileInfo?.profilePreviewUrl) {
  const oldProfileFilename = path.basename(resume.profileInfo.profilePreviewUrl);
  const oldProfilePreviewPath = path.join(uploadsFolder, oldProfileFilename);
  if (fs.existsSync(oldProfilePreviewPath)) {
    fs.unlinkSync(oldProfilePreviewPath);
  }
}


    res.json({ message: "Resume deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting resume", error: error.message });
  }
};

// AI Resume Generation
const generateAIResume = async (req, res) => {
  try {
    const { userInput } = req.body;
    const userId = req.user._id;

    if (!userInput || userInput.trim().length === 0) {
      return res.status(400).json({ message: "User input is required for AI resume generation" });
    }

    console.log('Generating AI resume for user:', userId);
    console.log('User input:', userInput);

    // Generate resume using Gemini AI
    const aiGeneratedData = await generateResumeWithGemini(userInput);

    // Calculate completion for AI-generated data
    const calculatedCompletion = calculateResumeCompletion(aiGeneratedData);

    // Add user ID, completion, and timestamps
    const resumeData = {
      userId,
      ...aiGeneratedData,
      completion: calculatedCompletion,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Create the resume with AI-generated data
    const newResume = new Resume(resumeData);
    const savedResume = await newResume.save();

    console.log('AI resume generated successfully:', savedResume._id);

    res.status(201).json({
      message: "AI resume generated successfully",
      resume: savedResume
    });

  } catch (error) {
    console.error("Error generating AI resume:", error);
    res.status(500).json({
      message: "Failed to generate AI resume",
      error: error.message
    });
  }
};

// Enhanced Resume Upload and Parsing with AI
const uploadAndParseResume = async (req, res) => {
  try {
    const { resumeText, fileName } = req.body;
    const userId = req.user._id;

    if (!resumeText || resumeText.trim().length === 0) {
      return res.status(400).json({ message: "Resume content is required for parsing" });
    }

    console.log('Parsing uploaded resume for user:', userId);
    console.log('File name:', fileName);

    // Enhanced prompt for better resume parsing
    const parsingPrompt = `
Parse the following resume content and extract ALL information into a structured JSON format. Be very thorough and extract every piece of information available. If information is missing, use empty strings or empty arrays.

Resume Content:
${resumeText}

Please return a JSON object with the following exact structure:
{
  "title": "Extracted from filename or create professional title",
  "profileInfo": {
    "fullName": "Full name from resume",
    "designation": "Current job title or desired position",
    "summary": "Professional summary or objective"
  },
  "contactInfo": {
    "email": "Email address",
    "phone": "Phone number",
    "location": "City, State/Country",
    "linkedin": "LinkedIn profile URL",
    "github": "GitHub profile URL",
    "website": "Personal website or portfolio URL"
  },
  "workExperience": [
    {
      "jobTitle": "Position title",
      "companyName": "Company name",
      "startDate": "YYYY-MM format",
      "endDate": "YYYY-MM format or empty if current",
      "isCurrentJob": true/false,
      "location": "Job location",
      "responsibilities": [
        "Responsibility 1",
        "Responsibility 2"
      ],
      "achievements": [
        "Achievement 1",
        "Achievement 2"
      ]
    }
  ],
  "education": [
    {
      "degree": "Degree type and field",
      "institutionName": "School/University name",
      "location": "School location",
      "startDate": "YYYY-MM",
      "endDate": "YYYY-MM",
      "gpa": "GPA if mentioned",
      "achievements": ["Honor", "Award"]
    }
  ],
  "skills": [
    {
      "name": "Skill name",
      "level": 85,
      "category": "Technical/Soft/Language"
    }
  ],
  "projects": [
    {
      "title": "Project name",
      "description": "Project description",
      "technologies": ["Tech1", "Tech2"],
      "startDate": "YYYY-MM",
      "endDate": "YYYY-MM",
      "url": "Project URL if available"
    }
  ],
  "certifications": [
    {
      "name": "Certification name",
      "issuer": "Issuing organization",
      "date": "YYYY-MM",
      "credentialId": "ID if available",
      "url": "Verification URL if available"
    }
  ],
  "languages": [
    {
      "name": "Language name",
      "proficiency": "Native/Fluent/Conversational/Basic"
    }
  ],
  "interests": [
    "Interest 1",
    "Interest 2"
  ]
}

Extract ALL information available in the resume. Be thorough and accurate. If dates are in different formats, convert to YYYY-MM. For skills, assign appropriate levels (70-100 for strong skills, 50-70 for moderate, 30-50 for basic). Return only the JSON object, no additional text.`;

    // Generate parsed resume using Gemini AI
    const aiParsedData = await generateResumeWithGemini(parsingPrompt);

    // Add filename-based title if not provided
    if (!aiParsedData.title || aiParsedData.title === '') {
      const cleanFileName = fileName ? fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") : "Uploaded Resume";
      aiParsedData.title = cleanFileName + " - Parsed Resume";
    }

    // Calculate completion for parsed data
    const calculatedCompletion = calculateResumeCompletion(aiParsedData);

    // Add user ID, completion, and timestamps
    const resumeData = {
      userId,
      ...aiParsedData,
      completion: calculatedCompletion,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Create the resume with parsed data
    const newResume = new Resume(resumeData);
    const savedResume = await newResume.save();

    console.log('Resume parsed and saved successfully:', savedResume._id);

    res.status(201).json({
      message: "Resume uploaded and parsed successfully",
      resumeId: savedResume._id,
      resume: savedResume
    });

  } catch (error) {
    console.error("Error parsing uploaded resume:", error);
    res.status(500).json({
      message: "Failed to parse uploaded resume",
      error: error.message
    });
  }
};

// Enhanced File Upload and Parse Controller
const uploadResumeFile = async (req, res) => {
  try {
    const userId = req.user._id;
    const uploadedFile = req.file;

    console.log('Upload request received from user:', userId);
    console.log('Request headers:', req.headers);
    console.log('File upload details:', uploadedFile ? {
      originalname: uploadedFile.originalname,
      mimetype: uploadedFile.mimetype,
      size: uploadedFile.size,
      path: uploadedFile.path
    } : 'No file');

    if (!uploadedFile) {
      return res.status(400).json({ 
        success: false,
        message: "No file uploaded. Please select a resume file to upload." 
      });
    }

    // Validate the uploaded file
    const validation = validateResumeFile(uploadedFile);
    if (!validation.isValid) {
      console.error('File validation failed:', validation.error);
      
      // Clean up the uploaded file
      try {
        fs.unlinkSync(uploadedFile.path);
      } catch (cleanupError) {
        console.warn('Failed to cleanup invalid file:', cleanupError);
      }
      
      return res.status(400).json({ 
        success: false,
        message: validation.error 
      });
    }

    console.log('Processing resume upload for user:', userId);
    console.log('File details:', {
      originalName: uploadedFile.originalname,
      mimetype: uploadedFile.mimetype,
      size: uploadedFile.size
    });

    // Extract text content from the document
    let extractedText;
    try {
      extractedText = await parseDocument(uploadedFile);
    } catch (parseError) {
      console.error('Document parsing failed:', parseError);
      return res.status(400).json({ 
        success: false,
        message: `Failed to parse document: ${parseError.message}`,
        error: 'DOCUMENT_PARSE_FAILED'
      });
    }
    
    if (!extractedText || extractedText.trim().length < 50) {
      return res.status(400).json({ 
        success: false,
        message: "Could not extract meaningful content from the resume. Please ensure the file is not corrupted and contains readable text.",
        error: 'INSUFFICIENT_CONTENT'
      });
    }

    // Extract basic information for initial validation
    const basicInfo = extractBasicInfo(extractedText);
    
    console.log('Starting AI-powered resume parsing...');
    console.log(`Extracted text length: ${extractedText.length} characters`);
    console.log('First 500 characters of extracted text:');
    console.log(extractedText.substring(0, 500));

    // Use the dedicated parsing service for better results
    let parsedResumeData;
    try {
      parsedResumeData = await parseResumeFromText(extractedText, uploadedFile.originalname);
    } catch (aiError) {
      console.error('AI parsing failed:', aiError);
      return res.status(500).json({ 
        success: false,
        message: `AI parsing failed: ${aiError.message}`,
        error: 'AI_PARSING_FAILED'
      });
    }
    
    console.log('Parsing completed. Checking extracted data...');
    console.log('Profile info:', JSON.stringify(parsedResumeData.profileInfo, null, 2));
    console.log('Work experience count:', parsedResumeData.workExperience?.length || 0);
    console.log('Education count:', parsedResumeData.education?.length || 0);
    console.log('Skills count:', parsedResumeData.skills?.length || 0);

    // Calculate completion percentage
    const calculatedCompletion = calculateResumeCompletion(parsedResumeData);
    
    // Add metadata
    const resumeData = {
      userId,
      ...parsedResumeData,
      completion: calculatedCompletion,
      uploadedFileName: uploadedFile.originalname,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Create resume in database
    const newResume = new Resume(resumeData);
    const savedResume = await newResume.save();

    console.log('Resume uploaded and parsed successfully:', savedResume._id);

    res.status(201).json({
      success: true,
      message: "Resume uploaded and parsed successfully!",
      resumeId: savedResume._id,
      resume: savedResume,
      extractedInfo: {
        textLength: extractedText.length,
        detectedEmail: basicInfo.email[0] || null,
        detectedPhone: basicInfo.phone[0] || null,
        possibleName: basicInfo.possibleName || null
      }
    });

  } catch (error) {
    console.error("Resume upload error:", error);
    
    // Clean up uploaded file in case of error
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.warn('Failed to cleanup file after error:', cleanupError);
      }
    }
    
    res.status(500).json({
      success: false,
      message: "Failed to process uploaded resume",
      error: error.message
    });
  }
};

// Old helper functions removed - now using Gemini AI service

// All helper functions moved to Gemini AI service





export {
  createResume,
  getUserResumes,
  getResumeById,
  updateResume,
  uploadResumeImage,
  deleteResume,
  generateAIResume,
  uploadAndParseResume,
  uploadResumeFile
};
