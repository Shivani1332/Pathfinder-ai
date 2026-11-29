const PROFILE_KEY = "pathfinder-profile";
const COMPLETED_KEY = "pathfinder-completed";
const PROJECT_KEY = "pathfinder-project";
const CAREER_TITLES = {
  frontend: "Frontend Developer",
  data: "Data Analyst",
  cybersecurity: "Cybersecurity Analyst",
  "product-design": "Product Designer",
  ai: "AI / ML Engineer"
};
const SKILLS = ["JavaScript", "Python", "HTML & CSS", "SQL", "Data analysis", "Git", "APIs", "Cloud fundamentals", "UI/UX", "Machine learning"];
const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const readStorage = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const writeStorage = (key, value) => localStorage.setItem(key, JSON.stringify(value));
let profile = readStorage(PROFILE_KEY, null);
let plan = null;
let project = readStorage(PROJECT_KEY, null);
let completed = readStorage(COMPLETED_KEY, []);
let lighterWeek = false;
let toastTimer;
const toast = (message) => {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 2800);
};

function setupRatings() {
  $("#skill-ratings").innerHTML = SKILLS.map((skill) => `
    <label class="rating-row"><span>${escapeHTML(skill)}</span><select name="skill-${escapeHTML(skill)}" aria-label="${escapeHTML(skill)} rating">
      <option value="0">0 · New</option><option value="1">1 · Learning</option><option value="2">2 · Practicing</option><option value="3">3 · Confident</option>
    </select></label>`).join("");
}

function showProfileDialog() {
  const form = $("#profile-form");
  if (profile) {
    for (const field of ["name", "goal", "hoursPerWeek", "idealHoursPerWeek", "weeks"]) {
      if (form.elements[field]) form.elements[field].value = profile[field] ?? "";
    }
    form.querySelectorAll('input[name="interest"]').forEach((input) => {
      input.checked = (profile.interests || []).includes(input.value.toLowerCase());
    });
    for (const skill of SKILLS) {
      const input = form.elements[`skill-${skill}`];
      if (input) input.value = profile.skills?.[skill] ?? 0;
    }
  }
  $("#profile-dialog").showModal();
}

async function requestPlan() {
  if (!profile) return;
  try {
    const response = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile)
    });
    if (!response.ok) throw new Error("Could not load plan");
    plan = await response.json();
  } catch {
    plan = null;
    toast("Could not reach the local planner. Check that the app is running.");
  }
  render();
}

function render() {
  if (!profile || !plan) return;
  const match = plan.selectedCareer;
  $("#sidebar-name").textContent = profile.name || "Your profile";
  $("#avatar").textContent = (profile.name || "S").charAt(0).toUpperCase();
  $("#mentor-name").textContent = profile.name.split(/\s+/)[0] || "there";
  $("#hero-title").textContent = match.title;
  $("#hero-copy").textContent = `${match.fit}% fit based on the interests and self-ratings you shared. Try a first small task and see how it feels.`;
  $("#readiness-stat").innerHTML = `${plan.readiness}<small>%</small>`;
  $("#readiness-bar").style.width = `${plan.readiness}%`;
  $("#readiness-caption").textContent = `${plan.strengths.length} strengths · ${plan.gaps.length} priority gaps`;
  $("#hours-stat").innerHTML = `${profile.hoursPerWeek}<small> hrs/wk</small>`;
  $("#hours-caption").textContent = `${profile.hoursPerWeek * profile.weeks} planned learning hours`;
  $("#career-stat").textContent = match.title;
  $("#career-caption").textContent = `${match.fit}% fit · a starting point, not a prediction`;
  $("#weeks-stat").innerHTML = `${profile.weeks}<small> weeks</small>`;
  $("#next-step").innerHTML = `<span class="empty-dot">1</span><p>${escapeHTML(match.nextStep || `Spend ${profile.hoursPerWeek} focused hours exploring ${match.skills[0]} this week.`)}</p>`;
  $("#mini-careers").innerHTML = plan.careerMatches.slice(0, 3).map((career) => `<button class="mini-career" data-career="${escapeHTML(career.id)}"><span>${escapeHTML(career.title)}</span><strong>${career.fit}%</strong></button>`).join("");
  renderCareers();
  renderRoadmap();
  renderPlanner();
  renderProject();
  renderPortfolio();
  $("#profile-dialog").close();
}

function renderCareers() {
  $("#career-list").innerHTML = plan.careerMatches.map((career, index) => `
    <article class="career-card ${index === 0 ? "recommended" : ""}">
      <div class="career-icon">${["⌘", "▥", "◈", "◌", "✳"][index]}</div>
      <div class="career-info"><div class="career-title-row"><h3>${escapeHTML(career.title)}</h3>${index === 0 ? '<span class="pill">TOP MATCH</span>' : ""}</div>
        <p>${career.reasons.map(escapeHTML).join(" ")}</p>
        <div class="skill-chips">${career.skills.map((skill) => `<span>${escapeHTML(skill)}</span>`).join("")}</div></div>
      <div class="fit-score"><strong>${career.fit}%</strong><small>fit</small><button class="text-button choose-career" data-career="${escapeHTML(career.id)}">Explore path →</button></div>
    </article>`).join("");
  $("#career-list").querySelectorAll("[data-career]").forEach((button) => button.addEventListener("click", async () => {
    profile.goal = button.dataset.career;
    writeStorage(PROFILE_KEY, profile);
    await requestPlan();
    navigate("roadmap");
  }));
}

function renderRoadmap() {
  $("#roadmap-summary").textContent = `${plan.selectedCareer.title} · ${profile.weeks} weeks · ${profile.hoursPerWeek} realistic hours each week · ${plan.totalStudyHours} total planned hours`;
  $("#real-hours").textContent = `${profile.hoursPerWeek} hrs/wk`;
  $("#ideal-hours").textContent = `${profile.idealHoursPerWeek} hrs/wk`;
  $("#reality-summary").textContent = `Your ${profile.hoursPerWeek} realistic hours/week are the baseline. A plan you can sustain is more useful than one built around ideal hours.`;
  $("#tradeoffs").innerHTML = plan.tradeoffs.map((item, index) => `<article class="tradeoff"><span class="tradeoff-number">0${index + 1}</span><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.detail)}</p></article>`).join("");
  $("#roadmap-phases").innerHTML = plan.phases.map((phase, index) => `<article class="phase"><div class="phase-marker"><span>${index + 1}</span></div><div class="phase-body"><div class="phase-head"><div><span class="eyebrow">WEEKS ${escapeHTML(phase.weeks)}</span><h3>${escapeHTML(phase.title)}</h3></div><span class="pill pale">${escapeHTML(phase.skill)}</span></div><ul>${phase.tasks.map((task) => `<li>${escapeHTML(task)}</li>`).join("")}</ul><p class="milestone"><strong>Milestone:</strong> ${escapeHTML(phase.milestone)}</p></div></article>`).join("");
}

function renderPlanner() {
  const sessions = (plan?.dailySessions || []).filter((_, index) => !lighterWeek || index % 2 === 0);
  $("#planner-title").textContent = lighterWeek ? "A lighter week is still progress." : "A few focused sessions add up.";
  $("#planner-hours").textContent = `${lighterWeek ? "Lighter load · " : ""}${profile.hoursPerWeek} realistic hours this week`;
  $("#session-count").textContent = sessions.length;
  $("#session-list").innerHTML = sessions.map((session, index) => {
    const isDone = completed.includes(index);
    return `<article class="session ${isDone ? "done" : ""}"><button class="check-session" data-session="${index}" aria-label="${isDone ? "Mark incomplete" : "Mark complete"}">${isDone ? "✓" : ""}</button><div class="session-day"><strong>${escapeHTML(session.day)}</strong><small>${Math.floor(session.minutes / 60) || ""}${session.minutes >= 60 ? "h " : ""}${session.minutes % 60 ? `${session.minutes % 60}m` : ""}</small></div><p>${escapeHTML(session.task)}</p><span class="session-tag">${isDone ? "Done" : "Focus session"}</span></article>`;
  }).join("");
  $("#session-list").querySelectorAll("[data-session]").forEach((button) => button.addEventListener("click", () => {
    const id = Number(button.dataset.session);
    completed = completed.includes(id) ? completed.filter((item) => item !== id) : [...completed, id];
    writeStorage(COMPLETED_KEY, completed);
    renderPlanner();
  }));
}

async function generateProject() {
  if (!plan) return;
  try {
    const response = await fetch("/api/project", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ careerId: profile.goal === "not-sure" ? plan.selectedCareer.id : profile.goal, level: Math.min(...Object.values(profile.skills || {})) })
    });
    if (!response.ok) throw new Error();
    project = await response.json();
    writeStorage(PROJECT_KEY, project);
    renderProject();
    renderPortfolio();
    toast("Your project blueprint is ready.");
  } catch { toast("Project blueprint unavailable. Try again."); }
}

function renderProject() {
  if (!project) {
    $("#project-name").textContent = `A ${plan.selectedCareer.title} project`;
    $("#project-description").textContent = "Generate a starter blueprint sized to your experience.";
    return;
  }
  $("#project-name").textContent = project.name;
  $("#project-description").textContent = project.description;
  $("#project-tree").textContent = project.tree.join("\n");
  $("#project-milestones").innerHTML = project.milestones.map((milestone) => `<li>${escapeHTML(milestone)}</li>`).join("");
  $("#readme-blueprint").textContent = project.readme;
  $("#interview-questions").innerHTML = project.questions.map((question) => `<li>${escapeHTML(question)}</li>`).join("");
  $("#resources").innerHTML = project.resources.map((resource) => `<a href="${escapeHTML(resource.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(resource.title)} ↗</a>`).join("");
}

function renderPortfolio() {
  if (!profile) return;
  const name = profile.name || "Your name";
  $("#portfolio-name").textContent = name;
  $("#portfolio-avatar").textContent = name.charAt(0).toUpperCase();
  $("#portfolio-title").textContent = `${name.split(/\s+/)[0]}'s learning portfolio`;
  $("#portfolio-goal").textContent = profile.goal === "not-sure" ? "Exploring possible paths" : `Exploring ${CAREER_TITLES[profile.goal] || "a career path"}`;
  $("#portfolio-about").textContent = profile.about || "A student learning at their own pace and building skills through small projects.";
  $("#portfolio-skills").innerHTML = Object.entries(profile.skills || {}).filter(([, value]) => Number(value) > 0).slice(0, 5).map(([skill]) => `<span>${escapeHTML(skill)}</span>`).join("") || "<span>Skills you’re building will appear here</span>";
  $("#portfolio-project").innerHTML = project ? `<span>◇</span><div><strong>${escapeHTML(project.name)}</strong><p>${escapeHTML(project.description)}</p><small>Blueprint · Add your work when you’re ready</small></div>` : `<span>◇</span><p>Generate a project blueprint and add it to your portfolio.</p>`;
}

async function analyzeResumeText(text, formData = null) {
  const results = $("#resume-results");
  results.innerHTML = '<p class="muted">Checking your resume…</p>';
  try {
    const response = await fetch(formData ? "/api/resume" : "/api/resume/text", {
      method: "POST",
      body: formData || JSON.stringify({ text }),
      headers: formData ? undefined : { "Content-Type": "application/json" }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not analyze resume.");
    results.innerHTML = `<h4>Skills found in your text</h4><div class="skill-chips">${data.skills.length ? data.skills.map((skill) => `<span>${escapeHTML(skill)}</span>`).join("") : "<span>No listed skills found yet</span>"}</div><h4>Suggestions</h4><ul class="plain-list">${data.suggestions.map((suggestion) => `<li>${escapeHTML(suggestion)}</li>`).join("")}</ul>`;
  } catch (error) {
    results.textContent = error.message || "Could not analyze resume.";
  }
}

async function loadJobs() {
  try {
    const response = await fetch("/api/jobs");
    const result = await response.json();
    $("#job-list").innerHTML = `<p class="demo-notice">ⓘ ${escapeHTML(result.notice)}</p>${result.jobs.map((job) => `<article class="job-card"><div class="job-mark">↗</div><div><span class="pill pale">${escapeHTML(job.type)}</span><h3>${escapeHTML(job.title)}</h3><p>${escapeHTML(job.company)} · ${escapeHTML(job.location)}</p><div class="skill-chips">${job.skills.map((skill) => `<span>${escapeHTML(skill)}</span>`).join("")}</div></div>${job.url ? `<a class="job-link" href="${escapeHTML(job.url)}" target="_blank" rel="noopener noreferrer">View listing ↗</a>` : '<span class="muted small">Example only</span>'}</article>`).join("")}`;
  } catch { $("#job-list").textContent = "Demo listings are temporarily unavailable."; }
}

function navigate(view) {
  document.querySelectorAll(".view").forEach((element) => element.classList.toggle("active", element.id === `view-${view}`));
  document.querySelectorAll(".nav-link").forEach((element) => element.classList.toggle("active", element.dataset.view === view));
  $("#crumb").textContent = document.querySelector(`.nav-link[data-view="${view}"]`)?.textContent.trim() || "Overview";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

setupRatings();
document.querySelectorAll(".nav-link").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.go)));
$("#settings-button").addEventListener("click", showProfileDialog);
$("#profile-button").addEventListener("click", showProfileDialog);
$("#edit-profile").addEventListener("click", showProfileDialog);
$("#path-edit").addEventListener("click", showProfileDialog);
$("#portfolio-edit").addEventListener("click", showProfileDialog);
$("#close-dialog").addEventListener("click", () => $("#profile-dialog").close());
$("#profile-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const skills = Object.fromEntries(SKILLS.map((skill) => [skill, Number(form.get(`skill-${skill}`)) || 0]));
  profile = {
    name: String(form.get("name") || "Student").trim() || "Student",
    goal: String(form.get("goal") || "not-sure"),
    interests: form.getAll("interest").map((item) => String(item).toLowerCase()),
    hoursPerWeek: Math.min(40, Math.max(1, Number(form.get("hoursPerWeek")) || 5)),
    idealHoursPerWeek: Math.min(60, Math.max(1, Number(form.get("idealHoursPerWeek")) || 8)),
    weeks: Math.min(52, Math.max(2, Number(form.get("weeks")) || 12)),
    skills,
    about: profile?.about || ""
  };
  writeStorage(PROFILE_KEY, profile);
  await requestPlan();
  toast("Your plan has been updated.");
});
$("#generate-project").addEventListener("click", generateProject);
$("#reschedule").addEventListener("click", () => {
  completed = [];
  writeStorage(COMPLETED_KEY, completed);
  renderPlanner();
  toast("Unfinished sessions are back in your week.");
});
$("#lighter-load").addEventListener("click", () => {
  lighterWeek = !lighterWeek;
  renderPlanner();
  $("#lighter-load").textContent = lighterWeek ? "Restore full plan" : "Make this week lighter";
});
$("#mentor-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("#mentor-question");
  const question = input.value.trim();
  if (!question) return;
  const messages = $("#chat-messages");
  messages.insertAdjacentHTML("beforeend", `<div class="chat-message user-message">${escapeHTML(question)}</div><div class="chat-message mentor-message">Thinking through that…</div>`);
  const pending = messages.lastElementChild;
  input.value = "";
  try {
    const response = await fetch("/api/mentor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    pending.textContent = result.answer;
    pending.dataset.mode = result.mode;
  } catch { pending.textContent = "I’m having trouble responding. Try turning your question into one small step you can take this week."; }
  messages.scrollTop = messages.scrollHeight;
});
document.querySelectorAll(".prompt-chip").forEach((button) => button.addEventListener("click", () => {
  $("#mentor-question").value = button.textContent;
  $("#mentor-question").focus();
}));
$("#resume-file").addEventListener("change", (event) => {
  $("#file-name").textContent = event.target.files[0]?.name || "Up to 5 MB";
});
$("#resume-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = $("#resume-file").files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return toast("PDF must be 5 MB or smaller.");
  const formData = new FormData();
  formData.append("resume", file);
  await analyzeResumeText("", formData);
});
$("#analyze-text").addEventListener("click", () => analyzeResumeText($("#resume-text").value));
loadJobs();
if (profile) requestPlan();
else setTimeout(showProfileDialog, 350);
