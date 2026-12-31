const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const { assistantChat, careerDiscovery } = require("../services/aiService");

const router = express.Router();
router.use(authenticateToken);

// Simple per-user daily usage counters to bound AI API costs. Limits are
// configurable via environment variables; counters reset at UTC midnight.
const usage = new Map();

function usageWindow() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}`;
}

function checkRateLimit(req, res, { envKey, fallback, label }) {
  const limit = Number(process.env[envKey]) > 0 ? Number(process.env[envKey]) : fallback;
  const key = `${req.user.userId}:${label}:${usageWindow()}`;
  const entry = usage.get(key) || { count: 0 };
  if (entry.count >= limit) {
    res.set("Retry-After", String(Math.ceil((new Date(new Date().toISOString().slice(0, 10)).getTime() + 86400000 - Date.now()) / 1000)));
    return res.status(429).json({
      message: `Daily ${label} limit reached (${limit}). Please try again tomorrow.`,
    });
  }
  entry.count += 1;
  usage.set(key, entry);
  // Opportunistic cleanup so the map cannot grow unbounded.
  if (usage.size > 10000) {
    const today = usageWindow();
    for (const mapKey of usage.keys()) {
      if (!mapKey.endsWith(today)) usage.delete(mapKey);
    }
  }
  return null;
}

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const cleanString = (value, max = 2000) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

router.post("/assistant/chat", async (req, res) => {
  const limited = checkRateLimit(req, res, {
    envKey: "AI_CHAT_DAILY_LIMIT",
    fallback: 30,
    label: "assistant",
  });
  if (limited) return;

  const message = cleanString(req.body?.message, 1000);
  if (!message) {
    return res.status(400).json({ message: "A non-empty message of up to 1000 characters is required" });
  }

  let history = [];
  if (req.body?.history !== undefined) {
    if (!Array.isArray(req.body.history) || req.body.history.length > 20) {
      return res.status(400).json({ message: "history must be an array of at most 20 messages" });
    }
    history = req.body.history
      .filter((item) => isPlainObject(item) && ["user", "assistant"].includes(item.role))
      .slice(-10)
      .map((item) => ({ role: item.role, content: cleanString(item.content, 1000) }))
      .filter((item) => item.content);
  }

  try {
    const reply = await assistantChat({ message, history });
    return res.json({ reply });
  } catch (error) {
    if (error.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({ message: "The AI assistant is not available yet. Please contact NEXORA directly." });
    }
    console.error("AI assistant chat failed:", error.message);
    return res.status(502).json({ message: "The AI assistant is temporarily unavailable. Please try again." });
  }
});

const ASSESSMENT_FIELDS = [
  "careerGoal", "goalExpectation", "educationLevel", "fieldOfStudy", "academics",
  "skills", "experience", "proficiency", "interests", "interestDetails",
  "learningStyles", "timeline", "shortTermGoals", "longTermGoals",
];

router.post("/career-discovery/analyze", async (req, res) => {
  const limited = checkRateLimit(req, res, {
    envKey: "AI_ANALYSIS_DAILY_LIMIT",
    fallback: 5,
    label: "career-analysis",
  });
  if (limited) return;

  const body = req.body?.answers;
  if (!isPlainObject(body)) {
    return res.status(400).json({ message: "answers must be an object" });
  }

  const answers = {};
  for (const field of ASSESSMENT_FIELDS) {
    const value = body[field];
    if (Array.isArray(value)) {
      const items = value.filter((item) => typeof item === "string").map((item) => item.trim().slice(0, 120)).filter(Boolean).slice(0, 20);
      if (items.length) answers[field] = items;
    } else {
      const text = cleanString(value, field === "academics" || field === "experience" ? 1500 : 500);
      if (text) answers[field] = text;
    }
  }

  if (!answers.careerGoal) {
    return res.status(400).json({ message: "careerGoal is required" });
  }

  try {
    const analysis = await careerDiscovery({ answers });
    return res.json({ analysis });
  } catch (error) {
    if (error.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({ message: "AI career discovery is not available yet. Please contact NEXORA directly." });
    }
    console.error("AI career discovery failed:", error.message);
    return res.status(502).json({ message: "The AI analysis is temporarily unavailable. Please try again." });
  }
});

module.exports = router;
