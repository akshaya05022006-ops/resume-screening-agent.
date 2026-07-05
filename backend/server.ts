import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set payload size limits for parsing large resumes
  app.use(express.json({ limit: "15mb" }));

  // Lazy initialize Gemini client
  const apiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;

  if (apiKey) {
    try {
      ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    } catch (err) {
      console.error("Failed to initialize GoogleGenAI client:", err);
    }
  }

  // Helper to ensure Gemini is active
  const getGeminiClient = (): GoogleGenAI => {
    if (!ai) {
      const currentKey = process.env.GEMINI_API_KEY;
      if (!currentKey) {
        throw new Error("GEMINI_API_KEY is not defined. Please add it via the Settings > Secrets menu.");
      }
      ai = new GoogleGenAI({
        apiKey: currentKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return ai;
  };

  // API Route: Screen candidate resume
  app.post("/api/screen", async (req, res) => {
    try {
      const { job, candidate } = req.body;
      if (!job || !candidate) {
        return res.status(400).json({ error: "Missing job or candidate parameter." });
      }

      const client = getGeminiClient();

      const prompt = `
You are an expert HR Resume Screening Agent. Your task is to perform an objective, detailed screening of the candidate's resume content against the provided Job Requirements.

=== JOB REQUIREMENTS ===
Title: ${job.title}
Department: ${job.department}
Description: ${job.description}
Must-Have Skills: ${job.mustHaveSkills.join(", ")}
Nice-To-Have Skills: ${job.niceToHaveSkills.join(", ")}
Minimum Experience Required: ${job.minExperience} years
Required Education: ${job.education}

=== CANDIDATE RESUME ===
Name: ${candidate.name}
Email: ${candidate.email}
Phone: ${candidate.phone}
Content:
${candidate.textContent}

=== INSTRUCTIONS ===
1. Calculate an objective Overall Score (0-100) based on how well the candidate matches the requirements, prioritizing Must-Have Skills and Experience.
2. Estimate the candidate's professional Experience Years from the history.
3. Compare the candidate's education and experience against requirements.
4. Extract list of present/matched Must-Have Skills and present/matched Nice-To-Have Skills.
5. Identify Missing Must-Have and Missing Nice-To-Have skills based on your analysis.
6. Provide exactly 3 key strengths, 3 gaps/weaknesses relative to requirements, and 3 interview questions customized to explore those gaps.
7. Recommend next step action: "shortlist" (exceptional fits), "interview" (strong match), "phone_screen" (borderline or requires checking some gaps), or "reject" (clearly unqualified).
8. Write a clear, professional explanation paragraph of your evaluation.
`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: {
                type: Type.INTEGER,
                description: "Screening score out of 100 based on requirements. Must-have skills hold 60% of weight, experience 30%, nice-to-have/education 10%."
              },
              experienceYears: {
                type: Type.NUMBER,
                description: "Estimate of the years of experience the candidate has based on their resume."
              },
              experienceMatch: {
                type: Type.STRING,
                description: "Compare experience against job requirements. Must be 'matches', 'exceeds', or 'lacks'."
              },
              educationMatch: {
                type: Type.STRING,
                description: "Compare education against job requirements. Must be 'matches' or 'lacks'."
              },
              matchedMustHaveSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Subset of mustHaveSkills found in the resume."
              },
              missingMustHaveSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Subset of mustHaveSkills NOT found in the resume."
              },
              matchedNiceToHaveSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Subset of niceToHaveSkills found in the resume."
              },
              missingNiceToHaveSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Subset of niceToHaveSkills NOT found in the resume."
              },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Provide exactly 3 specific strengths of the candidate."
              },
              gaps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Provide exactly 3 specific skill or qualification gaps relative to the job requirements."
              },
              interviewQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Provide exactly 3 customized interview questions designed to probe their specific gaps."
              },
              recommendedAction: {
                type: Type.STRING,
                description: "The recommendation. Must be one of 'shortlist', 'interview', 'phone_screen', or 'reject'."
              },
              explanation: {
                type: Type.STRING,
                description: "A summary evaluation paragraph."
              }
            },
            required: [
              "overallScore",
              "experienceYears",
              "experienceMatch",
              "educationMatch",
              "matchedMustHaveSkills",
              "missingMustHaveSkills",
              "matchedNiceToHaveSkills",
              "missingNiceToHaveSkills",
              "strengths",
              "gaps",
              "interviewQuestions",
              "recommendedAction",
              "explanation"
            ]
          }
        }
      });

      if (!response.text) {
        throw new Error("No response content generated by Gemini.");
      }

      const parsedResult = JSON.parse(response.text.trim());
      res.json(parsedResult);
    } catch (err: any) {
      console.error("Screening endpoint error:", err);
      res.status(500).json({ error: err.message || "Internal screening error" });
    }
  });

  // API Route: Agent Assistant chat query
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, candidates, results, job } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Missing or invalid messages parameter." });
      }

      const client = getGeminiClient();

      // Build context of current screening dashboard state
      const candidatesSummary = (candidates || []).map((c: any) => {
        const result = (results || []).find((r: any) => r.candidateId === c.id);
        const scoreStr = result ? `${result.overallScore}% (${result.recommendedAction})` : "Unscreened";
        return `- Candidate: ${c.name} (Email: ${c.email}, Phone: ${c.phone}, File: ${c.fileName || "N/A"})\n  Status: ${c.status}\n  Screening Result: ${scoreStr}\n  Top Strengths: ${result ? result.strengths.join(", ") : "N/A"}\n  Top Gaps: ${result ? result.gaps.join(", ") : "N/A"}`;
      }).join("\n\n");

      const jobSummary = job ? `
Title: ${job.title}
Department: ${job.department}
Must-Haves: ${job.mustHaveSkills.join(", ")}
Nice-to-Haves: ${job.niceToHaveSkills.join(", ")}
Min Experience: ${job.minExperience} years
` : "No job description loaded.";

      const systemInstruction = `
You are the dedicated AI Resume Screening Assistant representing the backend intelligence. 
You possess full access to the active Job Requirements and candidate Screening Dashboard context provided below.

=== ACTIVE JOB REQUIREMENTS ===
${jobSummary}

=== CANDIDATES IN PIPELINE ===
${candidatesSummary}

=== YOUR MISSION ===
1. Respond to user queries with extreme competence, helpfulness, and HR professionalism.
2. Address questions directly. If asked to compare candidates, rank them clearly with reasoning.
3. If asked to write emails (e.g., scheduling a phone screen, interview, or a professional rejection email), draft a highly polished template customizing with the candidate's name, job title, and details.
4. Keep answers concise, readable, and highly informative. Feel free to use markdown tables or bullet points.
`;

      const chatInput = messages.map((m: any) => {
        return `${m.sender === "user" ? "User" : "Screening Agent"}: ${m.text}`;
      }).join("\n");

      const finalPrompt = `${chatInput}\nScreening Agent:`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: finalPrompt,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        }
      });

      const responseText = response.text || "I was unable to formulate a response. Please try rephrasing.";
      res.json({ text: responseText });
    } catch (err: any) {
      console.error("Chat endpoint error:", err);
      res.status(500).json({ error: err.message || "Internal assistant error" });
    }
  });

  // Serve static assets in production or use Vite dev server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
