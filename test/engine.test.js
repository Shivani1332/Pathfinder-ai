import test from "node:test";
import assert from "node:assert/strict";
import { analyzeResume, buildPlan, buildProject, normalizeProfile, validatePersonalization } from "../src/engine.js";

test("profile inputs are bounded and a not-sure goal still gets career suggestions", () => {
  const profile = normalizeProfile({ name: "  Alex ", goal: "not-sure", hoursPerWeek: 100, weeks: -1, skills: { Python: 9 } });
  assert.equal(profile.name, "Alex");
  assert.equal(profile.hoursPerWeek, 40);
  assert.equal(profile.weeks, 2);
  assert.equal(profile.skills.Python, 3);
  assert.ok(buildPlan(profile).careerMatches.length >= 3);
});

test("plan scales to realistic weekly study hours and includes prioritized gaps", () => {
  const plan = buildPlan({ goal: "data", hoursPerWeek: 4, weeks: 8, interests: ["data"], skills: { SQL: 2 } });
  assert.equal(plan.selectedCareer.id, "data");
  assert.equal(plan.totalStudyHours, 32);
  assert.equal(plan.readiness, 22);
  assert.ok(plan.gaps.length > 0);
  assert.equal(plan.dailySessions.length, 4);
  assert.equal(plan.tradeoffs.length, 3);
});

test("project scaffolder uses placeholders instead of invented results", () => {
  const project = buildProject("frontend", 1);
  assert.ok(project.readme.includes("results you measured yourself"));
  assert.ok(project.resumeBullets[1].includes("[measured outcome, if known]"));
  assert.ok(project.tree.includes("├── tests/"));
});

test("resume feedback only reports skills present in the submitted text", () => {
  const result = analyzeResume("Built a JavaScript and SQL dashboard.");
  assert.deepEqual(result.skills.sort(), ["JavaScript", "SQL"]);
  assert.ok(result.suggestions.some((suggestion) => suggestion.includes("measured")));
});

test("AI personalization output is strictly shaped and length bounded", () => {
  assert.deepEqual(validatePersonalization({ reason: "Good fit.", nextStep: "Build a small app." }), { reason: "Good fit.", nextStep: "Build a small app." });
  assert.equal(validatePersonalization({ reason: "ok", nextStep: "x".repeat(241) }), null);
});
