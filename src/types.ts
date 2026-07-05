export interface JobRequirement {
  id: string;
  title: string;
  department: string;
  description: string;
  mustHaveSkills: string[];
  niceToHaveSkills: string[];
  minExperience: number; // in years
  education: string;
}

export interface CandidateResume {
  id: string;
  name: string;
  email: string;
  phone: string;
  textContent: string;
  fileName?: string;
  status: 'unscreened' | 'screening' | 'screened' | 'failed';
  uploadedAt: string;
}

export interface ScreeningResult {
  candidateId: string;
  jobId: string;
  overallScore: number; // 0 - 100
  experienceYears: number;
  experienceMatch: 'matches' | 'exceeds' | 'lacks';
  educationMatch: 'matches' | 'lacks';
  matchedMustHaveSkills: string[];
  missingMustHaveSkills: string[];
  matchedNiceToHaveSkills: string[];
  missingNiceToHaveSkills: string[];
  strengths: string[];
  gaps: string[];
  interviewQuestions: string[];
  recommendedAction: 'shortlist' | 'interview' | 'phone_screen' | 'reject';
  explanation: string;
  screenedAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
}
