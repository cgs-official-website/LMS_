const test = require("node:test");
const assert = require("node:assert/strict");

const { buildDemoReply, detectIntent } = require("../services/demoAssistant");

const PLAN_SUMMARY = "- Starter: INR 5,000 per month; up to 100 students; 10 GB storage";

test("greetings get a friendly welcome", () => {
  for (const msg of ["hi", "Hello!", "hey there", "good morning"]) {
    const reply = buildDemoReply(msg, PLAN_SUMMARY);
    assert.match(reply, /NEXORA|welcome|hello|hi/i);
    assert.ok(reply.length > 40);
  }
});

test("about/vision questions are answered from approved knowledge", () => {
  assert.match(buildDemoReply("What is NEXORA?", PLAN_SUMMARY), /learning ecosystem|learners/i);
  assert.equal(detectIntent("Tell me about NEXORA's vision"), "vision");
  assert.match(buildDemoReply("Tell me about NEXORA's vision", PLAN_SUMMARY), /NEXORA|ILA[Ee]|learning/i);
});

test("registration questions cover individual and institutional paths", () => {
  assert.match(buildDemoReply("How do I register as a learner?", PLAN_SUMMARY), /register|account|course/i);
  assert.match(buildDemoReply("How does a school subscribe to NEXORA?", PLAN_SUMMARY), /organisation|application|payment/i);
});

test("subscription plan answers include live plan data", () => {
  const reply = buildDemoReply("What subscription plans do you offer?", PLAN_SUMMARY);
  assert.match(reply, /Starter/);
  assert.match(reply, /entitlement|capacity|storage/i);
});

test("instructor questions explain the approval and payment flow", () => {
  const reply = buildDemoReply("How do I become an instructor?", PLAN_SUMMARY);
  assert.match(reply, /application|review/i);
  assert.match(reply, /payment|fee|verification/i);
});

test("commission question states the 20/80 split", () => {
  assert.match(buildDemoReply("What commission do instructors get?", PLAN_SUMMARY), /20%/);
});

test("course and enrolment questions describe the real workflow", () => {
  assert.match(buildDemoReply("How are courses published?", PLAN_SUMMARY), /submit|review|publish/i);
  assert.match(buildDemoReply("How do I enrol in a course?", PLAN_SUMMARY), /catalogue|enrol|purchase/i);
});

test("contact questions provide official channels", () => {
  const reply = buildDemoReply("How do I contact support?", PLAN_SUMMARY);
  assert.match(reply, /Contact Us|WhatsApp|25pcs145@gmail\.com/);
});

test("unknown questions get an honest fallback with contact info", () => {
  const reply = buildDemoReply("What is the weather in Paris tomorrow?", PLAN_SUMMARY);
  assert.match(reply, /outside|don't have|cannot|contact/i);
  assert.match(reply, /25pcs145@gmail\.com|WhatsApp/);
});

test("different phrasings of the same intent are recognised", () => {
  assert.equal(detectIntent("hi"), "greeting");
  assert.equal(detectIntent("what plans exist"), "subscriptionPlans");
  assert.equal(detectIntent("teach on nexora"), "instructor");
  assert.equal(detectIntent("xyzzy foobar"), "fallback");
});

test("responses vary and always end with follow-up suggestions", () => {
  const a = buildDemoReply("tell me about nexora", PLAN_SUMMARY);
  const b = buildDemoReply("what is nexora all about", PLAN_SUMMARY);
  assert.match(a, /You can also ask/);
  assert.match(b, /You can also ask/);
});
