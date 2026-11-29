import express from "express";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import { analyzeResume, buildPlan, buildProject, validatePersonalization } from "./src/engine.js";

const app = express();
const port = Number(process.env.PORT) || 3000;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }
});

app.disable("x-powered-by");
app.use(express.json({ limit: "40kb" }));
app.use(express.static("public"));

app.post("/api/plan", async (req, res) => {
  const plan = buildPlan(req.body);
  const personalization = await personalize(plan);
  if (personalization) {
    plan.selectedCareer = {
      ...plan.selectedCareer,
      reasons: [personalization.reason, ...plan.selectedCareer.reasons.slice(1)],
      nextStep: personalization.nextStep
    };
  }
  res.json(plan);
});

app.post("/api/mentor", async (req, res) => {
  const question = String(req.body?.question || "").trim().slice(0, 1000);
  if (!question) return res.status(400).json({ error: "Add a question to get started." });
  res.json(await mentorAnswer(question));
});

app.post("/api/resume", upload.single("resume"), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: "Choose a PDF resume to analyze." });
  if (file.mimetype !== "application/pdf" || !file.buffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
    return res.status(400).json({ error: "Upload a valid PDF file." });
  }
  let parser;
  try {
    parser = new PDFParse({ data: file.buffer });
    const result = await parser.getText();
    res.json(analyzeResume(result.text));
  } catch {
    res.status(422).json({ error: "This PDF could not be read. Try another PDF or paste the text into your resume editor." });
  } finally {
    await parser?.destroy();
  }
});

app.post("/api/resume/text", (req, res) => {
  const text = String(req.body?.text || "").trim();
  if (!text) return res.status(400).json({ error: "Paste some resume text to analyze." });
  res.json(analyzeResume(text));
});

app.post("/api/project", (req, res) => {
  res.json(buildProject(req.body?.careerId, req.body?.level));
});

app.get("/api/jobs", async (_req, res) => {
  try {
    const response = await fetch("https://remotive.com/api/remote-jobs?category=software-dev&search=intern&limit=5", {
      signal: AbortSignal.timeout(5000)
    });
    const data = await response.json();
    const jobs = Array.isArray(data.jobs) ? data.jobs.slice(0, 5).map((job) => ({
      title: String(job.title || "Remote internship").slice(0, 120),
      company: String(job.company_name || "Employer").slice(0, 100),
      location: String(job.candidate_required_location || "Remote").slice(0, 100),
      type: "Live listing · Remotive",
      skills: Array.isArray(job.tags) ? job.tags.slice(0, 4).map((tag) => String(tag).slice(0, 40)) : [],
      url: typeof job.url === "string" && job.url.startsWith("https://") ? job.url : ""
    })) : [];
    if (response.ok && jobs.length) return res.json({ mode: "live", notice: "Live remote internship search results from Remotive. Always confirm details on the employer’s official careers page.", jobs });
  } catch {}
  res.json({
    mode: "demo",
    notice: "Demo listings are examples, not live vacancies. Check each employer’s official careers page.",
    jobs: [
      { title: "Junior Web Developer", company: "Demo Studio", location: "Remote", type: "Example listing", skills: ["JavaScript", "HTML & CSS"] },
      { title: "Data Intern", company: "Sample Research Lab", location: "Remote", type: "Example listing", skills: ["Python", "SQL"] },
      { title: "Product Design Intern", company: "Practice Products", location: "Remote", type: "Example listing", skills: ["UI/UX", "Research"] }
    ]
  });
});

async function personalize(plan) {
  if (process.env.GEMINI_API_KEY) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Return only JSON with short string keys reason and nextStep. Personalize the advice using only these facts: career ${plan.selectedCareer.title}, strengths ${plan.strengths.join(", ") || "none self-rated yet"}, gaps ${plan.gaps.map((item) => item.skill).join(", ") || "none"}. Do not make up credentials or outcomes.` }] }],
          generationConfig: { responseMimeType: "application/json", maxOutputTokens: 180 }
        }),
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) return null;
      const data = await response.json();
      return validatePersonalization(JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text || ""));
    } catch {
      return null;
    }
  }
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
          max_tokens: 180,
          messages: [{ role: "user", content: `Return only a JSON object with short string keys reason and nextStep. Personalize from these facts only: career ${plan.selectedCareer.title}; strengths ${plan.strengths.join(", ") || "none self-rated yet"}; gaps ${plan.gaps.map((item) => item.skill).join(", ") || "none"}. No invented credentials or outcomes.` }]
        }),
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) return null;
      const data = await response.json();
      return validatePersonalization(JSON.parse(data.content?.[0]?.text || ""));
    } catch {
      return null;
    }
  }
  return null;
}

async function mentorAnswer(question) {
  if (process.env.GEMINI_API_KEY) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: `You are a supportive career learning mentor. Give a practical, honest answer in at most 120 words. Do not promise employment or invent personal facts. Question: ${question}` }] }], generationConfig: { maxOutputTokens: 220 } }),
        signal: AbortSignal.timeout(8000)
      });
      if (response.ok) {
        const data = await response.json();
        const answer = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (answer && answer.length <= 1200) return { answer, mode: "personalized" };
      }
    } catch {}
  }
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest", max_tokens: 220, messages: [{ role: "user", content: `You are a supportive career learning mentor. Give a practical, honest answer in at most 120 words. Do not promise employment or invent personal facts. Question: ${question}` }] }),
        signal: AbortSignal.timeout(8000)
      });
      if (response.ok) {
        const data = await response.json();
        const answer = data.content?.[0]?.text?.trim();
        if (answer && answer.length <= 1200) return { answer, mode: "personalized" };
      }
    } catch {}
  }
  return {
    answer: `Start with one small, repeatable action: ${question.toLowerCase().includes("learn") ? "choose a single skill and practice it for 25 minutes, then write down one thing you learned." : "write down the outcome you want, break it into a task that fits this week, and ask for feedback when you have a first draft."} Your plan is a guide, not a guarantee—adjust it to your time and wellbeing.`,
    mode: "demo"
  };
}

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "PDF must be 5 MB or smaller." });
  }
  if (error instanceof multer.MulterError) return res.status(400).json({ error: "Only one PDF can be uploaded at a time." });
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

if (process.env.NODE_ENV !== "test") {
  app.listen(port, () => console.log(`PathFinder AI is running at http://localhost:${port}`));
}

export { app };
