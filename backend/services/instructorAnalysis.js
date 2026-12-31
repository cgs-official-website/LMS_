// Rule-based instructor application analysis for demo mode. Evaluates the
// self-reported application fields against deterministic rubric rules and
// produces the same structured contract the OpenAI path returns. All findings
// are advisory only — the engine never approves or rejects anyone, and it
// never claims documents were verified (the application form has no upload
// mechanism, so document review is reported honestly as unsupported).

const DISCLAIMER =
  "This assessment is an AI-generated advisory based on self-reported application details. It is not a verified evaluation of the applicant's qualifications, documents or teaching ability, and the final decision always rests with the Super Admin.";

const SUBJECT_DOMAINS = [
  { id: "technology", keywords: ["programming", "software", "coding", "developer", "web", "app", "data", "ai", "artificial intelligence", "machine learning", "python", "java", "javascript", "it", "computer", "cyber", "cloud", "database", "sql", "technology", "tech"] },
  { id: "science", keywords: ["science", "physics", "chemistry", "biology", "mathematics", "maths", "math", "stem", "research"] },
  { id: "business", keywords: ["business", "management", "mba", "finance", "accounting", "marketing", "sales", "entrepreneurship", "commerce", "economics"] },
  { id: "humanities", keywords: ["english", "literature", "history", "geography", "social", "psychology", "sociology", "philosophy", "languages", "humanities"] },
  { id: "design", keywords: ["design", "ui", "ux", "graphic", "creative", "art", "animation", "photography", "architecture"] },
  { id: "health", keywords: ["health", "medical", "nursing", "pharmacy", "nutrition", "fitness", "yoga", "wellness", "biology", "anatomy"] },
  { id: "vocational", keywords: ["electrical", "mechanical", "civil", "automobile", "plumbing", "welding", "electrician", "trades", "vocational", "manufacturing"] },
  { id: "education", keywords: ["teaching", "education", "pedagogy", "curriculum", "school", "training", "learning", "tutor"] },
];

const QUALIFICATION_SIGNALS = [
  "degree", "bachelor", "master", "phd", "mba", "b.tech", "b.e", "m.tech", "bsc", "msc", "ba", "ma",
  "diploma", "certificate", "certified", "graduation", "postgraduate", "undergraduate", "university", "college",
];

const TEACHING_SIGNALS = [
  "teaching", "teacher", "taught", "trainer", "training", "mentor", "mentoring", "instructor", "faculty",
  "lecturer", "professor", "tutor", "coach", "workshop", "seminar", "course", "curriculum", "classroom",
];

const PROFESSIONAL_SIGNALS = [
  "industry", "professional", "engineer", "developer", "consultant", "manager", "executive", "analyst",
  "designer", "architect", "entrepreneur", "freelance", "company", "corporate", "worked", "experience",
];

const PORTFOLIO_SIGNALS = ["portfolio", "github", "behance", "dribbble", "linkedin", "website", "blog", "youtube", "medium"];

const text = (value) => (typeof value === "string" ? value.trim() : "");
const lower = (value) => text(value).toLowerCase();

function hasAny(haystack, needles) {
  return needles.some((needle) => haystack.includes(needle));
}

function evaluateFieldPresence(application) {
  const missing = [];
  if (!text(application.areaOfExpertise)) missing.push("Area of expertise");
  if (application.yearsExperience === null || application.yearsExperience === undefined) missing.push("Years of experience");
  if (!text(application.qualifications)) missing.push("Qualifications");
  if (!text(application.portfolioUrl)) missing.push("Portfolio / work samples link");
  if (!text(application.phone)) missing.push("Phone number");
  if (!text(application.message)) missing.push("Motivation / additional message");
  return missing;
}

function detectDomains(application) {
  const corpus = `${lower(application.areaOfExpertise)} ${lower(application.qualifications)} ${lower(application.message)}`;
  return SUBJECT_DOMAINS.filter((domain) => hasAny(corpus, domain.keywords)).map((domain) => domain.id);
}

function buildDocumentReview(application) {
  const indicators = [];
  const qualifications = lower(application.qualifications);
  const portfolio = lower(application.portfolioUrl);

  indicators.push({
    type: "limitation",
    message: "The instructor application form does not support document uploads, so uploaded certificates, resumes and portfolios cannot be analysed or verified.",
  });
  indicators.push({
    type: "unverifiable",
    message: "All qualifications and experience details are applicant-provided claims and have not been independently verified.",
  });

  if (!text(application.qualifications)) {
    indicators.push({ type: "missing", message: "No qualifications were provided — supporting certificates cannot be checked." });
  } else if (!hasAny(qualifications, QUALIFICATION_SIGNALS)) {
    indicators.push({ type: "attention", message: "Qualifications text does not mention a recognised degree, diploma or certification — request documentary evidence." });
  }

  if (portfolio && !hasAny(portfolio, PORTFOLIO_SIGNALS)) {
    indicators.push({ type: "attention", message: "Portfolio URL appears to be a generic link — verify it actually showcases the applicant's work." });
  }

  return {
    supported: false,
    summary: "Document review is limited: this application collects no uploaded files. Only self-reported text fields were analysed.",
    indicators,
  };
}

function detectInconsistencies(application) {
  const inconsistencies = [];
  const years = application.yearsExperience;
  const qualifications = lower(application.qualifications);
  const message = lower(application.message);
  const expertise = lower(application.areaOfExpertise);

  if (years !== null && years !== undefined && years >= 10 && !hasAny(qualifications, QUALIFICATION_SIGNALS) && !text(application.qualifications)) {
    inconsistencies.push("Applicant claims 10+ years of experience but provided no qualifications — verify background during interview.");
  }
  if (years !== null && years !== undefined && years === 0 && hasAny(message, ["year", "experience"]) && /\b\d+\s*\+?\s*years?\b/.test(message) && !/\b0\s*years?\b/.test(message)) {
    inconsistencies.push("Message mentions years of experience while the experience field states 0 — confirm actual experience.");
  }
  if (text(application.portfolioUrl) && !/^https?:\/\//i.test(application.portfolioUrl)) {
    inconsistencies.push("Portfolio URL is not a valid http(s) link — it may be incomplete or incorrect.");
  }
  if (hasAny(expertise, ["beginner", "fresher", "entry"]) && years !== null && years !== undefined && years >= 5) {
    inconsistencies.push("Area of expertise suggests entry-level focus while experience states 5+ years — clarify career stage.");
  }
  return inconsistencies;
}

function buildCategories(application, domains, missing) {
  const expertise = lower(application.areaOfExpertise);
  const qualifications = lower(application.qualifications);
  const message = lower(application.message);
  const years = application.yearsExperience;
  const corpus = `${expertise} ${qualifications} ${message}`;

  const subjectRelevance = domains.length
    ? { evaluation: "Adequate", notes: `Application aligns with recognised subject domains: ${domains.join(", ")}. Relevance should be confirmed against the specific subjects NEXORA offers.` }
    : { evaluation: "Further review", notes: "The stated area of expertise could not be matched to a recognised subject domain — ask the applicant to specify subjects they can teach." };

  const qualificationEval = !text(application.qualifications)
    ? { evaluation: "Missing", notes: "No qualifications provided." }
    : hasAny(qualifications, QUALIFICATION_SIGNALS)
      ? { evaluation: "Adequate", notes: "Qualifications mention recognised credentials (self-reported, unverified)." }
      : { evaluation: "Limited", notes: "Qualifications provided but no recognised credential keywords detected — request certificates." };

  const experienceEval = years === null || years === undefined
    ? { evaluation: "Missing", notes: "Years of experience not provided." }
    : years >= 5
      ? { evaluation: "Strong", notes: `${years} years of self-reported experience suggests substantial exposure.` }
      : years >= 2
        ? { evaluation: "Adequate", notes: `${years} years of self-reported experience.` }
        : { evaluation: "Limited", notes: `${years} years of self-reported experience — limited professional exposure.` };

  const teachingEvidence = hasAny(corpus, TEACHING_SIGNALS)
    ? { evaluation: "Adequate", notes: "Application mentions teaching, training or mentoring experience." }
    : { evaluation: "Limited", notes: "No explicit teaching or training experience mentioned — probe for classroom or workshop experience." };

  const professionalEvidence = hasAny(corpus, PROFESSIONAL_SIGNALS)
    ? { evaluation: "Adequate", notes: "Professional/industry background is described." }
    : { evaluation: "Unable to assess", notes: "Insufficient detail on professional background." };

  const portfolioEval = text(application.portfolioUrl)
    ? { evaluation: "Adequate", notes: "A portfolio/work link was provided (not fetched or verified)." }
    : { evaluation: "Missing", notes: "No portfolio or work samples provided." };

  const completenessEval = missing.length === 0
    ? { evaluation: "Strong", notes: "All application fields are completed." }
    : { evaluation: missing.length <= 2 ? "Adequate" : "Limited", notes: `${missing.length} field(s) incomplete: ${missing.join(", ")}.` };

  return [
    { name: "Subject relevance", ...subjectRelevance },
    { name: "Qualifications", ...qualificationEval },
    { name: "Professional experience", ...experienceEval },
    { name: "Teaching / training evidence", ...teachingEvidence },
    { name: "Professional background", ...professionalEvidence },
    { name: "Portfolio & work evidence", ...portfolioEval },
    { name: "Application completeness", ...completenessEval },
  ];
}

function scoreApplication(application, categories, missing, inconsistencies) {
  // Advisory rubric only — not a measure of actual teaching ability.
  let score = 40;
  const years = application.yearsExperience;
  if (years !== null && years !== undefined) score += Math.min(20, years * 2);
  if (text(application.qualifications)) score += 15;
  if (hasAny(lower(application.qualifications), QUALIFICATION_SIGNALS)) score += 5;
  if (text(application.portfolioUrl)) score += 10;
  if (hasAny(`${lower(application.areaOfExpertise)} ${lower(application.message)}`, TEACHING_SIGNALS)) score += 10;
  score -= missing.length * 4;
  score -= inconsistencies.length * 6;
  return Math.max(0, Math.min(100, score));
}

function recommend(score, categories, inconsistencies) {
  const missingCount = categories.filter((c) => c.evaluation === "Missing").length;
  const limitedCount = categories.filter((c) => c.evaluation === "Limited" || c.evaluation === "Unable to assess").length;

  if (inconsistencies.length >= 2 || score < 35) return "Not Recommended";
  if (missingCount >= 3 || score < 50) return "Further Review Required";
  if (score >= 75 && limitedCount <= 1) return "Strongly Suitable";
  if (score >= 55) return "Suitable";
  return "Further Review Required";
}

function buildStrengthsWeaknesses(application, categories, missing, inconsistencies, domains) {
  const strengths = [];
  const weaknesses = [];
  const years = application.yearsExperience;

  if (years !== null && years !== undefined && years >= 5) strengths.push(`${years} years of self-reported professional experience`);
  if (hasAny(lower(application.qualifications), QUALIFICATION_SIGNALS)) strengths.push("Qualifications reference recognised credentials (unverified)");
  if (text(application.portfolioUrl)) strengths.push("Portfolio/work link provided");
  if (domains.length) strengths.push(`Subject area recognised: ${domains.join(", ")}`);
  if (hasAny(`${lower(application.areaOfExpertise)} ${lower(application.message)}`, TEACHING_SIGNALS)) strengths.push("Explicit teaching/training experience mentioned");
  if (!missing.length) strengths.push("Application form fully completed");

  if (!text(application.qualifications)) weaknesses.push("No qualifications provided");
  if (!text(application.portfolioUrl)) weaknesses.push("No portfolio or work samples link");
  if (years === null || years === undefined) weaknesses.push("Years of experience not stated");
  else if (years < 2) weaknesses.push("Limited professional experience stated");
  if (!hasAny(`${lower(application.areaOfExpertise)} ${lower(application.message)}`, TEACHING_SIGNALS)) weaknesses.push("No teaching or training experience mentioned");
  weaknesses.push(...inconsistencies);
  if (!domains.length) weaknesses.push("Subject area is vague — cannot confirm teaching relevance");

  return { strengths, weaknesses };
}

function buildQuestions(application, categories, missing) {
  const questions = [];
  if (missing.includes("Qualifications")) questions.push("Could you share your highest educational qualification and institution?");
  if (missing.includes("Portfolio / work samples link")) questions.push("Can you provide a portfolio, GitHub, LinkedIn or sample work link?");
  if (!hasAny(`${lower(application.areaOfExpertise)} ${lower(application.message)}`, TEACHING_SIGNALS)) questions.push("What teaching, tutoring, training or mentoring experience do you have?");
  if (missing.includes("Years of experience")) questions.push("How many years of professional or teaching experience do you have?");
  const vague = categories.find((c) => c.name === "Subject relevance")?.evaluation === "Further review";
  if (vague) questions.push("Which specific subjects or topics are you most confident teaching?");
  questions.push("Can you provide supporting documents (certificates, experience letters) for verification?");
  return questions.slice(0, 6);
}

function buildExplanation(application, recommendation, score, categories) {
  const parts = [
    `The application was assessed on ${categories.length} categories using a weighted rubric of completeness, relevance, experience depth and evidence quality.`,
    `The advisory score is ${score}/100 — it reflects how complete and verifiable the application details are, not the applicant's actual teaching ability.`,
  ];
  const weakest = categories.filter((c) => ["Missing", "Limited", "Unable to assess", "Further review"].includes(c.evaluation)).map((c) => c.name);
  if (weakest.length) parts.push(`Areas needing attention: ${weakest.join(", ")}.`);
  if (recommendation === "Strongly Suitable" || recommendation === "Suitable") {
    parts.push("The application is reasonably complete with relevant signals; manual verification of claims is still recommended before approval.");
  } else {
    parts.push("The application has gaps or inconsistencies that should be clarified with the applicant or verified manually before a decision.");
  }
  parts.push("Because the form collects no documents, no certificates or credentials could be verified — treat all qualifications as unconfirmed claims.");
  return parts.join(" ");
}

function analyseInstructorApplication(application) {
  const app = {
    name: application?.name,
    email: application?.email,
    phone: application?.phone,
    areaOfExpertise: application?.areaOfExpertise,
    yearsExperience: application?.yearsExperience,
    qualifications: application?.qualifications,
    portfolioUrl: application?.portfolioUrl,
    message: application?.message,
  };

  const missing = evaluateFieldPresence(app);
  const domains = detectDomains(app);
  const inconsistencies = detectInconsistencies(app);
  const categories = buildCategories(app, domains, missing);
  const score = scoreApplication(app, categories, missing, inconsistencies);
  const recommendation = recommend(score, categories, inconsistencies);
  const { strengths, weaknesses } = buildStrengthsWeaknesses(app, categories, missing, inconsistencies, domains);

  return {
    recommendation,
    score,
    scoreCriteria:
      "Advisory rubric (0-100): completeness of fields, presence of recognised credentials, years of experience, teaching evidence, portfolio and consistency checks. It measures application quality, not teaching ability.",
    categories,
    strengths,
    weaknesses,
    missingInformation: missing,
    documentReview: buildDocumentReview(app),
    inconsistencies,
    suggestedQuestions: buildQuestions(app, categories, missing),
    explanation: buildExplanation(app, recommendation, score, categories),
    disclaimer: DISCLAIMER,
    limitations: [
      "No document uploads are supported by the instructor application form, so certificates and resumes cannot be analysed.",
      "All findings are based on self-reported text only and are unverified.",
      "This assessment is advisory — the Super Admin makes the final approve/reject decision.",
    ],
    analysedAt: new Date().toISOString(),
    engine: "rule-based",
  };
}

module.exports = { analyseInstructorApplication, DISCLAIMER };
