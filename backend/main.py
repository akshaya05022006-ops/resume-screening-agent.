from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import os
import json
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Load local environment variables
load_dotenv()

app = FastAPI(
    title="Resume Screening Agent Backend",
    description="Python FastAPI backend powered by Gemini 2.5/3.5 Flash for screening resumes against job requirements.",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Gemini Client lazily
def get_gemini_client():
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500, 
            detail="GEMINI_API_KEY environment variable is not defined. Please check your config."
        )
    return genai.Client(api_key=api_key)


# --- REQUEST & RESPONSE SCHEMAS ---

class JobRequirement(BaseModel):
    id: str
    title: str
    department: str
    description: str
    mustHaveSkills: List[str]
    niceToHaveSkills: List[str]
    minExperience: int
    education: str

class CandidateResume(BaseModel):
    id: str
    name: str
    email: str
    phone: str
    textContent: str
    fileName: Optional[str] = None
    status: str
    uploadedAt: str

class ScreenRequest(BaseModel):
    job: JobRequirement
    candidate: CandidateResume

class ScreeningResultResponse(BaseModel):
    overallScore: int
    experienceYears: float
    experienceMatch: str  # 'matches' | 'exceeds' | 'lacks'
    educationMatch: str   # 'matches' | 'lacks'
    matchedMustHaveSkills: List[str]
    missingMustHaveSkills: List[str]
    matchedNiceToHaveSkills: List[str]
    missingNiceToHaveSkills: List[str]
    strengths: List[str]
    gaps: List[str]
    interviewQuestions: List[str]
    recommendedAction: str  # 'shortlist' | 'interview' | 'phone_screen' | 'reject'
    explanation: str

class ChatMessage(BaseModel):
    id: str
    sender: str  # 'user' | 'agent'
    text: str
    timestamp: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    job: Optional[JobRequirement] = None
    candidates: Optional[List[CandidateResume]] = None
    results: Optional[List[Dict[str, Any]]] = None


# --- ENDPOINTS ---

@app.get("/")
def read_root():
    return {"status": "online", "message": "Resume Screening Agent API is operational."}


@app.post("/api/screen", response_model=ScreeningResultResponse)
def screen_resume(payload: ScreenRequest):
    job = payload.job
    candidate = payload.candidate
    
    try:
        client = get_gemini_client()
        
        prompt = f"""
You are an expert HR Resume Screening Agent. Your task is to perform an objective, detailed screening of the candidate's resume content against the provided Job Requirements.

=== JOB REQUIREMENTS ===
Title: {job.title}
Department: {job.department}
Description: {job.description}
Must-Have Skills: {", ".join(job.mustHaveSkills)}
Nice-To-Have Skills: {", ".join(job.niceToHaveSkills)}
Minimum Experience Required: {job.minExperience} years
Required Education: {job.education}

=== CANDIDATE RESUME ===
Name: {candidate.name}
Email: {candidate.email}
Phone: {candidate.phone}
Content:
{candidate.textContent}

=== INSTRUCTIONS ===
1. Calculate an objective Overall Score (0-100) based on how well the candidate matches the requirements, prioritizing Must-Have Skills and Experience.
2. Estimate the candidate's professional Experience Years from the history.
3. Compare the candidate's education and experience against requirements.
4. Extract list of present/matched Must-Have Skills and present/matched Nice-To-Have Skills.
5. Identify Missing Must-Have and Missing Nice-To-Have skills based on your analysis.
6. Provide exactly 3 key strengths, 3 gaps/weaknesses relative to requirements, and 3 interview questions customized to explore those gaps.
7. Recommend next step action: "shortlist" (exceptional fits), "interview" (strong match), "phone_screen" (borderline or requires checking some gaps), or "reject" (clearly unqualified).
8. Write a clear, professional explanation paragraph of your evaluation.
"""

        # Call Gemini with structured output schemas
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=types.Schema(
                    type=types.Type.OBJECT,
                    properties={
                        "overallScore": types.Schema(type=types.Type.INTEGER, description="Score out of 100 based on fit criteria."),
                        "experienceYears": types.Schema(type=types.Type.NUMBER, description="Estimate of the candidate's professional years of experience."),
                        "experienceMatch": types.Schema(type=types.Type.STRING, description="Must be 'matches', 'exceeds', or 'lacks'."),
                        "educationMatch": types.Schema(type=types.Type.STRING, description="Must be 'matches' or 'lacks'."),
                        "matchedMustHaveSkills": types.Schema(type=types.Type.ARRAY, items=types.Schema(type=types.Type.STRING)),
                        "missingMustHaveSkills": types.Schema(type=types.Type.ARRAY, items=types.Schema(type=types.Type.STRING)),
                        "matchedNiceToHaveSkills": types.Schema(type=types.Type.ARRAY, items=types.Schema(type=types.Type.STRING)),
                        "missingNiceToHaveSkills": types.Schema(type=types.Type.ARRAY, items=types.Schema(type=types.Type.STRING)),
                        "strengths": types.Schema(type=types.Type.ARRAY, items=types.Schema(type=types.Type.STRING), description="Exactly 3 key professional strengths."),
                        "gaps": types.Schema(type=types.Type.ARRAY, items=types.Schema(type=types.Type.STRING), description="Exactly 3 core skill or alignment gaps."),
                        "interviewQuestions": types.Schema(type=types.Type.ARRAY, items=types.Schema(type=types.Type.STRING), description="Exactly 3 gap-probing questions."),
                        "recommendedAction": types.Schema(type=types.Type.STRING, description="Recommendation: 'shortlist', 'interview', 'phone_screen', or 'reject'."),
                        "explanation": types.Schema(type=types.Type.STRING, description="Comprehensive screening summary narrative.")
                    },
                    required=[
                        "overallScore", "experienceYears", "experienceMatch", "educationMatch",
                        "matchedMustHaveSkills", "missingMustHaveSkills", "matchedNiceToHaveSkills", "missingNiceToHaveSkills",
                        "strengths", "gaps", "interviewQuestions", "recommendedAction", "explanation"
                    ]
                )
            )
        )
        
        if not response.text:
            raise HTTPException(status_code=500, detail="Gemini failed to generate content.")
            
        result = json.loads(response.text.strip())
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Screening error: {str(e)}")


@app.post("/api/chat")
def pipeline_assistant_chat(payload: ChatRequest):
    messages = payload.messages
    job = payload.job
    candidates = payload.candidates or []
    results = payload.results or []
    
    try:
        client = get_gemini_client()
        
        # Build candidate dashboard summary context
        candidates_summary = []
        for c in candidates:
            matching_result = next((r for r in results if r.get("candidateId") == c.id), None)
            score_str = "Unscreened"
            if matching_result:
                score_str = f"{matching_result.get('overallScore')}% ({matching_result.get('recommendedAction')})"
            
            summary = (
                f"- Candidate: {c.name} (Email: {c.email}, Phone: {c.phone})\n"
                f"  Status: {c.status}\n"
                f"  Screening Fit: {score_str}\n"
            )
            if matching_result:
                summary += f"  Strengths: {', '.join(matching_result.get('strengths', []))}\n"
                summary += f"  Gaps: {', '.join(matching_result.get('gaps', []))}\n"
            candidates_summary.append(summary)
            
        candidates_ctx = "\n\n".join(candidates_summary)
        
        job_summary = "No job description active."
        if job:
            job_summary = f"""
Title: {job.title}
Department: {job.department}
Must-Haves: {", ".join(job.mustHaveSkills)}
Nice-To-Haves: {", ".join(job.niceToHaveSkills)}
Min Experience: {job.minExperience} years
Required Education: {job.education}
"""

        system_instruction = f"""
You are the dedicated AI Resume Screening Assistant representing the backend intelligence. 
You possess full access to the active Job Requirements and candidate Screening Dashboard context provided below.

=== ACTIVE JOB REQUIREMENTS ===
{job_summary}

=== CANDIDATES IN PIPELINE ===
{candidates_ctx}

=== YOUR MISSION ===
1. Respond to user queries with extreme competence, helpfulness, and HR professionalism.
2. Address questions directly. If asked to compare candidates, rank them clearly with reasoning.
3. If asked to write emails (e.g., scheduling a phone screen, interview, or a professional rejection email), draft a highly polished template customizing with the candidate's name, job title, and details.
4. Keep answers concise, readable, and highly informative. Feel free to use markdown tables or bullet points.
"""

        # Formulate chat transcript
        chat_transcript = []
        for m in messages:
            role = "User" if m.sender == "user" else "Screening Agent"
            chat_transcript.append(f"{role}: {m.text}")
            
        chat_input = "\n".join(chat_transcript) + "\nScreening Agent:"
        
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=chat_input,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.7,
            )
        )
        
        return {"text": response.text or "I was unable to formulate a response. Please try rephrasing."}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Assistant chat error: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    # Start the backend server locally on port 8000
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
