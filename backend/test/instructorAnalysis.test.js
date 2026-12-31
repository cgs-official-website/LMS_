const test = require("node:test");
const assert = require("node:assert/strict");

const { analyseInstructorApplication } = require("../services/instructorAnalysis");

const REQUIRED_KEYS = [
  "recommendation", "score", "scoreCriteria", "categories", "strengths", "weaknesses",
  "missingInformation", "documentReview", "inconsistencies", "suggestedQuestions",
  "explanation", "disclaimer", "limitations", "analysedAt", "engine",
];

const RECOMMENDATIONS = ["Strongly Suitable", "Suitable", "Further Review Required", "Not Recommended"];

const completeApp = {
  name: "Test Applicant",
  email: "applicant@example.com",
  phone: "+91 9000000000",
  areaOfExpertise: "Computer programming and software development",
  yearsExperience: 8,
  qualifications: "B.Tech Computer Science, M.Tech Software Engineering",
  portfolioUrl: "https://github.com/example",
  message: "I have 8 years of teaching and training experience in programming.",
};

test("produces the full structured contract for a complete application", () => {
  const result = analyseInstructorApplication(completeApp);
  for (const key of REQUIRED_KEYS) assert.ok(key in result, `missing ${key}`);
  assert.ok(RECOMMENDATIONS.includes(result.recommendation));
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.equal(result.categories.length, 7);
  assert.ok(result.strengths.length > 0);
  assert.equal(result.documentReview.supported, false);
  assert.equal(result.engine, "rule-based");
});

test("strong complete application scores higher than sparse one", () => {
  const strong = analyseInstructorApplication(completeApp);
  const sparse = analyseInstructorApplication({ name: "X", email: "x@y.com", areaOfExpertise: "something" });
  assert.ok(strong.score > sparse.score, `expected ${strong.score} > ${sparse.score}`);
  assert.ok(["Strongly Suitable", "Suitable"].includes(strong.recommendation));
  assert.ok(["Further Review Required", "Not Recommended"].includes(sparse.recommendation));
});

test("missing fields are reported honestly", () => {
  const result = analyseInstructorApplication({ name: "X", email: "x@y.com", areaOfExpertise: "maths" });
  assert.ok(result.missingInformation.includes("Qualifications"));
  assert.ok(result.missingInformation.includes("Portfolio / work samples link"));
  assert.ok(result.suggestedQuestions.length > 0);
});

test("document review reports no upload support without fabricating", () => {
  const result = analyseInstructorApplication(completeApp);
  assert.equal(result.documentReview.supported, false);
  const allIndicators = result.documentReview.indicators.map((i) => i.message).join(" ");
  assert.match(allIndicators, /does not support document uploads/i);
});

test("detects inconsistencies between fields", () => {
  const result = analyseInstructorApplication({
    name: "X", email: "x@y.com", areaOfExpertise: "entry level beginner topics",
    yearsExperience: 7, qualifications: "", portfolioUrl: "notaurl",
    message: "I have 10 years of experience teaching.",
  });
  assert.ok(result.inconsistencies.length >= 1);
});

test("disclaimer and limitations are always present", () => {
  const result = analyseInstructorApplication({});
  assert.ok(result.disclaimer.length > 20);
  assert.ok(result.limitations.length >= 3);
});

test("never auto-decides: recommendation is advisory text only", () => {
  const result = analyseInstructorApplication(completeApp);
  assert.ok(typeof result.recommendation === "string");
  assert.doesNotMatch(result.explanation, /approved|rejected|activated/i);
});
