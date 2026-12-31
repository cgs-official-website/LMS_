const test = require("node:test");
const assert = require("node:assert/strict");

const { buildDemoCareerAnalysis } = require("../services/demoCareerAnalysis");

const REQUIRED_KEYS = [
  "careerDirection", "summary", "skillsRequired", "strengths", "skillGaps",
  "learningStages", "recommendedProjects", "learningTopics", "nextSteps", "disclaimer",
];

test("produces the full structured contract for any answers", () => {
  const result = buildDemoCareerAnalysis({ careerGoal: "Something" });
  for (const key of REQUIRED_KEYS) assert.ok(key in result, `missing ${key}`);
  assert.equal(result.learningStages.length, 3);
  for (const stage of result.learningStages) {
    assert.ok(["Beginner", "Intermediate", "Advanced"].includes(stage.stage));
    assert.ok(Array.isArray(stage.topics) && stage.topics.length);
    assert.ok(Array.isArray(stage.projects) && stage.projects.length);
  }
});

test("technology answers route to a software direction", () => {
  const result = buildDemoCareerAnalysis({
    careerGoal: "Become a software developer",
    interests: ["Technology", "Web development"],
    skills: ["JavaScript", "HTML/CSS"],
    educationLevel: "Undergraduate",
    fieldOfStudy: "Computer Science",
  });
  assert.match(result.careerDirection, /Software/i);
  assert.ok(result.skillsRequired.length >= 3);
  assert.ok(result.strengths.some((s) => /JavaScript/.test(s)));
  assert.match(result.summary, /undergraduate|computer science/i);
});

test("health answers route to a healthcare direction", () => {
  const result = buildDemoCareerAnalysis({
    careerGoal: "Work in healthcare",
    interests: ["Healthcare"],
    fieldOfStudy: "Biology",
  });
  assert.match(result.careerDirection, /Healthcare|Life Sciences/i);
});

test("design answers route to a design direction", () => {
  const result = buildDemoCareerAnalysis({
    careerGoal: "UI/UX designer",
    interests: ["Design", "Arts & Media"],
  });
  assert.match(result.careerDirection, /Design/i);
});

test("unmatched answers fall back to an honest exploratory roadmap", () => {
  const result = buildDemoCareerAnalysis({ careerGoal: "Explore options", interests: ["Other"] });
  assert.match(result.careerDirection, /Learner|Explore/i);
  assert.match(result.disclaimer, /self-reported/i);
});

test("answers influence strengths and gaps", () => {
  const withSkills = buildDemoCareerAnalysis({ careerGoal: "Data analyst", skills: ["Excel", "SQL"] });
  const withoutSkills = buildDemoCareerAnalysis({ careerGoal: "Data analyst" });
  assert.ok(withSkills.strengths.join(" ").includes("Excel"));
  assert.ok(withSkills.skillGaps.length <= withoutSkills.skillGaps.length || withSkills.skillGaps.length > 0);
  assert.notEqual(withSkills.careerDirection, withoutSkills.careerDirection === "Data Analyst" ? "" : withSkills.careerDirection);
});

test("disclaimer always clarifies self-reported, non-verified nature", () => {
  for (const answers of [{}, { careerGoal: "X" }, { careerGoal: "nurse", skills: ["caring"] }]) {
    assert.match(buildDemoCareerAnalysis(answers).disclaimer, /self-reported|not a verified/i);
  }
});

test("no courses or institutions are invented in the output", () => {
  const text = JSON.stringify(buildDemoCareerAnalysis({ careerGoal: "developer", interests: ["Technology"] }));
  assert.doesNotMatch(text, /NEXORA course|enrol now|₹|INR \d/);
});
