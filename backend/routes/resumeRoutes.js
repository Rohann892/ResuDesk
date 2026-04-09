import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { enforcePlanLimits } from "../middleware/planMiddleware.js";
import {
  createResume,
  getUserResumes,
  getResumeById,
  updateResume,
  uploadResumeImage,
  deleteResume,
  generateAIResume,
  uploadAndParseResume,
  uploadResumeFile,
} from "../controllers/resumeController.js";
import upload from "../middleware/uploadMiddleware.js";
import {
  uploadResumeFile as resumeFileUpload,
  handleResumeUploadError,
} from "../middleware/resumeUploadMiddleware.js";

const resumeRouter = express.Router();

// Create new resume (enforce plan limit)
resumeRouter.post("/", protect, enforcePlanLimits, createResume);

// Get all resumes of logged-in user
resumeRouter.get("/", protect, getUserResumes);

// Get resume by ID
resumeRouter.get("/:id", protect, getResumeById);

// Update resume
resumeRouter.put("/:id", protect, updateResume);

// Upload resume image(s)
const uploadFields = upload.fields([
  { name: "thumbnail", maxCount: 1 },
  { name: "profileImage", maxCount: 1 },
]);

resumeRouter.post("/:id/upload-images", protect, uploadFields, uploadResumeImage);

// Delete resume
resumeRouter.delete("/:id", protect, deleteResume);

// AI Resume Generation (creating a resume as a result — enforce limit)
resumeRouter.post("/ai-generate", protect, enforcePlanLimits, generateAIResume);

// Resume Upload and Parse (text-based) — results in a new resume, enforce
resumeRouter.post("/upload-parse", protect, enforcePlanLimits, uploadAndParseResume);

// Resume File Upload and Parse (file-based) — results in a new resume, enforce
resumeRouter.post(
  "/upload-file",
  protect,
  enforcePlanLimits,
  resumeFileUpload,
  handleResumeUploadError,
  uploadResumeFile
);

export default resumeRouter;
