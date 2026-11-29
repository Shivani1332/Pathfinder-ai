# PathFinder AI

PathFinder AI helps students answer: where do I stand, what do I need, and what next? It provides career discovery, a self-rated skill-gap analysis, a roadmap sized to realistic weekly study hours, daily planning, project scaffolding, interview prep, a resume checker, an internship finder, a portfolio preview, and an AI mentor.

## Run locally

Requires Node.js 20 or newer.

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). No API key or internet connection is needed for the planning, mentor demo responses, project tools, or demo job listings. Profile and progress data are saved only in the current browser.

## Optional AI personalization

Set either `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` before starting the server. Keys are used only by the server and are never sent to the browser. The rules-based plan remains available if a key is missing, a provider is unavailable, or its output does not pass validation.

```sh
GEMINI_API_KEY=your-key npm start
# or
ANTHROPIC_API_KEY=your-key npm start
```

The opportunities page attempts a remote internship search through Remotive. If that service is unavailable or returns no matches, the app clearly labels its example listings as demo data. Resume PDFs are limited to 5 MB, analyzed for the current request, and not saved.

## Tests

```sh
npm test
```
