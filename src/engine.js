export const SKILLS = [
  "JavaScript",
  "Python",
  "HTML & CSS",
  "SQL",
  "Data analysis",
  "Git",
  "APIs",
  "Cloud fundamentals",
  "UI/UX",
  "Machine learning"
];

export const CAREERS = [
  {
    id: "frontend",
    title: "Frontend Developer",
    interests: ["building", "design", "web", "creative"],
    skills: ["JavaScript", "HTML & CSS", "Git", "APIs"],
    reasons: ["You enjoy creating things people can use.", "Your interest in design and web technology aligns with this role."]
  },
  {
    id: "data",
    title: "Data Analyst",
    interests: ["data", "research", "problem solving", "business"],
    skills: ["SQL", "Data analysis", "Python"],
    reasons: ["You like finding patterns and explaining what they mean.", "This role combines analytical thinking with practical decisions."]
  },
  {
    id: "cybersecurity",
    title: "Cybersecurity Analyst",
    interests: ["security", "investigation", "problem solving", "systems"],
    skills: ["Python", "Cloud fundamentals", "Git"],
    reasons: ["You are interested in how systems can be kept safe.", "Careful investigation and structured problem solving are useful strengths here."]
  },
  {
    id: "product-design",
    title: "Product Designer",
    interests: ["design", "people", "creative", "research"],
    skills: ["UI/UX", "HTML & CSS", "Data analysis"],
    reasons: ["You care about how people experience digital products.", "This path blends user research, visual thinking, and iteration."]
  },
  {
    id: "ai",
    title: "AI / ML Engineer",
    interests: ["AI", "data", "research", "building", "math"],
    skills: ["Python", "Machine learning", "Data analysis", "APIs"],
    reasons: ["You are curious about using data to build intelligent tools.", "This path rewards experimentation and a strong programming foundation."]
  }
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

export function normalizeProfile(input = {}) {
  const hours = Number(input.hoursPerWeek);
  const idealHours = Number(input.idealHoursPerWeek);
  const skills = Object.fromEntries(SKILLS.map((skill) => [
    skill,
    clamp(input.skills?.[skill], 0, 3)
  ]));
  const interests = Array.isArray(input.interests)
    ? input.interests.map((item) => String(item).trim().toLowerCase()).filter(Boolean).slice(0, 12)
    : [];
  return {
    name: String(input.name || "Student").trim().slice(0, 60) || "Student",
    goal: String(input.goal || "not-sure").trim().slice(0, 40),
    interests,
    skills,
    hoursPerWeek: clamp(Number.isFinite(hours) && hours > 0 ? hours : 5, 1, 40),
    idealHoursPerWeek: clamp(Number.isFinite(idealHours) && idealHours > 0 ? idealHours : Number.isFinite(hours) && hours > 0 ? hours : 8, 1, 60),
    weeks: clamp(input.weeks, 2, 52) || 12
  };
}

export function buildPlan(rawProfile = {}) {
  const profile = normalizeProfile(rawProfile);
  const rankedCareers = CAREERS.map((career) => {
    const skillMatch = career.skills.reduce((sum, skill) => sum + profile.skills[skill] / 3, 0) / career.skills.length;
    const matchedInterests = career.interests.filter((interest) =>
      profile.interests.some((item) => item.includes(interest) || interest.includes(item))
    );
    const interestMatch = career.interests.length ? matchedInterests.length / Math.min(career.interests.length, 2) : 0;
    const score = Math.round(Math.min(100, 25 + skillMatch * 40 + interestMatch * 35));
    const gaps = career.skills
      .map((skill) => ({ skill, level: profile.skills[skill], priority: 3 - profile.skills[skill] }))
      .filter((item) => item.priority > 0)
      .sort((a, b) => b.priority - a.priority);
    return {
      ...career,
      fit: score,
      reasons: matchedInterests.length
        ? [career.reasons[0], `Your interest in ${matchedInterests[0]} is a useful match.`]
        : career.reasons,
      gaps
    };
  }).sort((a, b) => b.fit - a.fit);

  const selectedCareer = rankedCareers.find((career) => career.id === profile.goal) || rankedCareers[0];
  const requiredSkills = selectedCareer.skills;
  const readiness = Math.round(requiredSkills.reduce((sum, skill) => sum + profile.skills[skill], 0) / (requiredSkills.length * 3) * 100);
  const strengths = requiredSkills.filter((skill) => profile.skills[skill] >= 2);
  const gaps = selectedCareer.gaps.slice(0, 4);
  const budget = profile.hoursPerWeek * profile.weeks;
  const phaseNames = ["Build the foundations", "Practice core skills", "Make a portfolio project", "Prepare for opportunities"];
  const phaseCount = Math.min(phaseNames.length, profile.weeks);
  const phases = phaseNames.slice(0, phaseCount).map((title, index) => {
    const startWeek = Math.floor(index * profile.weeks / phaseCount) + 1;
    const endWeek = Math.floor((index + 1) * profile.weeks / phaseCount);
    const skill = gaps[index % Math.max(gaps.length, 1)]?.skill || requiredSkills[index % requiredSkills.length];
    return {
      title,
      weeks: `${startWeek}–${endWeek}`,
      skill,
      tasks: [
        `Study ${skill} fundamentals for ${profile.hoursPerWeek} hours this week.`,
        `Complete one small practice exercise and write down what you learned.`
      ],
      milestone: index === phaseCount - 1
        ? "Review your portfolio, update your resume, and choose one opportunity to apply for."
        : `Show what you learned about ${skill} in a short note or working example.`
    };
  });

  const tradeoffs = [
    { title: "Extend the timeline", detail: `Keep the ${profile.idealHoursPerWeek} ideal hours in mind and stretch this plan to about ${Math.ceil(budget / profile.idealHoursPerWeek)} weeks.` },
    { title: "Core skills first", detail: `Focus your ${profile.hoursPerWeek} realistic hours on ${requiredSkills.slice(0, 2).join(" and ")} before adding extras.` },
    { title: "Lighter milestones", detail: "Keep the timeline and choose one small, finishable milestone each week. Consistency matters more than catching up all at once." }
  ];

  return {
    profile,
    careerMatches: rankedCareers,
    selectedCareer,
    readiness,
    strengths,
    gaps,
    totalStudyHours: budget,
    phases,
    tradeoffs,
    dailySessions: createDailySessions(profile.hoursPerWeek, phases)
  };
}

function createDailySessions(hours, phases) {
  const weeklyHours = clamp(hours, 1, 40);
  const dayCount = Math.min(5, weeklyHours);
  const sessionMinutes = Math.max(20, Math.floor(weeklyHours * 60 / dayCount / 10) * 10);
  return Array.from({ length: dayCount }, (_, index) => ({
    day: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][index],
    minutes: sessionMinutes,
    task: phases[index % phases.length].tasks[index % 2],
    done: false
  }));
}

export function buildProject(careerId, level = 0) {
  const career = CAREERS.find((item) => item.id === careerId) || CAREERS[0];
  const experience = clamp(level, 0, 3);
  const projectName = {
    frontend: "Accessible study planner",
    data: "Student opportunity insights",
    cybersecurity: "Personal security checklist",
    "product-design": "Campus event discovery",
    ai: "Study topic recommender"
  }[career.id];
  return {
    name: projectName,
    description: `A ${experience < 2 ? "small" : "portfolio-ready"} project for a ${career.title.toLowerCase()} portfolio. Start with sample data and clearly label anything you have not measured.`,
    tree: [`${projectName.toLowerCase().replaceAll(" ", "-")}/`, "├── README.md", "├── src/", "│   └── app files", "├── tests/", "└── docs/"],
    milestones: ["Define one user problem and sketch a solution.", "Build the smallest working version.", "Test it with sample input and record what changed.", "Document limitations and next steps."],
    readme: `# ${projectName}\n\n## Problem\n[Describe the problem you explored.]\n\n## Solution\n[Explain what your project does.]\n\n## How to run\n[Add setup and run instructions.]\n\n## What I learned\n[Add specific skills and trade-offs.]\n\n## Results\n[Add only results you measured yourself.]`,
    resumeBullets: [
      `Built ${projectName}, a [type of project] using [tools you actually used].`,
      `Tested [feature] with [number/type of tests you completed]; improved [measured outcome, if known].`
    ],
    questions: [`How did you decide what to build for ${projectName}?`, "What trade-off would you revisit and why?", "How did you test your work?"],
    resources: career.skills.map((skill) => ({ title: `${skill} learning guide`, url: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(skill)}` }))
  };
}

export function analyzeResume(text) {
  const content = String(text || "").slice(0, 30000);
  const foundSkills = SKILLS.filter((skill) => new RegExp(skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(content));
  const actionVerbs = ["built", "created", "analyzed", "designed", "tested", "led", "improved", "developed"];
  const verbCount = actionVerbs.filter((verb) => new RegExp(`\\b${verb}\\b`, "i").test(content)).length;
  const suggestions = [];
  if (!foundSkills.length) suggestions.push("Add specific technical skills you can discuss in an interview.");
  if (verbCount < 2) suggestions.push("Start bullet points with clear action verbs, then describe your contribution.");
  if (!/\b\d+%?\b/.test(content)) suggestions.push("Where you have measured an outcome, include the number and how you measured it.");
  suggestions.push("Keep every claim accurate and be ready to explain your role in each project.");
  return { skills: foundSkills, suggestions };
}

export function validatePersonalization(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const reason = typeof value.reason === "string" ? value.reason.trim() : "";
  const nextStep = typeof value.nextStep === "string" ? value.nextStep.trim() : "";
  if (!reason || !nextStep || reason.length > 240 || nextStep.length > 240) return null;
  return { reason, nextStep };
}
