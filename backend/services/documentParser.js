import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
import mammoth from 'mammoth';
import fs from 'fs';
import path from 'path';

/**
 * Enhanced Document Parser Service
 * Extracts text content from PDF and Word documents
 */

/**
 * Parse uploaded document and extract text content
 * @param {Express.Multer.File} file - Uploaded file object
 * @returns {Promise<string>} - Extracted text content
 */
export const parseDocument = async (file) => {
  try {
    const filePath = file.path;
    const fileBuffer = fs.readFileSync(filePath);
    
    let extractedText = '';
    
    if (file.mimetype === 'application/pdf') {
      extractedText = await parsePDFDocument(fileBuffer);
    } else if (
      file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.mimetype === 'application/msword'
    ) {
      extractedText = await parseWordDocument(fileBuffer);
    } else if (file.mimetype === 'text/plain') {
      extractedText = fs.readFileSync(filePath, 'utf8');
    } else {
      throw new Error('Unsupported file format. Please upload PDF, Word, or text files.');
    }
    
    // Clean up uploaded file
    try {
      fs.unlinkSync(filePath);
    } catch (cleanupError) {
      console.warn('Failed to cleanup uploaded file:', cleanupError);
    }
    
    return extractedText;
    
  } catch (error) {
    console.error('Document parsing error:', error);
    throw new Error(`Failed to parse document: ${error.message}`);
  }
};

/**
 * Parse PDF document and extract text
 * @param {Buffer} buffer - File buffer
 * @returns {Promise<string>} - Extracted text
 */
const parsePDFDocument = async (buffer) => {
  try {
    const data = await pdfParse(buffer);
    
    if (!data.text || data.text.trim().length === 0) {
      throw new Error('No text content found in PDF file');
    }
    
    // Clean and normalize the extracted text
    const cleanedText = cleanTextContent(data.text);
    
    return cleanedText;
    
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error(`Failed to parse PDF: ${error.message}`);
  }
};

/**
 * Parse Word document and extract text
 * @param {Buffer} buffer - File buffer
 * @returns {Promise<string>} - Extracted text
 */
const parseWordDocument = async (buffer) => {
  try {
    const result = await mammoth.extractRawText({ buffer });
    
    if (!result.value || result.value.trim().length === 0) {
      throw new Error('No text content found in Word document');
    }
    
    // Log any warnings from mammoth
    if (result.messages && result.messages.length > 0) {
      console.warn('Word parsing warnings:', result.messages);
    }
    
    // Clean and normalize the extracted text
    const cleanedText = cleanTextContent(result.value);
    
    return cleanedText;
    
  } catch (error) {
    console.error('Word parsing error:', error);
    throw new Error(`Failed to parse Word document: ${error.message}`);
  }
};

/**
 * Clean and normalize extracted text content
 * @param {string} text - Raw extracted text
 * @returns {string} - Cleaned text
 */
const cleanTextContent = (text) => {
  if (!text) return '';
  
  return text
    // Normalize line breaks
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Remove excessive whitespace
    .replace(/[ \t]+/g, ' ')
    // Remove excessive line breaks (keep max 2 consecutive)
    .replace(/\n{3,}/g, '\n\n')
    // Trim each line
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n')
    // Final trim
    .trim();
};

/**
 * Validate file for resume parsing
 * @param {Express.Multer.File} file - Uploaded file
 * @returns {Object} - Validation result
 */
export const validateResumeFile = (file) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ];
  
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  if (!file) {
    return {
      isValid: false,
      error: 'No file uploaded'
    };
  }
  
  if (!allowedTypes.includes(file.mimetype)) {
    return {
      isValid: false,
      error: 'Invalid file type. Please upload PDF, Word, or text files only.'
    };
  }
  
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: 'File size too large. Maximum size is 10MB.'
    };
  }
  
  return {
    isValid: true,
    error: null
  };
};

/**
 * Extract key information patterns from text
 * @param {string} text - Resume text content
 * @returns {Object} - Extracted patterns
 */
export const extractBasicInfo = (text) => {
  const patterns = {
    email: /[\w\.-]+@[\w\.-]+\.\w+/gi,
    phone: /(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}/gi,
    linkedin: /(?:linkedin\.com\/in\/|linkedin\.com\/profile\/view\?id=)[\w\-_]+/gi,
    github: /(?:github\.com\/)[\w\-_]+/gi,
    website: /(?:https?:\/\/)?(?:www\.)?[\w\-_]+\.[\w\-_.]+/gi
  };
  
  const extracted = {};
  
  for (const [key, pattern] of Object.entries(patterns)) {
    const matches = text.match(pattern);
    extracted[key] = matches ? [...new Set(matches)] : [];
  }
  
  // Extract name (typically the first line or large text at the top)
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  const firstLine = lines[0] || '';
  
  // Simple name detection (words starting with capital letters, 2-4 words)
  const namePattern = /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/;
  extracted.possibleName = namePattern.test(firstLine.trim()) ? firstLine.trim() : '';
  
  return extracted;
};