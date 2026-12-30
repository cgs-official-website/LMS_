// Rule-based demo responder for NEXORA AI. Used when AI_DEMO_MODE=true or
// when the OpenAI provider is unavailable/unconfigured. Every answer is built
// strictly from the approved NEXORA knowledge — no invented features, prices
// or policies. Plan figures come from the live database via planSummary.

const normalize = (text) => String(text || "").toLowerCase();

const pickVariant = (variants, seed) => {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return variants[hash % variants.length];
};

const FOLLOW_UP =
  "\n\nYou can also ask me about NEXORA's mission, individual registration, institutional subscriptions, instructor onboarding, course publishing, or how to contact the team.";

const RESPONSES = {
  greeting: [
    "Hello! Great to see you. I'm NEXORA AI — I can help you explore the NEXORA learning ecosystem, from individual courses to institutional programmes. What would you like to know?",
    "Hi there! Welcome to NEXORA. Ask me anything about our platform — registration, subscriptions, courses, instructors or getting started.",
    "Hey! I'm NEXORA AI, your guide to the platform. Whether you're a learner, an organisation or an aspiring instructor, I can point you in the right direction.",
  ],

  about: [
    "NEXORA is a learning ecosystem that connects individual learners, instructors and organisations — schools, colleges, universities, training institutes and corporates — on one platform for courses, assessments and institutional learning.",
    "NEXORA brings learners, teachers and institutions together: individuals discover and purchase courses, instructors publish and teach them, and organisations run structured programmes for their students through dedicated panels.",
  ],

  vision: [
    "NEXORA's vision centres on the ILAE concept — an integrated learning ecosystem that unifies Institutions, Learners and Educators so that quality education reaches everyone through one connected platform.",
    "At its core, NEXORA aims to make learning accessible and organised: institutions get structured panels and subscriptions, learners get personalised journeys, and instructors get a fair platform to share knowledge.",
  ],

  individualRegistration: [
    "Registering as an individual learner is straightforward: create an account on the NEXORA registration page, verify your details, and you'll have access to the public course catalogue. From there you can browse published courses and purchase the ones you want individually — no subscription is needed for individual learners.",
    "As an individual, you sign up through the Register page, log in, and explore the course catalogue. Individual learners purchase courses one at a time; there are no individual subscription plans on NEXORA.",
  ],

  institutionRegistration: [
    "Organisations — schools, colleges, universities, training institutes and corporates — apply online through the institutional registration flow. The Super Admin reviews each application, and the organisation activates after its subscription payment is recorded and verified.",
    "To bring NEXORA to your institution, submit an organisation application with your details. Once approved by the Super Admin and your subscription payment is verified, your organisation admin account becomes active and you can configure panels and add members.",
  ],

  subscriptionPlans: (planSummary) =>
    `NEXORA subscription plans are designed for organisations and are based on usage entitlements — student capacity, storage allowance, billing duration and related limits. They do not determine which panels are available; panel access is configured per organisation by the Super Admin.\n\nCurrent active plans:\n${planSummary || "Plan details are temporarily unavailable — please check the Pricing page."}\n\nIndividual learners don't need a subscription — they purchase courses individually.`,

  panels: [
    "Each organisation can be configured with these panels: Organisation Admin, Student, Teacher, Learner and Instructor. The Organisation Admin panel is always available to an active organisation, and the Super Admin decides which of the other panels each organisation receives — independently of its subscription plan.",
    "Panel access is an organisational setting, not a plan feature. The Super Admin enables or disables Organisation Admin, Student, Teacher, Learner and Instructor panels per organisation. Organisation Admin is always on for active organisations.",
  ],

  instructor: [
    "To become an instructor on NEXORA, submit an instructor application. The Super Admin reviews every application. Approval alone does not activate your account — you must then complete the publishing/onboarding fee payment, which must be verified before your instructor account is activated and login credentials are issued.",
    "The instructor journey is: apply → Super Admin review → publishing/onboarding fee payment → payment verification → account activation. Once active, you can create and submit courses for review; approved courses are published to the public catalogue.",
  ],

  commission: [
    "Instructors earn a 20% commission on eligible instructor course revenue, while NEXORA retains 80%. This commission applies to course revenue only — it never applies to organisation subscription revenue.",
    "Our revenue model is instructor-friendly: instructors keep 20% of eligible course sales and NEXORA keeps 80%. Organisation subscription payments are separate and are not part of the instructor commission.",
  ],

  courses: [
    "Courses on NEXORA are created by instructors and go through a review workflow: the instructor submits a course, the Super Admin reviews it, and once approved it is published to the public catalogue. Learners can then browse and enrol in published courses — individually where individual purchase is enabled.",
    "Course publishing works like this: instructors build courses with content and assessments, submit them for review, and the Super Admin approves or rejects them. Approved courses appear in the public catalogue where learners can discover and purchase them.",
  ],

  enrolment: [
    "Once a course is published, learners can find it in the public catalogue, view its details and enrol or purchase it individually where the instructor has enabled individual purchase.",
    "Enrolment is simple: browse the course catalogue, open a published course, and enrol or buy it if individual purchase is enabled. Organisation members may also access courses through their institution's panels.",
  ],

  features: [
    "NEXORA offers role-based panels for organisations (admin, student, teacher, learner, instructor), a public course catalogue, instructor course tools with content and assessments, subscription management for institutions, notifications, and support ticketing.",
    "Key platform features include: individual course purchases, organisational subscriptions with dedicated panels, instructor course creation and revenue sharing, assessments and progress tracking, and built-in communication and support tools.",
  ],

  contact: [
    "You can reach the NEXORA team through the Contact Us page on the website, on WhatsApp at +91 80121 05871, or by email at 25pcs145@gmail.com. The team is happy to help with registrations, subscriptions, instructor applications and general questions.",
    "For anything I can't answer, please use our official channels: the Contact Us page, WhatsApp +91 80121 05871, or email 25pcs145@gmail.com.",
  ],

  pricing: (planSummary) =>
    `Subscription pricing on NEXORA is organised around institutional plans — capacity, storage and duration entitlements — rather than individual learner plans, since learners purchase courses individually. Here's what's currently active:\n\n${planSummary || "Plan details are temporarily unavailable — please check the Pricing page for the latest information."}`,

  thanks: [
    "You're very welcome! If you have more questions about NEXORA, I'm right here. Is there anything else I can help you with?",
    "Happy to help! Feel free to ask about courses, subscriptions, instructor onboarding or anything else on the platform.",
  ],

  farewell: [
    "Goodbye for now! Feel free to come back anytime — I'm here whenever you have questions about NEXORA.",
    "Take care! Don't hesitate to return if you'd like to explore more about courses, subscriptions or getting started with NEXORA.",
  ],

  fallback: [
    "That's a great question, but it's outside what I can reliably answer about NEXORA. I don't want to guess and give you incorrect information. For this, please reach out through our Contact Us page, WhatsApp +91 80121 05871, or email 25pcs145@gmail.com — the team will be glad to help.",
    "I don't have verified information on that topic, and I'd rather be honest than guess. Please contact the NEXORA team via the Contact Us page, WhatsApp +91 80121 05871, or 25pcs145@gmail.com for a proper answer.",
    "That's beyond my approved NEXORA knowledge, so I can't answer it accurately. The best route is our Contact Us page, WhatsApp +91 80121 05871, or email 25pcs145@gmail.com.",
  ],
};

// Ordered intent rules — first match wins. Each entry: keywords that must ALL
// be absent/present handled via `any` (match if ANY keyword appears).
const INTENTS = [
  { intent: "greeting", any: ["^hi", "^hello", "^hey", "^good morning", "^good afternoon", "^good evening", "^namaste", "^hii", "^hello!"] },
  { intent: "thanks", any: ["thank", "thanks", "thankyou", "thx", "appreciate"] },
  { intent: "farewell", any: ["bye", "goodbye", "see you", "take care", "later"] },
  { intent: "commission", any: ["commission", "revenue share", "20%", "80%", "earn", "payout", "royalty"] },
  { intent: "instructor", any: ["instructor", "teacher apply", "become a teacher", "teach on", "teach course", "instructor application"] },
  { intent: "panels", any: ["panel", "organisation admin panel", "student panel", "teacher panel", "learner panel"] },
  { intent: "enrolment", any: ["enrol", "enroll", "join a course", "buy a course", "purchase course", "course price", "course cost"] },
  { intent: "subscriptionPlans", any: ["subscription plan", "plans", "pricing", "price", "cost", "fee", "billing", "subscription"] },
  { intent: "institutionRegistration", any: ["institution", "organisation", "organization", "school", "college", "university", "corporate", "institute", "organizational registration", "organisation registration"] },
  { intent: "individualRegistration", any: ["register", "registration", "sign up", "signup", "create account", "join", "individual learner", "learner register"] },
  { intent: "courses", any: ["course", "courses", "catalogue", "catalog", "curriculum", "what can i learn", "study"] },
  { intent: "features", any: ["feature", "features", "what does nexora", "platform offer", "capabilities", "functionality"] },
  { intent: "vision", any: ["vision", "mission", "ilae", "about nexora", "what is nexora", "who is nexora", "story", "aim"] },
  { intent: "about", any: ["nexora", "platform", "ecosystem", "learn", "learning"] },
  { intent: "contact", any: ["contact", "support", "help", "email", "whatsapp", "phone", "reach", "talk to", "human"] },
];

function detectIntent(message) {
  const text = normalize(message);
  // Greeting must be a short opening message, not just containing "hi".
  const compact = text.replace(/[^a-z\s]/g, "").trim();
  if (compact.split(/\s+/).length <= 4) {
    const greetingHit = INTENTS[0].any.some((pattern) =>
      pattern.startsWith("^") ? new RegExp(pattern).test(compact) : compact.includes(pattern)
    );
    if (greetingHit) return "greeting";
  }
  for (const { intent, any } of INTENTS) {
    if (intent === "greeting") continue;
    if (any.some((keyword) => text.includes(keyword))) return intent;
  }
  return "fallback";
}

function buildDemoReply(message, planSummary) {
  const intent = detectIntent(message);
  const seed = `${intent}:${normalize(message).slice(0, 40)}`;
  const responder = RESPONSES[intent];
  if (typeof responder === "function") {
    return responder(planSummary) + FOLLOW_UP;
  }
  return pickVariant(responder, seed) + FOLLOW_UP;
}

module.exports = { buildDemoReply, detectIntent };
