PathFinder AI: AI-Powered Career Development Platform

## Live demo
https://drive.google.com/file/d/1d_w-zmej1ae1i9xB759xQHhxaIG3451d/view?usp=drivesdk

## What it does
A student creates a profile, and the platform turns it into a personalised, time-bound path to a tech career.

|  requirement | Where to find it in the app |
|---|---|
| User onboarding | 3-step wizard with quick-fill presets (includes "Not sure / Exploring") |
| Career exploration | **My Career**: top role matches with fit %, reasoning and next step |
| Skill assessment | **Skills**: self-rating per role skill, pre-filled from the profile |
| AI skill gap analysis | **My Career**: strengths, prioritised gaps, readiness %, next steps |
| Personalised learning roadmap | **Roadmap**: week ranges built from weekly hours and timeline |
| Project recommendations | **Projects**: scope, skills, deliverables, plus **Scaffold Project** |
| Progress tracking | **Dashboard**, **Daily Planner**, roadmap checklists, **Achievements** |
| Interview / opportunity prep | Role-specific prep tips, **Resume Analyzer**, **Internship Finder** |
| AI integration | Used across careers, gaps, roadmap, projects, mentor, resume and portfolio |

### Beyond the brief
- **Reality-Check & Burnout Calibrator:** compares ideal vs realistic weekly hours with the effort the role needs, then offers trade-offs (extend, core skills first, lighter milestones) and **Apply Realistic Plan**.
- **Project-to-Resume Scaffolder:** folder structure, build order, README blueprint and resume bullet drafts with `[placeholders]` so students never claim unmeasured results.
- **Daily Planner:** converts the roadmap into daily tasks that respect study hours, adapt to missed tasks, and add extra practice when a student is struggling.
- **Career Readiness Score:** transparent weighted formula, labelled as an estimate (not a placement guarantee).
- **AI Mentor chat, Resume Analyzer (PDF), Internship Finder, Portfolio Builder, gamification, accounts.**
- **Adaptive roadmap:** completing projects raises skill levels; changing goal, hours or timeline regenerates the plan.

## AI tools, APIs, models and third-party services used
| Service | Purpose | Notes |
|---|---|---|
| **Google Gemini API** (model set in `.env`, currently `gemini-3.8-flash`) | Rewrites and personalises the structured recommendations, mentor answers, resume feedback and portfolio text | Called only from the server; the key is never sent to the browser |
| Built-in rules engine (`engine.js`, `kb.js`) | Grounded baseline: skill database, scoring, roadmap scheduling, planner | Runs with no API key (**Demo Mode**) and is the fallback if the AI call fails |
| **Remotive public API** (remotive.com) | Live remote job and internship listings | If unreachable, clearly labelled **demo** listings (no real companies or links) are shown |
| `pdf-parse` (npm) | Reads text from uploaded PDF resumes | Processed in memory, file is not stored |
| `express` (npm) | Web server | |
| Learning links | Official docs and free courses (python.org, Kaggle Learn, MDN, react.dev, etc.) | Links only, no content copied |

**How the AI is kept reliable:** the engine builds a structured JSON baseline from a vetted skills database. The LLM must return the same JSON structure with improved wording. The server validates the response, restores numbers, ids and structure, and falls back to the baseline on any error. The AI is never allowed to invent skills, companies, experience or metrics.

## Tech stack
Node.js 18+ · Express · vanilla JavaScript and CSS (no build step) · JSON-file storage · scrypt password hashing and HMAC-signed tokens.

## Setup (for reviewers)
```bash
git clone <this-repo-url>
cd <repo-folder>
npm install
cp .env.example .env        # Windows CMD: copy .env.example .env
npm start                   # open http://localhost:3000
```
**No API key needed to review:** leave the key empty and the app runs in Demo Mode (the top bar says "Demo mode"). Add a key for live AI (the bar then shows "Live AI").

| `.env` variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Optional. Enables live AI. Server-side only. |
| `GEMINI_MODEL` | Model name |
| `AUTH_SECRET` | Optional token-signing secret (auto-generated if empty) |
| `AI_DAILY_LIMIT` | Max live-AI calls per user/IP per day (default 150) |
| `PORT` | Default 3000 |

> Replace the variable names above with the exact ones in your `.env.example` if they differ.

### Quick evaluation path (about 3 minutes)
1. Open the app, choose **Continue as guest**.
2. Click the **AI/ML target, 10h × 12w** preset, go to the last step, click **Build my plan**.
3. **My Career**: target AI/ML Engineer, go to **Skills**, click **Analyse my gaps and build my roadmap**.
4. **Roadmap**: see the Reality Check banner, click **Apply Realistic Plan**.
5. **Daily Planner**: tick a task. **Projects**: click **Scaffold Project**. **AI Mentor**: ask "What should I learn today?".

## Project structure
```
server.js        API routes, auth, rate limiting, AI call and validation
engine.js        Personalisation logic (gaps, roadmap, planner, readiness, resume, jobs)
kb.js            Role knowledge base and learning resources
public/          index.html, style.css, app.js (core flows), app2.js (v2 features)
```

## Security and privacy
Passwords hashed with scrypt, signed tokens, each account can only read its own data, input validation, rate limiting, upload size and type checks, API key kept server-side and out of Git (`.env` is git-ignored).

## Known limitations
JSON-file storage (swap for a database in production), live job feed covers remote roles only, scanned image-only PDFs are not OCR'd, skill assessment is self-rated, no admin panel yet.

## Rights and attribution
All code in this repository was written for this hackathon, with AI coding assistance, and is submitted by the participant(s), who have the right to use and share it. Third-party libraries and APIs are listed above and used under their own licences and terms. Learning-resource links point to the original publishers.
