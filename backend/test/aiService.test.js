const test = require("node:test");
const assert = require("node:assert/strict");

const {
  ASSISTANT_RULES,
  CAREER_SYSTEM_PROMPT,
  assistantChat,
  careerDiscovery,
} = require("../services/aiService");

test("assistant rules encode the approved NEXORA knowledge and business rules", () => {
  const text = ASSISTANT_RULES.toLowerCase();
  for (const topic of ["subscription", "panel", "instructor", "20%", "contact"]) {
    assert.ok(text.includes(topic), `rules should mention ${topic}`);
  }
  assert.match(text, /never fabricate/i);
  assert.match(text, /untrusted/i);
});

test("career system prompt enforces JSON output and self-reported honesty", () => {
  assert.match(CAREER_SYSTEM_PROMPT, /json/i);
  assert.match(CAREER_SYSTEM_PROMPT, /self-reported/i);
  assert.match(CAREER_SYSTEM_PROMPT, /never claim verified ability/i);
  assert.match(CAREER_SYSTEM_PROMPT, /do not name or invent specific courses/i);
});

test("assistantChat falls back to the demo responder when no API key is configured", async () => {
  const previous = process.env.OPENAI_API_KEY;
  const previousDemo = process.env.AI_DEMO_MODE;
  delete process.env.OPENAI_API_KEY;
  delete process.env.AI_DEMO_MODE;
  try {
    const reply = await assistantChat({ message: "What is NEXORA?", history: [] });
    assert.equal(typeof reply, "string");
    assert.ok(reply.length > 20);
    assert.match(reply, /NEXORA/i);
  } finally {
    if (previous !== undefined) process.env.OPENAI_API_KEY = previous;
    if (previousDemo !== undefined) process.env.AI_DEMO_MODE = previousDemo;
  }
});

test("assistantChat uses the demo responder when AI_DEMO_MODE=true even with a key", async () => {
  const previous = process.env.OPENAI_API_KEY;
  const previousDemo = process.env.AI_DEMO_MODE;
  process.env.OPENAI_API_KEY = "sk-test-not-real";
  process.env.AI_DEMO_MODE = "true";
  try {
    const reply = await assistantChat({ message: "hello", history: [] });
    assert.equal(typeof reply, "string");
    assert.match(reply, /NEXORA|learning|course/i);
  } finally {
    if (previous !== undefined) process.env.OPENAI_API_KEY = previous;
    else delete process.env.OPENAI_API_KEY;
    if (previousDemo !== undefined) process.env.AI_DEMO_MODE = previousDemo;
    else delete process.env.AI_DEMO_MODE;
  }
});

test("careerDiscovery falls back to the rule-based engine when no API key is configured", async () => {
  const previous = process.env.OPENAI_API_KEY;
  const previousDemo = process.env.AI_DEMO_MODE;
  delete process.env.OPENAI_API_KEY;
  delete process.env.AI_DEMO_MODE;
  try {
    const analysis = await careerDiscovery({ answers: { careerGoal: "Software developer", interests: ["Technology"] } });
    assert.equal(typeof analysis, "object");
    assert.ok(analysis.careerDirection);
    assert.ok(Array.isArray(analysis.learningStages));
    assert.match(analysis.disclaimer, /self-reported/i);
  } finally {
    if (previous !== undefined) process.env.OPENAI_API_KEY = previous;
    if (previousDemo !== undefined) process.env.AI_DEMO_MODE = previousDemo;
  }
});
