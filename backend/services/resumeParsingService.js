import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'your-gemini-api-key');

/**
 * Enhanced resume parsing service specifically for file uploads
 * @param {string} extractedText - Raw text extracted from resume file
 * @param {string} fileName - Original filename for context
 * @returns {Object} - Structured resume data
 */
export const parseResumeFromText = async (extractedText, fileName = '') => {
  try {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-pro",
      generationConfig: {
        temperature: 0.1, // Lower temperature for more consistent parsing
        topP: 0.8,
        maxOutputTokens: 4096,
      }
    });

    // Enhanced prompt for comprehensive line-by-line parsing
    const prompt = `Analyze this resume line by line and extract ALL information comprehensively. Parse every detail mentioned and structure it properly:

RESUME CONTENT:
${extractedText}

Instructions:
- Read through each line carefully
- Extract ALL dates, positions, companies, skills, achievements, and personal details
- Convert all date formats to YYYY-MM consistently  
- Parse bullet points and responsibilities thoroughly
- Extract contact information from any format
- Identify skills from context and assign realistic proficiency levels
- Extract projects, certifications, languages, and other sections completely
- If information spans multiple lines, combine it intelligently

Return JSON with this exact structure (extract actual data, use empty strings/arrays if not found):

{
  "title": "${fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ")} - Imported Resume",
  "profileInfo": {
    "fullName": "extract full name (usually at top)",
    "designation": "job title, target role, or professional headline", 
    "summary": "complete professional summary, objective, or profile description"
  },
  "contactInfo": {
    "email": "email address",
    "phone": "phone number (any format)",
    "location": "city, state/country",
    "linkedin": "linkedin profile URL or username",
    "github": "github profile URL or username", 
    "website": "portfolio, website, or personal URL"
  },
  "workExperience": [
    {
      "jobTitle": "exact position title",
      "companyName": "company/organization name", 
      "startDate": "YYYY-MM format",
      "endDate": "YYYY-MM format or empty if current",
      "isCurrentJob": true/false,
      "location": "job location if mentioned",
      "responsibilities": ["responsibility 1", "responsibility 2", "achievement 1"],
      "achievements": ["specific achievements with metrics if available"]
    }
  ],
  "education": [
    {
      "degree": "degree type and field of study",
      "institutionName": "school/university name",
      "location": "school location if mentioned",
      "startDate": "YYYY-MM format",
      "endDate": "YYYY-MM format", 
      "graduationYear": "YYYY",
      "gpa": "GPA if mentioned",
      "achievements": ["honors, awards, relevant coursework"]
    }
  ],
  "skills": [
    {
      "name": "skill name",
      "level": 70-95,
      "category": "Technical/Programming/Soft/Language/Tool"
    }
  ],
  "projects": [
    {
      "title": "project name",
      "description": "detailed project description", 
      "technologies": ["tech1", "tech2", "tech3"],
      "startDate": "YYYY-MM",
      "endDate": "YYYY-MM",
      "url": "project URL/demo/github link",
      "achievements": ["project outcomes or metrics"]
    }
  ],
  "certifications": [
    {
      "name": "certification title",
      "issuer": "issuing organization",
      "date": "YYYY-MM",
      "expirationDate": "YYYY-MM if applicable",
      "credentialId": "credential ID or certificate number",
      "url": "verification URL if available"
    }
  ],
  "languages": [
    {
      "name": "language name",
      "proficiency": "Native/Fluent/Professional/Conversational/Basic",
      "level": 90-95
    }
  ],
  "interests": ["hobby/interest 1", "hobby/interest 2", "activity 3"]
}

CRITICAL: Return ONLY the JSON object, no markdown formatting, no explanations, no extra text.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse the JSON response with better error handling
    let resumeData;
    try {
      // Clean the response and extract JSON
      let cleanedText = text.trim();
      
      // Remove markdown code blocks if present
      cleanedText = cleanedText.replace(/```json\s*/g, '').replace(/```\s*/g, '');
      
      // Find JSON object boundaries
      const jsonStart = cleanedText.indexOf('{');
      const jsonEnd = cleanedText.lastIndexOf('}');
      
      if (jsonStart !== -1 && jsonEnd !== -1) {
        const jsonString = cleanedText.substring(jsonStart, jsonEnd + 1);
        resumeData = JSON.parse(jsonString);
      } else {
        throw new Error('No JSON object found in response');
      }
      
      // Validate and clean the parsed data
      resumeData = validateAndCleanResumeData(resumeData);
      
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      console.log('Raw AI response:', text);
      
      // Try alternative parsing approaches
      resumeData = await tryAlternativeParsingApproaches(extractedText, fileName);
    }

    // Add metadata
    resumeData.template = {
      id: "01",
      theme: "professional"
    };

    return resumeData;

  } catch (error) {
    console.error('Resume parsing error:', error);
    
    // Fallback to basic regex-based parsing
    return parseResumeBasic(extractedText, fileName);
  }
};

/**
 * Alternative parsing approaches if AI parsing fails
 */
const tryAlternativeParsingApproaches = async (extractedText, fileName) => {
  try {
    // Try a simpler prompt
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    
    const simplePrompt = `Extract key information from this resume text and format as JSON:

${extractedText.substring(0, 2000)} // Limit text length

Please extract: name, email, phone, job titles, companies, education, and skills.
Return as valid JSON only.`;

    const result = await model.generateContent(simplePrompt);
    const response = await result.response;
    const text = response.text();
    
    const jsonMatch = text.match(/\{.*\}/s);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return convertToStandardFormat(parsed, fileName);
    }
    
    throw new Error('Alternative parsing also failed');
    
  } catch (error) {
    console.error('Alternative parsing failed:', error);
    return parseResumeBasic(extractedText, fileName);
  }
};

/**
 * Basic regex-based parsing as ultimate fallback
 */
const parseResumeBasic = (extractedText, fileName) => {
  console.log('Using basic regex-based parsing as fallback');
  
  const text = extractedText.toLowerCase();
  
  // Extract basic information using regex
  const emailMatch = extractedText.match(/[\w.-]+@[\w.-]+\.\w+/);
  const phoneMatch = extractedText.match(/(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  
  // Try to find name (usually at the beginning)
  const lines = extractedText.split('\n').filter(line => line.trim().length > 0);
  const nameCandidate = lines[0]?.trim() || '';
  
  // Extract skills
  const skillPatterns = [
    'javascript', 'python', 'java', 'react', 'angular', 'vue', 'node.js', 'html', 'css',
    'sql', 'mongodb', 'postgresql', 'aws', 'azure', 'docker', 'kubernetes', 'git'
  ];
  
  const foundSkills = skillPatterns
    .filter(skill => text.includes(skill))
    .map(skill => ({
      name: skill.charAt(0).toUpperCase() + skill.slice(1),
      level: Math.floor(Math.random() * 25) + 70
    }));

  return {
    title: fileName ? `${fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ")} - Imported Resume` : "Imported Resume",
    profileInfo: {
      fullName: nameCandidate,
      designation: "",
      summary: "Experienced professional with diverse skills and background."
    },
    contactInfo: {
      email: emailMatch ? emailMatch[0] : "",
      phone: phoneMatch ? phoneMatch[0] : "",
      location: "",
      linkedin: "",
      github: "",
      website: ""
    },
    workExperience: [{
      jobTitle: "",
      companyName: "",
      startDate: "",
      endDate: "",
      isCurrentJob: false,
      jobDescription: ""
    }],
    education: [{
      degree: "",
      institution: "",
      graduationYear: "",
      gpa: ""
    }],
    skills: foundSkills.length > 0 ? foundSkills : [
      { name: "Communication", level: 85 },
      { name: "Problem Solving", level: 80 },
      { name: "Teamwork", level: 85 }
    ],
    projects: [],
    certifications: [],
    languages: [{ name: "English", proficiency: "Professional" }],
    interests: [],
    template: {
      id: "01",
      theme: "professional"
    }
  };
};

/**
 * Validate and clean parsed resume data with enhanced structure support
 */
const validateAndCleanResumeData = (data) => {
  // Ensure all required fields exist with enhanced validation
  const cleanedData = {
    title: data.title || "Imported Resume",
    profileInfo: {
      fullName: data.profileInfo?.fullName || "",
      designation: data.profileInfo?.designation || "",
      summary: data.profileInfo?.summary || ""
    },
    contactInfo: {
      email: data.contactInfo?.email || "",
      phone: data.contactInfo?.phone || "",
      location: data.contactInfo?.location || "",
      linkedin: data.contactInfo?.linkedin || "",
      github: data.contactInfo?.github || "",
      website: data.contactInfo?.website || ""
    },
    workExperience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
    interests: Array.isArray(data.interests) ? data.interests : []
  };

  // Enhanced work experience validation and transformation
  if (Array.isArray(data.workExperience)) {
    cleanedData.workExperience = data.workExperience.map(exp => ({
      jobTitle: exp.jobTitle || exp.role || "",
      companyName: exp.companyName || exp.company || "",
      startDate: exp.startDate || "",
      endDate: exp.endDate || "",
      isCurrentJob: exp.isCurrentJob || false,
      location: exp.location || "",
      responsibilities: Array.isArray(exp.responsibilities) ? exp.responsibilities : 
                      (exp.jobDescription ? [exp.jobDescription] : [exp.description || ""]),
      achievements: Array.isArray(exp.achievements) ? exp.achievements : []
    }));
  }

  // Enhanced education validation
  if (Array.isArray(data.education)) {
    cleanedData.education = data.education.map(edu => ({
      degree: edu.degree || "",
      institutionName: edu.institutionName || edu.institution || "",
      location: edu.location || "",
      startDate: edu.startDate || "",
      endDate: edu.endDate || "",
      graduationYear: edu.graduationYear || edu.endDate?.substring(0, 4) || "",
      gpa: edu.gpa || "",
      achievements: Array.isArray(edu.achievements) ? edu.achievements : []
    }));
  }

  // Enhanced skills validation with categories
  if (Array.isArray(data.skills)) {
    cleanedData.skills = data.skills.map(skill => {
      const cleanedSkill = {
        name: skill.name || "",
        level: typeof skill.level === 'number' ? Math.min(Math.max(skill.level, 30), 100) : 80,
        category: skill.category || "Technical"
      };
      return cleanedSkill;
    });
  }

  // Enhanced projects validation
  if (Array.isArray(data.projects)) {
    cleanedData.projects = data.projects.map(project => ({
      title: project.title || project.name || "",
      description: project.description || "",
      technologies: Array.isArray(project.technologies) ? project.technologies : [],
      startDate: project.startDate || "",
      endDate: project.endDate || "",
      url: project.url || project.link || project.github || project.liveDemo || "",
      achievements: Array.isArray(project.achievements) ? project.achievements : []
    }));
  }

  // Enhanced certifications validation
  if (Array.isArray(data.certifications)) {
    cleanedData.certifications = data.certifications.map(cert => ({
      name: cert.name || cert.title || "",
      issuer: cert.issuer || cert.issuer || "",
      date: cert.date || cert.year || "",
      expirationDate: cert.expirationDate || "",
      credentialId: cert.credentialId || "",
      url: cert.url || ""
    }));
  }

  // Enhanced languages validation
  if (Array.isArray(data.languages)) {
    cleanedData.languages = data.languages.map(lang => ({
      name: lang.name || "",
      proficiency: lang.proficiency || "Professional",
      level: typeof lang.level === 'number' ? Math.min(Math.max(lang.level, 30), 100) : 
             (lang.proficiency === 'Native' ? 100 : 
              lang.proficiency === 'Fluent' ? 95 : 
              lang.proficiency === 'Professional' ? 85 : 
              lang.proficiency === 'Conversational' ? 70 : 60)
    }));
  }

  return cleanedData;
};

/**
 * Convert non-standard format to our standard format
 */
const convertToStandardFormat = (parsed, fileName) => {
  // This function handles cases where AI returns data in different structure
  const standardFormat = validateAndCleanResumeData({
    title: fileName ? `${fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ")} - Imported Resume` : "Imported Resume",
    profileInfo: {
      fullName: parsed.name || parsed.fullName || "",
      designation: parsed.title || parsed.position || parsed.designation || "",
      summary: parsed.summary || parsed.objective || ""
    },
    contactInfo: {
      email: parsed.email || "",
      phone: parsed.phone || "",
      location: parsed.location || parsed.address || "",
      linkedin: parsed.linkedin || "",
      github: parsed.github || "",
      website: parsed.website || ""
    },
    workExperience: parsed.experience || parsed.workExperience || [],
    education: parsed.education || [],
    skills: parsed.skills || [],
    projects: parsed.projects || [],
    certifications: parsed.certifications || [],
    languages: parsed.languages || [],
    interests: parsed.interests || []
  });

  return standardFormat;
};