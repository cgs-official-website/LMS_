// Rule-based career & skill discovery for demo mode. Scores the learner's
// self-reported answers against a fixed set of career profiles and produces
// the same structured contract the OpenAI path returns. No courses are named
// or invented — recommendations are general learning guidance only.

const DISCLAIMER =
  "This roadmap is an AI-generated estimate based on your self-reported answers — it is not a verified assessment of your abilities.";

const PROFILES = [
  {
    id: "software",
    direction: "Software Developer",
    keywords: ["software", "developer", "programmer", "coding", "web", "app", "application", "javascript", "python", "java", "programming", "technology"],
    skillsRequired: ["Programming fundamentals", "Data structures & algorithms", "Version control (Git)", "Databases", "API design", "Testing & debugging"],
    stages: [
      { stage: "Beginner", focus: "Programming foundations", topics: ["A first programming language", "Variables, loops & functions", "Basic HTML/CSS if web-focused"], projects: ["Build a small console app", "Create a personal webpage"] },
      { stage: "Intermediate", focus: "Building real applications", topics: ["Frontend frameworks", "Backend & APIs", "Databases & ORMs", "Git workflows"], projects: ["Full-stack todo or portfolio app", "REST API with a database"] },
      { stage: "Advanced", focus: "Engineering depth", topics: ["System design basics", "Performance & security", "Cloud deployment", "Testing strategies"], projects: ["Capstone project with deployment", "Contribute to an open-source project"] },
    ],
    projects: ["Personal portfolio website", "Todo/notes app with a backend", "Small API project", "Open-source contribution"],
    topics: ["Programming fundamentals", "Web development", "Databases", "Version control", "System design"],
    nextSteps: ["Pick one beginner-friendly language and complete a small project", "Set up Git and publish code publicly", "Build a portfolio project within your timeline"],
  },
  {
    id: "data",
    direction: "Data Analyst",
    keywords: ["data", "analytics", "analyst", "statistics", "excel", "sql", "business intelligence", "dashboard"],
    skillsRequired: ["Statistics fundamentals", "SQL", "Spreadsheet analysis", "Data visualisation", "Storytelling with data"],
    stages: [
      { stage: "Beginner", focus: "Data literacy", topics: ["Descriptive statistics", "Spreadsheet formulas", "Data cleaning basics"], projects: ["Analyse a public dataset in a spreadsheet", "Create a simple chart report"] },
      { stage: "Intermediate", focus: "Querying & visualising", topics: ["SQL queries", "BI tools (e.g. dashboards)", "Data cleaning at scale"], projects: ["Dashboard on a real dataset", "SQL project answering business questions"] },
      { stage: "Advanced", focus: "Applied analytics", topics: ["A/B testing concepts", "Predictive basics", "Stakeholder communication"], projects: ["End-to-end analysis case study", "Portfolio of 3 dashboards"] },
    ],
    projects: ["Public dataset analysis", "Interactive dashboard", "Case-study write-up for stakeholders"],
    topics: ["Statistics", "SQL", "Data visualisation", "Spreadsheets", "Business intelligence"],
    nextSteps: ["Learn SQL basics and practise on a public dataset", "Complete one end-to-end analysis project", "Build a portfolio of dashboards"],
  },
  {
    id: "design",
    direction: "UI/UX Designer",
    keywords: ["design", "ui", "ux", "figma", "graphic", "creative", "art", "visual", "product design"],
    skillsRequired: ["Design fundamentals", "Figma or similar tools", "User research basics", "Prototyping", "Visual communication"],
    stages: [
      { stage: "Beginner", focus: "Design fundamentals", topics: ["Colour, typography & layout", "Design tool basics", "Design critique"], projects: ["Redesign a familiar app screen", "Create a mini design system"] },
      { stage: "Intermediate", focus: "User-centred design", topics: ["User research", "Wireframing & prototyping", "Usability testing"], projects: ["End-to-end app flow prototype", "Usability test with 3+ users"] },
      { stage: "Advanced", focus: "Product design", topics: ["Design systems", "Accessibility", "Portfolio storytelling"], projects: ["Case study with research to hi-fi", "Portfolio-ready project"] },
    ],
    projects: ["App redesign case study", "Interactive prototype", "Personal portfolio site"],
    topics: ["Design fundamentals", "Figma", "User research", "Prototyping", "Design systems"],
    nextSteps: ["Learn one design tool and complete a small redesign", "Study 3 published case studies", "Build a portfolio project"],
  },
  {
    id: "marketing",
    direction: "Digital Marketing Specialist",
    keywords: ["marketing", "seo", "social media", "content", "brand", "advertising", "business", "sales", "communication"],
    skillsRequired: ["Digital marketing channels", "Content creation", "SEO fundamentals", "Analytics & reporting", "Communication"],
    stages: [
      { stage: "Beginner", focus: "Marketing basics", topics: ["Marketing funnel", "Social media platforms", "Content writing"], projects: ["Run a small content campaign", "Analyse a brand's social presence"] },
      { stage: "Intermediate", focus: "Channel skills", topics: ["SEO on-page basics", "Paid ads fundamentals", "Email marketing"], projects: ["SEO audit of a website", "Small ad campaign experiment"] },
      { stage: "Advanced", focus: "Strategy & analytics", topics: ["Campaign strategy", "Marketing analytics", "Brand positioning"], projects: ["Full campaign with measured results", "Case study portfolio"] },
    ],
    projects: ["Content calendar for a real brand", "SEO audit report", "Small paid campaign experiment"],
    topics: ["Digital marketing", "SEO", "Content creation", "Social media", "Marketing analytics"],
    nextSteps: ["Pick one channel (SEO or social) and study it deeply", "Create sample campaigns for practice", "Measure and document your results"],
  },
  {
    id: "healthcare",
    direction: "Healthcare & Life Sciences Professional",
    keywords: ["health", "medical", "nursing", "doctor", "pharma", "biology", "life science", "medicine", "hospital", "wellness"],
    skillsRequired: ["Domain knowledge in life sciences", "Communication & empathy", "Research literacy", "Regulatory awareness", "Data handling"],
    stages: [
      { stage: "Beginner", focus: "Foundations", topics: ["Core science concepts", "Health terminology", "Study skills"], projects: ["Literature review of one health topic", "Public health awareness poster"] },
      { stage: "Intermediate", focus: "Applied skills", topics: ["Clinical or lab basics", "Health data & records", "Patient/client communication"], projects: ["Case-based study", "Community health project"] },
      { stage: "Advanced", focus: "Specialisation", topics: ["Advanced domain topics", "Research methods", "Professional certifications"], projects: ["Research or capstone project", "Portfolio for clinical roles"] },
    ],
    projects: ["Literature review", "Community health awareness campaign", "Case-study portfolio"],
    topics: ["Life sciences", "Health communication", "Research methods", "Health data"],
    nextSteps: ["Confirm prerequisites for your target role", "Strengthen core science subjects", "Seek mentorship or certification guidance"],
  },
  {
    id: "education",
    direction: "Educator / Learning Professional",
    keywords: ["teach", "teacher", "education", "tutor", "trainer", "learning", "school", "instruction"],
    skillsRequired: ["Subject mastery", "Lesson planning", "Communication & presentation", "Assessment design", "Patience & adaptability"],
    stages: [
      { stage: "Beginner", focus: "Teaching fundamentals", topics: ["Learning theories basics", "Lesson structure", "Classroom communication"], projects: ["Plan and deliver a mini-lesson", "Create study materials for one topic"] },
      { stage: "Intermediate", focus: "Instructional skills", topics: ["Curriculum design", "Assessment & feedback", "Ed-tech tools"], projects: ["Full course module you design", "Workshop for peers"] },
      { stage: "Advanced", focus: "Education leadership", topics: ["Learning analytics", "Inclusive education", "Program design"], projects: ["Capstone course or programme", "Published teaching portfolio"] },
    ],
    projects: ["Mini-lesson delivery", "Course module design", "Peer workshop facilitation"],
    topics: ["Pedagogy", "Curriculum design", "Assessment", "Ed-tech", "Communication"],
    nextSteps: ["Identify the subject and age group you want to teach", "Complete a teaching-methods course", "Practice with a small group"],
  },
  {
    id: "finance",
    direction: "Finance & Business Professional",
    keywords: ["finance", "accounting", "business", "bank", "investment", "economics", "mba", "management", "commerce"],
    skillsRequired: ["Financial literacy", "Accounting basics", "Spreadsheet modelling", "Business communication", "Analytical thinking"],
    stages: [
      { stage: "Beginner", focus: "Financial fundamentals", topics: ["Accounting basics", "Personal finance concepts", "Business terminology"], projects: ["Personal budget model", "Analyse a company's annual report"] },
      { stage: "Intermediate", focus: "Business skills", topics: ["Financial statements", "Excel modelling", "Market basics"], projects: ["Valuation exercise", "Business case write-up"] },
      { stage: "Advanced", focus: "Professional depth", topics: ["Advanced finance topics", "Strategy & leadership", "Certifications (e.g. CFA/CPA tracks)"], projects: ["Investment analysis project", "Internship or certification prep"] },
    ],
    projects: ["Financial model in a spreadsheet", "Company analysis report", "Business case presentation"],
    topics: ["Accounting", "Financial modelling", "Business analytics", "Economics", "Excel"],
    nextSteps: ["Build strong spreadsheet skills", "Study one finance certification path", "Analyse real company reports regularly"],
  },
  {
    id: "engineering",
    direction: "Engineering Professional",
    keywords: ["engineer", "engineering", "mechanical", "electrical", "civil", "electronics", "hardware", "robotics"],
    skillsRequired: ["Math & physics foundations", "Engineering tools", "CAD or domain software", "Problem-solving", "Project documentation"],
    stages: [
      { stage: "Beginner", focus: "Core math & science", topics: ["Calculus & physics basics", "Engineering drawing", "Programming basics"], projects: ["Solve applied math problems", "Simple CAD or simulation exercise"] },
      { stage: "Intermediate", focus: "Domain tools", topics: ["Domain-specific software", "Materials & systems", "Lab or project work"], projects: ["Design-and-build mini project", "Lab report portfolio"] },
      { stage: "Advanced", focus: "Professional practice", topics: ["Advanced engineering topics", "Standards & safety", "Professional licensure path"], projects: ["Capstone engineering project", "Industry internship"] },
    ],
    projects: ["CAD design exercise", "Simulation or lab project", "Capstone build"],
    topics: ["Math & physics", "CAD tools", "Domain engineering", "Project documentation"],
    nextSteps: ["Strengthen math/physics prerequisites", "Learn the core tools of your branch", "Start a small hands-on project"],
  },
];

const GENERIC_PROFILE = {
  direction: "Lifelong Learner — Explore & Decide",
  skillsRequired: ["Goal clarity", "Structured learning habits", "Foundational knowledge in your field", "Portfolio building", "Time management"],
  stages: [
    { stage: "Beginner", focus: "Explore options", topics: ["Career research methods", "Introductory courses in 2-3 fields"], projects: ["Career exploration journal", "Intro course certificates"] },
    { stage: "Intermediate", focus: "Test & narrow down", topics: ["Skill assessments", "Informational interviews", "Short projects per option"], projects: ["Mini-project in your top choice", "Talk to 2 professionals"] },
    { stage: "Advanced", focus: "Commit & go deep", topics: ["Specialised skills", "Mentorship", "Job/role readiness"], projects: ["Portfolio project", "Application-ready profile"] },
  ],
  projects: ["Career exploration plan", "Intro courses in shortlisted fields", "First portfolio project"],
  topics: ["Career research", "Skill building", "Portfolio development", "Networking basics"],
  nextSteps: ["List your top 3 interests and research each for a week", "Take one introductory course", "Revisit this assessment once you have more clarity"],
};

function collectText(answers) {
  const parts = [];
  for (const key of ["careerGoal", "goalExpectation", "fieldOfStudy", "academics", "experience", "interestDetails", "shortTermGoals", "longTermGoals"]) {
    if (typeof answers[key] === "string" && answers[key].trim()) parts.push(answers[key]);
  }
  for (const key of ["skills", "interests", "learningStyles"]) {
    const value = answers[key];
    if (Array.isArray(value)) parts.push(value.join(" "));
    else if (typeof value === "string" && value.trim()) parts.push(value);
  }
  return parts.join(" ").toLowerCase();
}

function scoreProfile(profile, text) {
  return profile.keywords.reduce((score, keyword) => score + (text.includes(keyword) ? 1 : 0), 0);
}

function buildDemoCareerAnalysis(answers = {}) {
  const text = collectText(answers);
  const ranked = PROFILES
    .map((profile) => ({ profile, score: scoreProfile(profile, text) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const profile = best && best.score > 0 ? best.profile : GENERIC_PROFILE;

  // Treat the user's self-reported skills as strengths; estimate gaps by
  // comparing against the profile's required skills at keyword level.
  const userSkills = [];
  const rawSkills = Array.isArray(answers.skills) ? answers.skills : typeof answers.skills === "string" ? answers.skills.split(/[,;]+/) : [];
  for (const skill of rawSkills) {
    const trimmed = String(skill).trim();
    if (trimmed) userSkills.push(trimmed.slice(0, 120));
  }
  const skillText = `${text} ${userSkills.join(" ").toLowerCase()}`;

  const strengths = [];
  if (answers.careerGoal && String(answers.careerGoal).trim()) strengths.push("A clearly stated career goal");
  if (userSkills.length) strengths.push(`Self-reported skills: ${userSkills.slice(0, 5).join(", ")}`);
  if (Array.isArray(answers.interests) && answers.interests.length) strengths.push(`Defined interests: ${answers.interests.slice(0, 4).join(", ")}`);
  if (answers.experience && String(answers.experience).trim()) strengths.push("Some prior learning or work experience");
  if (!strengths.length) strengths.push("Motivation to grow — your answers show willingness to learn");

  const skillGaps = profile.skillsRequired.filter(
    (skill) => !skillText.includes(skill.toLowerCase().split(/\s+/)[0])
  );

  const educationNote = answers.educationLevel
    ? ` Given your ${String(answers.educationLevel).toLowerCase()} background${answers.fieldOfStudy ? ` in ${answers.fieldOfStudy}` : ""}, the roadmap below is paced accordingly.`
    : "";

  const timelineNote = answers.timeline
    ? ` Your stated timeline is "${answers.timeline}", so sequence the stages to fit it.`
    : "";

  return {
    careerDirection: profile.direction,
    summary: `Based on your answers, ${profile.direction.toLowerCase()} looks like a strong direction for you.${educationNote}${timelineNote} The stages below take you from foundations to job-ready projects.`,
    skillsRequired: profile.skillsRequired,
    strengths,
    skillGaps,
    learningStages: profile.stages,
    recommendedProjects: profile.projects,
    learningTopics: profile.topics,
    nextSteps: profile.nextSteps,
    disclaimer: DISCLAIMER,
  };
}

module.exports = { buildDemoCareerAnalysis };
