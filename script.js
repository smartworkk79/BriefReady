const $ = (id) => document.getElementById(id);

const vagueWords = [
  "modern", "beautiful", "attractive", "quickly",
  "fast", "user-friendly", "professional", "simple",
  "advanced", "good", "best", "easy", "responsive"
];

const knownFeatures = [
  "contact page", "contact form", "login", "signup", "sign up", "registration",
  "dashboard", "payment", "search", "booking",
  "home page", "about page", "landing page", "gallery", "blog",
  "database", "authentication", "mobile app", "web app",
  "admin panel", "shopping cart", "online shopping",
  "e-commerce", "ecommerce", "checkout",
  "form", "cart", "api", "cms", "android", "ios",
  "notifications", "website", "portfolio"
];

const missingFieldRules = {
  "Deadline": [
    /\bdeadline\b/, /\bdue\s+date\b/, /\btimeline\b/, /\blaunch\s+date\b/, /\bdelivery\s+date\b/,
    /\b(?:by\s+)?end\s+of\s+(?:the\s+)?(?:week|month|year)\b/,
    /\bby\s+(?:tomorrow|next\s+week|next\s+month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/,
    /(?:^|[,.;]\s*|\b(?:in|within|deliver(?:y|ed)?(?:\s+in)?|ready(?:\s+in)?|finish(?:ed)?(?:\s+in)?)\s+)(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:days?|weeks?|months?)\b(?!\s+(?:of\s+)?maintenance)/,
    /\b(?:one|two|three|four|five|six)\s+weeks?\b(?!\s+(?:of\s+)?maintenance)/
  ],
  "Number of pages": [
    /\bnumber\s+of\s+(?:pages?|screens?)\b/,
    /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|single|multiple|several)\s*[- ]?\s*(?:pages?|screens?)\b/,
    /\b\d+\s*[- ]?\s*(?:pages?|screens?)\b/,
    /\b(?:pages?|screens?)\s*[:=-]\s*\d+\b/
  ],
  "Budget": [
    /\bbudget\b/, /\brupees\b/, /₹/, /€/, /£/,
    /\$\s*\d[\d,]*(?:\.\d+)?\s*k?\b/i,
    /\brs\.?\s*\d[\d,]*(?:\.\d+)?\s*k?\b/i,
    /\b(?:inr|usd|eur|gbp)\s*\d[\d,]*(?:\.\d+)?\s*k?\b/i,
    /\b\d[\d,]*(?:\.\d+)?\s*k?\s*(?:inr|usd|eur|gbp|rupees|dollars|euros|pounds)\b/i,
    /\b\d+(?:\.\d+)?k\b(?!\s*(?:users?|visitors?|customers?|downloads?|items?|products?|lines?|pixels?|px|mb|kb|gb))/i,
    /\b(?:usd|inr|eur|gbp)\b/i
  ],
  "Target audience": [
    /\btarget\s+audience\b/, /\baudience\b/, /\b(?:b2b|b2c)\b/,
    /\b(?:for\s+)?(?:college\s+students|school\s+students|kids|doctors)\b/,
    /\bfor\s+(?:students|customers|users|businesses|teachers|patients|clients|startups|freelancers|shoppers)\b/
  ],
  "Content and images": [
    /\b(?:content|text|copy|images?|photos?|media|assets?)\s+(?:is\s+|are\s+)?provided\b/,
    /\b(?:provide|supply|send|share|have)\s+(?:the\s+)?(?:content|text|copy|images?|photos?|media|assets?|content\s+and\s+images)\b/,
    /\bcontent\s+and\s+images\b/
  ],
  "Hosting responsibility": [
    /\bhosting\b/, /\bhosted\b/,
    /\b(?:domain|server|aws|vercel|netlify|github\s+pages|heroku|render)\b/
  ],
  "Maintenance requirements": [
    /\bmaintenance\b/,
    /\b(?:ongoing|monthly|yearly|annual|post-launch|after[- ]launch|long[- ]term|website|app|technical)\s+support\b/,
    /\bmaintain(?:ing)?\s+(?:the\s+)?(?:website|site|app|project|system)\b/,
    /\b(?:amc|support\s+and\s+maintenance|maintenance\s+and\s+support)\b/
  ]
};

const missingFields = Object.keys(missingFieldRules);

const UNCERTAINTY_BEFORE_RE =
  /\b(?:not\s+sure|unsure|uncertain|undecided|not\s+(?:yet\s+)?decided|not\s+confirmed|not\s+finalized|maybe|tbd)\b(?:\s+\w+){0,4}\s*$/i;
const NEGATION_BEFORE_RE =
  /\b(?:no|not|never|without|neither|nor|exclude|excluding|skip|omit|don't|do\s+not|doesn't|does\s+not|didn't|did\s+not|haven't|have\s+no|has\s+no|won't|will\s+not|can't|cannot|isn't|is\s+not|aren't|are\s+not)\b(?:\s+\w+){0,3}\s*$/i;
const UNCERTAINTY_AFTER_RE =
  /^\s*(?:is|are|has\s+been|have\s+been|was|were)?\s*(?:not\s+sure|unsure|uncertain|undecided|not\s+(?:yet\s+)?decided|not\s+confirmed|not\s+finalized|pending|tbd)\b/i;
const NEGATION_AFTER_RE =
  /^\s*(?:is|are|has\s+been|have\s+been|was|were)?\s*(?:not|n't|unavailable|not\s+available|not\s+provided|not\s+needed|not\s+required)\b/i;

function getMatchPolarity(lowerText, startIdx, endIdx) {
  const rawBefore = lowerText.slice(0, startIdx);
  const clauseMatch = rawBefore.match(/(?:^|[,;.\n]|\b(?:but|however|although|whereas|except|need|want|require|must|should|include)\b)([\s\S]*)$/);
  const before = clauseMatch ? clauseMatch[1] : rawBefore;

  const rawAfter = lowerText.slice(endIdx);
  const afterBoundary = rawAfter.search(/[,;.\n]|\b(?:but|however|and|with|for)\b/);
  const after = afterBoundary === -1 ? rawAfter : rawAfter.slice(0, afterBoundary);

  if (UNCERTAINTY_BEFORE_RE.test(before) || UNCERTAINTY_AFTER_RE.test(after)) {
    return "uncertain";
  }
  if (NEGATION_BEFORE_RE.test(before) || NEGATION_AFTER_RE.test(after)) {
    return "negated";
  }
  return "positive";
}

function inspectFieldMatches(text) {
  const lower = text.toLowerCase();
  const confirmed = [];
  const uncertain = [];
  const negated = [];

  missingFields.forEach(field => {
    let fieldStatus = null;
    for (const rule of missingFieldRules[field]) {
      const regex = rule instanceof RegExp
        ? new RegExp(rule.source, rule.flags.replace("g", ""))
        : new RegExp(escapeRegExp(rule), "i");
      const match = regex.exec(lower);
      if (!match) continue;

      const polarity = getMatchPolarity(lower, match.index, match.index + match[0].length);
      if (polarity === "positive") {
        fieldStatus = "positive";
        break;
      }
      if (polarity === "uncertain" && fieldStatus !== "positive") {
        fieldStatus = "uncertain";
      } else if (polarity === "negated" && !fieldStatus) {
        fieldStatus = "negated";
      }
    }

    if (fieldStatus === "positive") confirmed.push(field);
    else if (fieldStatus === "uncertain") uncertain.push(field);
    else if (fieldStatus === "negated") negated.push(field);
  });

  return { confirmed, uncertain, negated };
}

function findMatchedFields(text) {
  return inspectFieldMatches(text).confirmed;
}

function splitSentences(text) {
  const protectedTokens = [];
  const protect = (match) => {
    const idx = protectedTokens.length;
    protectedTokens.push(match);
    return `\u0000T${idx}\u0000`;
  };

  let masked = String(text || "");
  masked = masked.replace(/https?:\/\/[^\s]+/gi, protect);
  masked = masked.replace(/\b(?:rs|mr|mrs|ms|dr|prof|vs|etc|approx|no|fig|e\.g|i\.e)\./gi, protect);
  masked = masked.replace(/\b(?:www\.)?[a-z0-9-]+(?:\.[a-z]{2,})+\b/gi, protect);
  masked = masked.replace(/\bv?\d+(?:\.\d+)+\b/gi, protect);

  const rawSentences = masked.match(/[^.!?\n]+[.!?]?/g) || [masked];
  return rawSentences
    .map(chunk =>
      chunk.replace(/\u0000T(\d+)\u0000/g, (_, idx) => protectedTokens[Number(idx)]).trim()
    )
    .filter(Boolean);
}

let currentData = null;
let activeSavedId = null;
let activeSavedBaseRequest = "";
let selectedTemplateId = null;
let activeTemplateCategory = "All";
let recognition = null;
let isRecording = false;
let attachedFiles = [];
let attachmentCounter = 0;

const projectTemplates = [
  {
    id: "ecommerce-website",
    name: "E-commerce Website",
    category: "E-Commerce",
    description: "Online store with product search, cart, checkout, and payment flow.",
    prompt:
      "Build an online shopping website for customers to browse and buy products. Include a home page, search, shopping cart, checkout, payment, and user login. Use a modern and responsive layout across 8 pages. Hosting will be managed on Vercel."
  },
  {
    id: "portfolio-website",
    name: "Portfolio Website",
    category: "Portfolio",
    description: "Personal showcase site with gallery, about page, and contact form.",
    prompt:
      "Create a portfolio website to showcase design projects for clients. Include a home page, about page, gallery, and contact form across 5 pages. Keep the layout attractive. Host on GitHub Pages."
  },
  {
    id: "business-website",
    name: "Business Website",
    category: "Business",
    description: "Company website with services, about page, contact page, and CMS.",
    prompt:
      "Build a website for businesses to present company services and capture leads. Include a home page, about page, contact page, and CMS across 6 pages. The design should look professional and user-friendly. Client will provide content and images, with server hosting required."
  },
  {
    id: "food-delivery-app",
    name: "Food Delivery App",
    category: "Mobile",
    description: "Mobile ordering app with search, cart, checkout, payment, and alerts.",
    prompt:
      "Create a mobile app for customers on Android and iOS to order meals locally. Include login, search, cart, checkout, payment, and notifications across 10 screens. Make ordering fast and simple. Backend API and cloud hosting are required."
  },
  {
    id: "education-platform",
    name: "Education Platform",
    category: "Education",
    description: "Course web app with signup, dashboard, search, database, and admin panel.",
    prompt:
      "Develop a web app for college students to browse courses and track lessons. Include signup, login, dashboard, search, database, and admin panel across 12 pages. Use an easy and responsive interface. Hosting and ongoing maintenance are required."
  },
  {
    id: "blog-website",
    name: "Blog Website",
    category: "Content",
    description: "Publishing site with blog articles, search, CMS, and contact form.",
    prompt:
      "Build a blog website for users and readers to publish articles. Include a home page, about page, search, CMS, and contact form across 6 pages. Aim for a simple and modern reading experience. Use a custom domain with Netlify hosting."
  },
  {
    id: "mobile-application",
    name: "Mobile Application",
    category: "Mobile",
    description: "Appointment app with registration, authentication, booking, and alerts.",
    prompt:
      "Build a mobile app for Android and iOS for doctors and patients to schedule appointments. Include registration, authentication, booking, and notifications across 8 screens. Design should be attractive and user-friendly. Deploy API on AWS."
  },
  {
    id: "landing-page",
    name: "Landing Page",
    category: "Marketing",
    description: "Single-page product launch site with signup and contact form.",
    prompt:
      "Create a single page landing page for startups to promote a new product launch. Include a contact form and signup for early access. Keep the layout modern and fast. Deploy on Vercel with a custom domain."
  }
];

const STORAGE_KEY = "briefready_saved_analyses_v1";
const MAX_SAVED_ANALYSES = 30;
const SCORE_CIRCUMFERENCE = 2 * Math.PI * 42;

const fieldGuidance = {
  "Deadline": {
    what: "No delivery date, timeline, or target milestone was specified.",
    why: "Prevents unrealistic turnaround expectations and helps plan team milestones.",
    question: "What is the expected project deadline?"
  },
  "Number of pages": {
    what: "The total number of pages (or app screens) is not specified.",
    why: "Page or screen count directly drives design, development, and QA scope.",
    question: "How many pages are required?",
    mobileQuestion: "How many screens are required in the app?"
  },
  "Budget": {
    what: "No budget range or cost expectation was provided.",
    why: "Aligns feature complexity and third-party tools with what the client can fund.",
    question: "What is the estimated project budget?"
  },
  "Target audience": {
    what: "The intended users or customers are not defined.",
    why: "Guides UI clarity, accessibility, tone, and user flow priorities.",
    question: "Who is the target audience?"
  },
  "Content and images": {
    what: "It is unclear who will provide copywriting, logos, and media assets.",
    why: "Waiting on client-supplied content is a frequent cause of launch delays.",
    question: "Will you provide the content and images?"
  },
  "Hosting responsibility": {
    what: "Domain, server, or deployment ownership was not mentioned.",
    why: "Clarifies recurring hosting costs, account access, and deployment duties.",
    question: "Who will handle website hosting?",
    mobileQuestion: "Who will handle backend hosting and app store publishing?"
  },
  "Maintenance requirements": {
    what: "Post-launch updates, bug fixes, and support expectations are unspecified.",
    why: "Separates one-time delivery scope from ongoing support agreements.",
    question: "Is ongoing maintenance required?"
  }
};

const THEME_STORAGE_KEY = "briefready_theme_v1";

const SAMPLE_PROJECT_REQUEST =
  "Build a modern e-commerce website with 5 pages for college students, including login, product search, shopping cart, and payment gateway. Budget is Rs. 15,000 and deadline is Friday. Hosting on Netlify with ongoing maintenance and support.";

const learningResources = [
  {
    id: "domain",
    label: "Domain",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_domain_name",
    keywords: ["domain", "domain name", "custom domain"]
  },
  {
    id: "hosting",
    label: "Web Hosting",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server",
    keywords: ["hosting", "hosted", "web hosting", "server", "netlify", "vercel", "aws"]
  },
  {
    id: "seo",
    label: "SEO",
    url: "https://developer.mozilla.org/en-US/docs/Glossary/SEO",
    keywords: ["seo", "search engine", "search ranking"]
  },
  {
    id: "cms",
    label: "CMS",
    url: "https://en.wikipedia.org/wiki/Content_management_system",
    keywords: ["cms", "content management", "wordpress", "blog"]
  },
  {
    id: "api",
    label: "API",
    url: "https://developer.mozilla.org/en-US/docs/Glossary/API",
    keywords: ["api", "rest api", "integration"]
  },
  {
    id: "payment",
    label: "Payment Gateway",
    url: "https://en.wikipedia.org/wiki/Payment_gateway",
    keywords: ["payment", "payment gateway", "checkout", "stripe", "razorpay", "upi"]
  },
  {
    id: "responsive",
    label: "Responsive Design",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design",
    keywords: ["responsive", "mobile-friendly", "mobile friendly"]
  },
  {
    id: "database",
    label: "Database",
    url: "https://en.wikipedia.org/wiki/Database",
    keywords: ["database", "mysql", "postgresql", "mongodb"]
  }
];

function findLearningLinks(text) {
  const lower = String(text || "").toLowerCase();
  if (!lower) return [];

  return learningResources
    .filter(resource =>
      resource.keywords.some(keyword => {
        const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp("\\b" + escaped + "\\b", "i").test(lower);
      })
    )
    .slice(0, 3);
}

function createLearningLinksRow(links, labelText = "Learn more:") {
  if (!links || links.length === 0) return null;

  const row = document.createElement("div");
  row.className = "learning-links-row";

  if (labelText) {
    const label = document.createElement("span");
    label.className = "learning-label";
    label.textContent = labelText;
    row.appendChild(label);
  }

  links.forEach(resource => {
    const anchor = document.createElement("a");
    anchor.className = "learn-link-chip";
    anchor.href = resource.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = resource.label + " ↗";
    row.appendChild(anchor);
  });

  return row;
}

function renderGuidanceLearningLinks() {
  const container = $("guidanceLearningLinks");
  if (!container) return;

  container.textContent = "";
  learningResources.forEach(resource => {
    const anchor = document.createElement("a");
    anchor.className = "learn-link-chip";
    anchor.href = resource.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = resource.label + " ↗";
    container.appendChild(anchor);
  });
}

const suggestionCatalog = [
  {
    id: "deadline",
    label: "+ Deadline",
    insertText: "Deliver within 2 weeks.",
    isNeeded: (text, matchedFields) => !matchedFields.has("Deadline")
  },
  {
    id: "budget",
    label: "+ Budget",
    insertText: "Estimated budget is ₹15,000.",
    isNeeded: (text, matchedFields) => !matchedFields.has("Budget")
  },
  {
    id: "pages",
    label: "+ Number of Pages",
    getLabel: (text) =>
      /\bmobile app\b/i.test(text) && !/\bwebsite\b/i.test(text)
        ? "+ Screen Count"
        : "+ Number of Pages",
    getInsertText: (text) =>
      /\bmobile app\b/i.test(text) && !/\bwebsite\b/i.test(text)
        ? "Include 6 screens."
        : "Include 5 pages.",
    isNeeded: (text, matchedFields) => !matchedFields.has("Number of pages")
  },
  {
    id: "audience",
    label: "+ Target Audience",
    insertText: "Target audience is small business customers.",
    isNeeded: (text, matchedFields) => !matchedFields.has("Target audience")
  },
  {
    id: "content",
    label: "+ Content & Images",
    insertText: "Client will provide content and images.",
    isNeeded: (text, matchedFields) => !matchedFields.has("Content and images")
  },
  {
    id: "hosting",
    label: "+ Hosting",
    insertText: "Client will handle hosting.",
    isNeeded: (text, matchedFields) => !matchedFields.has("Hosting responsibility")
  },
  {
    id: "maintenance",
    label: "+ Maintenance",
    insertText: "Include ongoing maintenance support.",
    isNeeded: (text, matchedFields) => !matchedFields.has("Maintenance requirements")
  },
  {
    id: "contact",
    label: "+ Contact Page",
    insertText: "Include a contact page.",
    isNeeded: (text) => !/\bcontact page\b/i.test(text)
  },
  {
    id: "login",
    label: "+ Login System",
    insertText: "Include login and signup.",
    isNeeded: (text) => !/\blogin\b/i.test(text) && !/\bsignup\b/i.test(text)
  }
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function calculateCompletenessScore(data) {
  const coveredFields = missingFields.length - data.missing.length;
  const fieldsPoints = Math.round((coveredFields / missingFields.length) * 65);
  const scopePoints =
    data.confirmed.length > 0
      ? Math.min(20, 10 + (data.confirmed.length - 1) * 5)
      : 0;
  const clarityPoints =
    data.confirmed.length > 0
      ? Math.max(0, 15 - data.unclear.length * 5)
      : 0;
  const total = Math.min(100, Math.max(0, fieldsPoints + scopePoints + clarityPoints));

  return {
    total,
    fieldsPoints,
    scopePoints,
    clarityPoints,
    coveredFields,
    totalFields: missingFields.length,
    confirmedCount: data.confirmed.length,
    unclearCount: data.unclear.length
  };
}

function renderScore(score) {
  const ring = $("scoreRingProgress");
  const valueEl = $("scoreValue");
  const badge = $("scoreBadge");
  const breakdown = $("scoreBreakdown");

  const offset = SCORE_CIRCUMFERENCE * (1 - score.total / 100);
  ring.style.strokeDasharray = SCORE_CIRCUMFERENCE.toFixed(2);
  ring.style.strokeDashoffset = offset.toFixed(2);

  badge.className = "score-badge";
  if (score.total >= 75) {
    ring.style.stroke = "var(--confirmed)";
    badge.classList.add("is-good");
    badge.textContent = "Well Defined";
  } else if (score.total >= 45) {
    ring.style.stroke = "var(--unclear)";
    badge.classList.add("is-fair");
    badge.textContent = "Moderate Detail";
  } else {
    ring.style.stroke = "var(--missing)";
    badge.classList.add("is-low");
    badge.textContent = "Needs Details";
  }

  valueEl.textContent = String(score.total);
  breakdown.textContent = "";

  const parts = [
    `Essential details: ${score.coveredFields}/${score.totalFields} fields (+${score.fieldsPoints}/65)`,
    `Confirmed scope: ${score.confirmedCount} item(s) (+${score.scopePoints}/20)`,
    `Clarity: ${score.unclearCount} unclear (+${score.clarityPoints}/15)`
  ];

  parts.forEach(line => {
    const li = document.createElement("li");
    li.textContent = line;
    breakdown.appendChild(li);
  });
}

function buildQuestions(data) {
  const isMobileAppOnly =
    /\bmobile app\b/i.test(data.request) && !/\bwebsite\b/i.test(data.request);
  const questions = [];

  data.missing.forEach(field => {
    const guide = fieldGuidance[field];
    if (guide) {
      questions.push(
        isMobileAppOnly && guide.mobileQuestion
          ? guide.mobileQuestion
          : guide.question
      );
    }
  });

  data.unclear.forEach(item => {
    if (item.vagueWords && item.vagueWords.length > 0) {
      questions.push(
        `Could you clarify what you mean by "${item.vagueWords.join(", ")}" in: "${item.source}"?`
      );
    } else {
      questions.push(
        `Could you clarify what you mean by: "${item.source}"?`
      );
    }
  });

  return questions;
}

function renderGuidance(data) {
  const list = $("guidanceList");
  list.textContent = "";
  const isMobileAppOnly =
    /\bmobile app\b/i.test(data.request) && !/\bwebsite\b/i.test(data.request);

  const items = [];

  data.missing.forEach(field => {
    const guide = fieldGuidance[field];
    if (!guide) return;
    items.push({
      badge: "Missing",
      badgeClass: "is-missing",
      title: field,
      what: guide.what,
      why: guide.why,
      question:
        isMobileAppOnly && guide.mobileQuestion
          ? guide.mobileQuestion
          : guide.question
    });
  });

  data.unclear.forEach(item => {
    const hasVague = item.vagueWords && item.vagueWords.length > 0;
    items.push({
      badge: "Unclear",
      badgeClass: "is-unclear",
      title: hasVague
        ? `Vague terms: ${item.vagueWords.join(", ")}`
        : "Unclear statement",
      what: `Client wrote: "${item.source}".`,
      why: hasVague
        ? "Subjective words mean different things to clients and developers, causing scope mismatch."
        : "General statements need specific deliverables or acceptance criteria before estimating.",
      question: hasVague
        ? `Could you clarify what you mean by "${item.vagueWords.join(", ")}" in: "${item.source}"?`
        : `Could you clarify what you mean by: "${item.source}"?`
    });
  });

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "No missing or unclear items detected by the current rules.";
    list.appendChild(empty);
    return;
  }

  items.forEach(entry => {
    const card = document.createElement("div");
    card.className = "guidance-item";

    const head = document.createElement("div");
    head.className = "guidance-item-head";

    const tag = document.createElement("span");
    tag.className = "guidance-tag " + entry.badgeClass;
    tag.textContent = entry.badge;

    const title = document.createElement("strong");
    title.textContent = entry.title;

    head.appendChild(tag);
    head.appendChild(title);
    card.appendChild(head);

    const rows = [
      ["What is missing / unclear: ", entry.what],
      ["Why it matters: ", entry.why],
      ["Suggested question: ", entry.question]
    ];

    rows.forEach(([label, val]) => {
      const p = document.createElement("p");
      p.className = "guidance-row";
      const strong = document.createElement("strong");
      strong.textContent = label;
      p.appendChild(strong);
      p.appendChild(document.createTextNode(val));
      card.appendChild(p);
    });

    const linksRow = createLearningLinksRow(
      findLearningLinks(`${entry.title} ${entry.what} ${entry.question}`)
    );
    if (linksRow) {
      card.appendChild(linksRow);
    }

    list.appendChild(card);
  });
}

function isSameProjectRequest(previousRequest, nextRequest) {
  const prev = String(previousRequest || "").trim().toLowerCase().replace(/\s+/g, " ");
  const next = String(nextRequest || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!prev || !next) return false;
  if (prev === next || next.includes(prev) || prev.includes(next)) return true;

  const prevWords = new Set(prev.match(/\b[a-z0-9]{3,}\b/g) || []);
  const nextWords = new Set(next.match(/\b[a-z0-9]{3,}\b/g) || []);
  if (prevWords.size === 0 || nextWords.size === 0) return false;

  let overlap = 0;
  prevWords.forEach(w => {
    if (nextWords.has(w)) overlap += 1;
  });
  const unionSize = prevWords.size + nextWords.size - overlap;
  return unionSize > 0 && overlap / unionSize >= 0.45;
}

function analyzeRequest() {
  const request = $("request").value.trim();
  $("error").textContent = "";
  $("copyStatus").textContent = "";
  setExportStatus("");
  setSaveStatus("");

  if (request.length < 10) {
    $("error").textContent =
      "Please enter a more detailed project request.";
    $("results").hidden = true;
    currentData = null;
    $("exportPdfBtn").disabled = true;
    return;
  }

  let switchedFromSaved = false;
  if (activeSavedId && !isSameProjectRequest(activeSavedBaseRequest, request)) {
    activeSavedId = null;
    activeSavedBaseRequest = "";
    switchedFromSaved = true;
  }

  if (/[\u0900-\u097F]/.test(request)) {
    setVoiceStatus(
      "Note: Non-English (Hindi/Marathi) text detected. BriefReady's rule-based analyzer evaluates English keywords only.",
      "is-warning"
    );
  }

  const sentences = splitSentences(request);

  const confirmed = [];
  const unclear = [];
  const seenFeatures = new Set();
  const seenDetails = new Set();

  sentences.forEach(clean => {
    const lower = clean.toLowerCase();

    const vagueMatches = vagueWords.filter(word =>
      new RegExp("\\b" + escapeRegExp(word) + "\\b").test(lower)
    );

    const positiveFeatures = [];
    const negatedFeatures = [];

    knownFeatures.forEach(feature => {
      const regex = new RegExp("\\b" + escapeRegExp(feature) + "\\b", "g");
      let match;
      let anyPositive = false;
      let anyNegated = false;
      while ((match = regex.exec(lower)) !== null) {
        const polarity = getMatchPolarity(lower, match.index, match.index + match[0].length);
        if (polarity === "positive") {
          anyPositive = true;
          break;
        }
        anyNegated = true;
      }
      if (anyPositive) positiveFeatures.push(feature);
      else if (anyNegated) negatedFeatures.push(feature);
    });

    // Avoid reporting both "contact form" and "form", or "shopping cart" and "cart"
    const dedupedPositiveFeatures = positiveFeatures.filter(
      f => !positiveFeatures.some(other => other !== f && other.includes(f))
    );

    const newFeatures = dedupedPositiveFeatures.filter(f => !seenFeatures.has(f));
    newFeatures.forEach(f => seenFeatures.add(f));

    const fieldCheck = inspectFieldMatches(clean);
    const newDetails = fieldCheck.confirmed.filter(d => !seenDetails.has(d));
    newDetails.forEach(d => seenDetails.add(d));

    if (vagueMatches.length > 0) {
      unclear.push({
        text: "Needs clarification: " + vagueMatches.join(", "),
        vagueWords: vagueMatches,
        source: clean
      });
    }

    if (fieldCheck.uncertain.length > 0) {
      unclear.push({
        text: "Needs clarification: " + fieldCheck.uncertain.join(", "),
        vagueWords: fieldCheck.uncertain,
        source: clean
      });
    }

    if (newFeatures.length > 0) {
      confirmed.push({
        text: "Required: " + newFeatures.join(", "),
        source: clean
      });
    }

    if (newDetails.length > 0) {
      confirmed.push({
        text: "Specified: " + newDetails.join(", "),
        source: clean
      });
    }

    const hadAnySignal =
      vagueMatches.length > 0 ||
      dedupedPositiveFeatures.length > 0 ||
      negatedFeatures.length > 0 ||
      fieldCheck.confirmed.length > 0 ||
      fieldCheck.uncertain.length > 0 ||
      fieldCheck.negated.length > 0;

    if (!hadAnySignal) {
      unclear.push({
        text: "Needs review",
        source: clean
      });
    }
  });

  const missing = missingFields.filter(field => !seenDetails.has(field));

  const uniqueConfirmed = [...new Map(
    confirmed.map(item => [item.source + item.text, item])
  ).values()];

  const uniqueUnclear = [...new Map(
    unclear.map(item => [item.source + item.text, item])
  ).values()];

  const baseData = {
    request,
    confirmed: uniqueConfirmed,
    unclear: uniqueUnclear,
    missing
  };
  baseData.questions = buildQuestions(baseData);
  baseData.score = calculateCompletenessScore(baseData);

  currentData = baseData;
  displayResults();

  if (switchedFromSaved) {
    setSaveStatus("Started a new request. Saving will create a new entry in history.");
  }
}

function renderPhraseList(listEl, items, emptyMessage) {
  listEl.textContent = "";
  if (items.length === 0) {
    const li = document.createElement("li");
    li.textContent = emptyMessage;
    listEl.appendChild(li);
    return;
  }

  items.forEach(item => {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = item.text;
    const source = document.createElement("span");
    source.className = "source";
    source.textContent = `Original phrase: "${item.source}"`;
    li.appendChild(strong);
    li.appendChild(document.createTextNode(" "));
    li.appendChild(source);

    const linksRow = createLearningLinksRow(
      findLearningLinks(`${item.text} ${item.source}`)
    );
    if (linksRow) {
      li.appendChild(linksRow);
    }

    listEl.appendChild(li);
  });
}

function displayResults(options = {}) {
  const data = currentData;

  $("results").hidden = false;

  $("confirmedCount").textContent = data.confirmed.length;
  $("unclearCount").textContent = data.unclear.length;
  $("missingCount").textContent = data.missing.length;

  renderScore(data.score || calculateCompletenessScore(data));

  renderPhraseList(
    $("confirmedList"),
    data.confirmed,
    "No clearly identified requirements yet. Please review manually."
  );

  renderPhraseList(
    $("unclearList"),
    data.unclear,
    "No unclear statements detected by the current rules."
  );

  const missingEl = $("missingList");
  missingEl.textContent = "";
  if (data.missing.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No missing fields detected by the current rules. Review the request to confirm.";
    missingEl.appendChild(li);
  } else {
    data.missing.forEach(item => {
      const li = document.createElement("li");
      li.appendChild(document.createTextNode(item + " — "));
      const strong = document.createElement("strong");
      strong.textContent = "To be confirmed";
      li.appendChild(strong);

      const linksRow = createLearningLinksRow(findLearningLinks(item));
      if (linksRow) {
        li.appendChild(linksRow);
      }

      missingEl.appendChild(li);
    });
  }

  renderGuidance(data);

  const briefText = [
    "BRIEFREADY - PROJECT BRIEF",
    "",
    "Original Client Request:",
    data.request,
    "",
    "Confirmed Requirements:",
    ...(data.confirmed.map(x => "- " + x.text)),
    "",
    "Unclear Requirements:",
    ...(data.unclear.map(x => "- " + x.text)),
    "",
    "Missing Information:",
    ...(data.missing.map(x => "- " + x + ": To be confirmed")),
    "",
    "Note: This is a rule-based draft. Please review and confirm all details."
  ].join("\n");

  $("brief").value =
    typeof options.preserveBrief === "string" ? options.preserveBrief : briefText;

  const checklistEl = $("checklist");
  checklistEl.textContent = "";

  const checklistEntries = Array.isArray(options.checklist)
    ? options.checklist
    : [
        ...data.confirmed.map(item => ({ text: item.text, checked: false })),
        ...data.missing.map(item => ({ text: "Confirm " + item, checked: false }))
      ];

  if (checklistEntries.length === 0) {
    const emptyHint = document.createElement("p");
    emptyHint.className = "hint";
    emptyHint.textContent = "No checklist items generated.";
    checklistEl.appendChild(emptyHint);
  } else {
    checklistEntries.forEach(entry => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = Boolean(entry.checked);
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + entry.text));
      checklistEl.appendChild(label);
    });
  }

  const questions = Array.isArray(data.questions)
    ? data.questions
    : buildQuestions(data);

  const questionsEl = $("questions");
  questionsEl.textContent = "";
  if (questions.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Are all project requirements confirmed?";
    questionsEl.appendChild(li);
  } else {
    questions.forEach(q => {
      const li = document.createElement("li");
      li.textContent = q;
      questionsEl.appendChild(li);
    });
  }

  $("saveBtn").textContent = activeSavedId
    ? "Update Saved Analysis"
    : "Save Analysis";
  $("exportPdfBtn").disabled = false;
  $("exportPdfBtn").title = "Open print dialog and choose Save as PDF";

  if (!options.skipScroll) {
    $("results").scrollIntoView({ behavior: "smooth" });
  }
}

$("analyzeBtn").addEventListener("click", analyzeRequest);

$("resetBtn").addEventListener("click", () => {
  if (isRecording && recognition) {
    recognition.stop();
  }
  $("request").value = "";
  $("results").hidden = true;
  $("error").textContent = "";
  $("copyStatus").textContent = "";
  setExportStatus("");
  setSaveStatus("");
  setVoiceStatus("");
  setAttachmentStatus("");
  clearAllAttachments();
  currentData = null;
  activeSavedId = null;
  activeSavedBaseRequest = "";
  $("saveBtn").textContent = "Save Analysis";
  $("exportPdfBtn").disabled = true;
  $("exportPdfBtn").title = "Complete an analysis to export PDF";
  selectedTemplateId = null;
  $("templateConfirmBar").hidden = true;
  setTemplateStatus("");
  renderTemplates();
  renderTemplatePreview();
  updateSuggestions();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function appendToPrompt(snippet) {
  const input = $("request");
  const current = input.value;
  if (!current.trim()) {
    input.value = snippet;
  } else {
    const trimmedEnd = current.replace(/\s+$/, "");
    const needsPeriod = !/[.!?]$/.test(trimmedEnd);
    input.value = trimmedEnd + (needsPeriod ? ". " : " ") + snippet;
  }
  updateSuggestions();
}

function updateSuggestions() {
  const text = $("request").value;
  const matchedFields = new Set(findMatchedFields(text));
  const list = $("suggestionsList");
  const hint = $("suggestionsHint");

  const activeSuggestions = suggestionCatalog
    .filter(item => item.isNeeded(text, matchedFields))
    .slice(0, 6);

  list.innerHTML = "";

  if (activeSuggestions.length === 0) {
    hint.textContent = "Key project details look covered!";
    return;
  }

  hint.textContent = text.trim()
    ? "Suggested details missing from your request:"
    : "Click to add common project details:";

  activeSuggestions.forEach(item => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "suggestion-chip";
    btn.textContent = item.getLabel ? item.getLabel(text) : item.label;
    btn.addEventListener("click", () => {
      const snippet = item.getInsertText ? item.getInsertText(text) : item.insertText;
      appendToPrompt(snippet);
      $("request").focus();
    });
    list.appendChild(btn);
  });
}

function setVoiceStatus(message, stateClass = "") {
  const statusEl = $("voiceStatus");
  statusEl.textContent = message;
  statusEl.className = "tool-status" + (stateClass ? " " + stateClass : "");
  statusEl.hidden = !message;
}

function getSelectedLanguageLabel() {
  const select = $("voiceLang");
  return select.options[select.selectedIndex].textContent;
}

function updateLanguageNotice() {
  const lang = $("voiceLang").value;
  if (lang === "hi-IN" || lang === "mr-IN") {
    setVoiceStatus(
      `${getSelectedLanguageLabel()} voice selected. Speech recognition depends on browser support, and rule-based requirement analysis currently works with English text only.`,
      "is-warning"
    );
  } else if (!isRecording) {
    setVoiceStatus("");
  }
}

function initVoiceInput() {
  const micBtn = $("micBtn");

  $("voiceLang").addEventListener("change", () => {
    if (isRecording && recognition) {
      recognition.stop();
    }
    updateLanguageNotice();
  });

  micBtn.addEventListener("click", () => {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setVoiceStatus(
        "Voice input is not supported in this browser. Please type or use a supported browser such as Chrome or Edge.",
        "is-warning"
      );
      return;
    }

    if (isRecording && recognition) {
      recognition.stop();
      return;
    }

    recognition = new SpeechRecognitionAPI();
    recognition.lang = $("voiceLang").value;
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onstart = () => {
      isRecording = true;
      micBtn.classList.add("recording");
      micBtn.setAttribute("aria-pressed", "true");
      micBtn.textContent = "⏹ Stop";
      const lang = $("voiceLang").value;
      const langNote = lang === "en-US"
        ? ""
        : " (Note: analysis rules currently evaluate English text only.)";
      setVoiceStatus(
        `Recording in ${getSelectedLanguageLabel()}... Speak clearly.${langNote}`,
        "is-recording"
      );
    };

    recognition.onresult = (event) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + " ";
        }
      }
      const cleanTranscript = finalTranscript.trim();
      if (cleanTranscript) {
        appendToPrompt(cleanTranscript);
      }
    };

    recognition.onerror = (event) => {
      isRecording = false;
      micBtn.classList.remove("recording");
      micBtn.setAttribute("aria-pressed", "false");
      micBtn.textContent = "🎤 Voice";
      const messages = {
        "not-allowed": "Microphone permission was denied.",
        "no-speech": "No speech detected. Please try again.",
        "language-not-supported": `${getSelectedLanguageLabel()} speech recognition is not supported by this browser.`
      };
      setVoiceStatus(
        messages[event.error] || `Voice input stopped (${event.error}).`,
        "is-warning"
      );
    };

    recognition.onend = () => {
      const wasRecording = isRecording;
      isRecording = false;
      micBtn.classList.remove("recording");
      micBtn.setAttribute("aria-pressed", "false");
      micBtn.textContent = "🎤 Voice";
      if (wasRecording) {
        const lang = $("voiceLang").value;
        if (lang === "hi-IN" || lang === "mr-IN") {
          setVoiceStatus(
            "Voice input stopped. Note: BriefReady's rule-based analyzer currently supports English text only.",
            "is-warning"
          );
        } else {
          setVoiceStatus("Voice input stopped.");
        }
      }
    };

    try {
      recognition.start();
    } catch {
      isRecording = false;
      setVoiceStatus(
        "Unable to start voice recognition right now.",
        "is-warning"
      );
    }
  });
}

function setAttachmentStatus(message, stateClass = "") {
  const statusEl = $("attachmentStatus");
  statusEl.textContent = message;
  statusEl.className = "tool-status" + (stateClass ? " " + stateClass : "");
  statusEl.hidden = !message;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function renderAttachments() {
  const container = $("attachmentsContainer");
  const list = $("attachmentsList");
  const note = $("attachmentNote");
  list.innerHTML = "";

  if (attachedFiles.length === 0) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const hasMedia = attachedFiles.some(
    item => item.kind === "image" || item.kind === "video"
  );
  note.textContent = hasMedia
    ? "Stored locally in browser (images/videos are preview-only, not analyzed)"
    : "Text files read locally in your browser";

  attachedFiles.forEach(item => {
    const card = document.createElement("div");
    card.className = "attachment-item";

    if (item.kind === "image" && item.previewUrl) {
      const img = document.createElement("img");
      img.className = "attachment-media";
      img.src = item.previewUrl;
      img.alt = item.name;
      card.appendChild(img);
    } else if (item.kind === "video" && item.previewUrl) {
      const video = document.createElement("video");
      video.className = "attachment-media";
      video.src = item.previewUrl;
      video.controls = true;
      video.muted = true;
      video.playsInline = true;
      card.appendChild(video);
    }

    const meta = document.createElement("div");
    meta.className = "attachment-meta";

    const info = document.createElement("div");
    info.className = "attachment-info";

    const nameEl = document.createElement("span");
    nameEl.className = "attachment-name";
    nameEl.textContent = item.name;

    const subEl = document.createElement("span");
    subEl.className = "attachment-sub";
    subEl.textContent = `${formatFileSize(item.size)} · ${item.detail}`;

    info.appendChild(nameEl);
    info.appendChild(subEl);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "attachment-remove";
    removeBtn.setAttribute("aria-label", `Remove ${item.name}`);
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => removeAttachment(item.id));

    meta.appendChild(info);
    meta.appendChild(removeBtn);
    card.appendChild(meta);
    list.appendChild(card);
  });
}

function removeAttachment(id) {
  const index = attachedFiles.findIndex(item => item.id === id);
  if (index === -1) return;
  const [removed] = attachedFiles.splice(index, 1);
  if (removed.previewUrl) {
    URL.revokeObjectURL(removed.previewUrl);
  }
  renderAttachments();
  if (attachedFiles.length === 0) {
    setAttachmentStatus("");
  }
}

function clearAllAttachments() {
  attachedFiles.forEach(item => {
    if (item.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }
  });
  attachedFiles = [];
  renderAttachments();
}

function readFileAsText(file) {
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsText(file);
  });
}

function initAttachments() {
  const attachBtn = $("attachBtn");
  const fileInput = $("fileInput");

  attachBtn.addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", async () => {
    const files = Array.from(fileInput.files || []);
    if (files.length === 0) return;

    setAttachmentStatus("");
    const unsupported = [];

    for (const file of files) {
      const lowerName = file.name.toLowerCase();
      const isText =
        lowerName.endsWith(".txt") ||
        lowerName.endsWith(".md") ||
        file.type === "text/plain" ||
        file.type === "text/markdown";
      const isImage =
        file.type.startsWith("image/") ||
        /\.(png|jpe?g|gif|webp|svg|bmp)$/.test(lowerName);
      const isVideo =
        file.type.startsWith("video/") ||
        /\.(mp4|webm|mov|ogg)$/.test(lowerName);

      if (isText) {
        try {
          const content = (await readFileAsText(file)).trim();
          if (content) {
            const current = $("request").value;
            $("request").value = current.trim()
              ? current.replace(/\s+$/, "") + "\n" + content
              : content;
            updateSuggestions();
          }
          attachedFiles.push({
            id: ++attachmentCounter,
            name: file.name,
            size: file.size,
            kind: "text",
            detail: content ? "Text added to prompt" : "Empty text file",
            previewUrl: null
          });
        } catch {
          unsupported.push(file.name + " (unreadable)");
        }
      } else if (isImage) {
        attachedFiles.push({
          id: ++attachmentCounter,
          name: file.name,
          size: file.size,
          kind: "image",
          detail: "Image preview only",
          previewUrl: URL.createObjectURL(file)
        });
      } else if (isVideo) {
        attachedFiles.push({
          id: ++attachmentCounter,
          name: file.name,
          size: file.size,
          kind: "video",
          detail: "Video preview only",
          previewUrl: URL.createObjectURL(file)
        });
      } else {
        unsupported.push(file.name);
      }
    }

    renderAttachments();
    if (unsupported.length > 0) {
      setAttachmentStatus(
        `Skipped unsupported file(s): ${unsupported.join(", ")}. Supported: .txt, .md, images, and videos.`,
        "is-warning"
      );
    }

    fileInput.value = "";
  });
}

$("request").addEventListener("input", updateSuggestions);
updateSuggestions();
initVoiceInput();
initAttachments();

function setTemplateStatus(message, stateClass = "") {
  const el = $("templateStatus");
  if (!el) return;
  el.textContent = message;
  el.className = "tool-status" + (stateClass ? " " + stateClass : "");
  el.hidden = !message;
}

function getFilteredTemplates() {
  if (activeTemplateCategory === "All") return projectTemplates;
  return projectTemplates.filter(t => t.category === activeTemplateCategory);
}

function renderTemplateFilters() {
  const wrap = $("templateFilters");
  if (!wrap) return;
  wrap.textContent = "";

  const categories = ["All", ...new Set(projectTemplates.map(t => t.category))];
  categories.forEach(cat => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "template-filter-btn" + (activeTemplateCategory === cat ? " is-active" : "");
    btn.textContent = cat;
    btn.setAttribute("aria-pressed", String(activeTemplateCategory === cat));
    btn.addEventListener("click", () => {
      activeTemplateCategory = cat;
      renderTemplateFilters();
      renderTemplates();
    });
    wrap.appendChild(btn);
  });
}

function renderTemplates() {
  const grid = $("templatesGrid");
  if (!grid) return;
  grid.textContent = "";

  const items = getFilteredTemplates();
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "No templates available in this category.";
    grid.appendChild(empty);
    return;
  }

  items.forEach(tpl => {
    const card = document.createElement("div");
    card.className =
      "template-item" + (selectedTemplateId === tpl.id ? " is-selected" : "");

    const body = document.createElement("div");

    const cat = document.createElement("span");
    cat.className = "template-category";
    cat.textContent = tpl.category;

    const title = document.createElement("div");
    title.className = "template-item-title";
    title.textContent = tpl.name;

    const desc = document.createElement("p");
    desc.className = "template-item-desc";
    desc.textContent = tpl.description;

    body.appendChild(cat);
    body.appendChild(title);
    body.appendChild(desc);

    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "template-preview-btn";
    previewBtn.textContent =
      selectedTemplateId === tpl.id ? "Previewing" : "Preview";
    previewBtn.addEventListener("click", () => selectTemplate(tpl.id));

    card.appendChild(body);
    card.appendChild(previewBtn);
    grid.appendChild(card);
  });
}

function renderTemplatePreview() {
  const emptyEl = $("templatePreviewEmpty");
  const contentEl = $("templatePreviewContent");
  const confirmBar = $("templateConfirmBar");
  if (!emptyEl || !contentEl) return;

  confirmBar.hidden = true;
  const tpl = projectTemplates.find(t => t.id === selectedTemplateId);
  if (!tpl) {
    emptyEl.hidden = false;
    contentEl.hidden = true;
    return;
  }

  emptyEl.hidden = true;
  contentEl.hidden = false;
  $("templatePreviewCategory").textContent = tpl.category;
  $("templatePreviewTitle").textContent = tpl.name;
  $("templatePreviewDesc").textContent = tpl.description;
  $("templatePreviewText").textContent = tpl.prompt;
}

function selectTemplate(id) {
  selectedTemplateId = id;
  setTemplateStatus("");
  renderTemplates();
  renderTemplatePreview();
}

function applySelectedTemplate() {
  const tpl = projectTemplates.find(t => t.id === selectedTemplateId);
  if (!tpl) return;

  if (isRecording && recognition) {
    recognition.stop();
  }

  $("request").value = tpl.prompt;
  $("error").textContent = "";
  $("copyStatus").textContent = "";
  setExportStatus("");
  setSaveStatus("");

  // Using a template starts a fresh draft without overwriting any saved analysis.
  activeSavedId = null;
  activeSavedBaseRequest = "";
  if (currentData) {
    $("saveBtn").textContent = "Save Analysis";
  }

  $("templateConfirmBar").hidden = true;
  updateSuggestions();
  setTemplateStatus(
    `Loaded "${tpl.name}" template into the request box. You can edit it freely and click Analyze Request →.`
  );
  $("request").focus();
}

function initTemplates() {
  renderTemplateFilters();
  renderTemplates();
  renderTemplatePreview();

  $("useTemplateBtn").addEventListener("click", () => {
    const tpl = projectTemplates.find(t => t.id === selectedTemplateId);
    if (!tpl) return;
    const hasExistingText = $("request").value.trim().length > 0;
    $("templateConfirmMsg").textContent = hasExistingText
      ? `Replace your current project request with the "${tpl.name}" template?`
      : `Insert the "${tpl.name}" template into the project request box?`;
    $("templateConfirmBar").hidden = false;
  });

  $("confirmUseTemplateBtn").addEventListener("click", applySelectedTemplate);
  $("cancelUseTemplateBtn").addEventListener("click", () => {
    $("templateConfirmBar").hidden = true;
  });
}

initTemplates();

async function copyTextWithFallback(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back to execCommand when Clipboard API permission is unavailable.
    }
  }

  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.appendChild(helper);
  helper.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(helper);

  if (!copied) {
    throw new Error("Copy failed");
  }
}

$("copyBtn").addEventListener("click", async () => {
  const checklistLines = Array.from($("checklist").querySelectorAll("label"))
    .map(label => {
      const checkbox = label.querySelector('input[type="checkbox"]');
      const mark = checkbox && checkbox.checked ? "[x]" : "[ ]";
      return `- ${mark} ${label.textContent.trim()}`;
    });

  const text = [
    $("brief").value,
    "",
    "DELIVERABLES CHECKLIST:",
    ...(checklistLines.length ? checklistLines : ["- None"]),
    "",
    "CLIENT QUESTIONS:",
    ...Array.from($("questions").querySelectorAll("li"))
      .map((item, i) => `${i + 1}. ${item.textContent}`)
  ].join("\n");

  try {
    await copyTextWithFallback(text);
    $("copyStatus").classList.remove("is-error");
    $("copyStatus").textContent = "Complete brief copied successfully!";
  } catch {
    $("copyStatus").classList.add("is-error");
    $("copyStatus").textContent =
      "Copy unavailable. Please select and copy the text manually.";
  }
});

function setSaveStatus(message, isError = false) {
  const el = $("saveStatus");
  el.textContent = message;
  el.classList.toggle("is-error", Boolean(isError));
}

function setExportStatus(message, isError = false) {
  const el = $("exportStatus");
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("is-error", Boolean(isError));
}

function buildPrioritizedQuestions(data) {
  const isMobileAppOnly =
    /\bmobile app\b/i.test(data.request) && !/\bwebsite\b/i.test(data.request);
  const highFields = new Set(["Budget", "Deadline", "Number of pages"]);
  const result = [];

  data.missing.forEach(field => {
    const guide = fieldGuidance[field];
    if (!guide) return;
    result.push({
      priority: highFields.has(field) ? "High" : "Medium",
      question:
        isMobileAppOnly && guide.mobileQuestion
          ? guide.mobileQuestion
          : guide.question
    });
  });

  data.unclear.forEach(item => {
    const q =
      item.vagueWords && item.vagueWords.length > 0
        ? `Could you clarify what you mean by "${item.vagueWords.join(", ")}" in: "${item.source}"?`
        : `Could you clarify what you mean by: "${item.source}"?`;
    result.push({ priority: "Clarify", question: q });
  });

  return result;
}

function createPrintSection(headingText) {
  const section = document.createElement("div");
  section.className = "print-section";
  const h2 = document.createElement("h2");
  h2.textContent = headingText;
  section.appendChild(h2);
  return section;
}

function populatePrintDocument() {
  if (!currentData) return false;
  const container = $("printDocument");
  container.textContent = "";

  const scoreObj =
    currentData.score || calculateCompletenessScore(currentData);
  const checklistState = getCurrentChecklistState();
  const editedBrief = $("brief").value.trim();
  const prioritizedQuestions = buildPrioritizedQuestions(currentData);
  const generatedAt = new Date().toLocaleString();

  // Header
  const header = document.createElement("div");
  header.className = "print-header";

  const brandCol = document.createElement("div");
  const brand = document.createElement("div");
  brand.className = "print-brand";
  brand.appendChild(document.createTextNode("Brief"));
  const brandSpan = document.createElement("span");
  brandSpan.textContent = "Ready.";
  brand.appendChild(brandSpan);

  const sub = document.createElement("div");
  sub.className = "print-subtitle";
  sub.textContent = "Project Brief Report · Built by Team KALAJAADU";
  brandCol.appendChild(brand);
  brandCol.appendChild(sub);

  const metaCol = document.createElement("div");
  metaCol.className = "print-meta";
  const scoreStrong = document.createElement("strong");
  scoreStrong.textContent = `Brief Completeness: ${scoreObj.total} / 100`;
  const dateLine = document.createElement("span");
  dateLine.textContent = `Generated: ${generatedAt}`;
  metaCol.appendChild(scoreStrong);
  metaCol.appendChild(dateLine);

  header.appendChild(brandCol);
  header.appendChild(metaCol);
  container.appendChild(header);

  const titleEl = document.createElement("div");
  titleEl.className = "print-project-title";
  titleEl.textContent = `Project: ${deriveTitleFromRequest(currentData.request)}`;
  container.appendChild(titleEl);

  const strip = document.createElement("div");
  strip.className = "print-summary-strip";
  [
    `Confirmed: ${currentData.confirmed.length}`,
    `Unclear: ${currentData.unclear.length}`,
    `Missing: ${currentData.missing.length}`,
    `Essential Fields: ${scoreObj.coveredFields}/${scoreObj.totalFields}`
  ].forEach(label => {
    const box = document.createElement("div");
    box.className = "print-stat-box";
    box.textContent = label;
    strip.appendChild(box);
  });
  container.appendChild(strip);

  // 1. Original Client Request
  const reqSec = createPrintSection("1. Original Client Request");
  const reqPre = document.createElement("div");
  reqPre.className = "print-pre";
  reqPre.textContent = currentData.request;
  reqSec.appendChild(reqPre);
  container.appendChild(reqSec);

  // 2. Confirmed Requirements
  const confSec = createPrintSection("2. Confirmed Requirements");
  if (currentData.confirmed.length === 0) {
    const empty = document.createElement("p");
    empty.className = "print-empty";
    empty.textContent = "No clearly identified requirements yet.";
    confSec.appendChild(empty);
  } else {
    const ul = document.createElement("ul");
    ul.className = "print-list";
    currentData.confirmed.forEach(item => {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = item.text;
      const src = document.createElement("span");
      src.className = "print-phrase";
      src.textContent = `Original phrase: "${item.source}"`;
      li.appendChild(strong);
      li.appendChild(src);
      ul.appendChild(li);
    });
    confSec.appendChild(ul);
  }
  container.appendChild(confSec);

  // 3. Unclear Requirements
  const uncSec = createPrintSection("3. Unclear Requirements");
  if (currentData.unclear.length === 0) {
    const empty = document.createElement("p");
    empty.className = "print-empty";
    empty.textContent = "No unclear statements detected by the current rules.";
    uncSec.appendChild(empty);
  } else {
    const ul = document.createElement("ul");
    ul.className = "print-list";
    currentData.unclear.forEach(item => {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = item.text;
      const src = document.createElement("span");
      src.className = "print-phrase";
      src.textContent = `Original phrase: "${item.source}"`;
      li.appendChild(strong);
      li.appendChild(src);
      ul.appendChild(li);
    });
    uncSec.appendChild(ul);
  }
  container.appendChild(uncSec);

  // 4. Missing Information
  const missSec = createPrintSection("4. Missing Information");
  if (currentData.missing.length === 0) {
    const empty = document.createElement("p");
    empty.className = "print-empty";
    empty.textContent = "No missing fields detected by the current rules.";
    missSec.appendChild(empty);
  } else {
    const ul = document.createElement("ul");
    ul.className = "print-list";
    currentData.missing.forEach(field => {
      const li = document.createElement("li");
      li.textContent = `${field} — To be confirmed`;
      ul.appendChild(li);
    });
    missSec.appendChild(ul);
  }
  container.appendChild(missSec);

  // 5. Project Brief (including user edits)
  const briefSec = createPrintSection("5. Project Brief");
  if (!editedBrief) {
    const empty = document.createElement("p");
    empty.className = "print-empty";
    empty.textContent = "Project brief text is empty.";
    briefSec.appendChild(empty);
  } else {
    const briefPre = document.createElement("div");
    briefPre.className = "print-pre";
    briefPre.textContent = editedBrief;
    briefSec.appendChild(briefPre);
  }
  container.appendChild(briefSec);

  // 6. Deliverables Checklist
  const checkSec = createPrintSection("6. Deliverables Checklist");
  if (checklistState.length === 0) {
    const empty = document.createElement("p");
    empty.className = "print-empty";
    empty.textContent = "No checklist items generated.";
    checkSec.appendChild(empty);
  } else {
    const ul = document.createElement("ul");
    ul.className = "print-checklist";
    checklistState.forEach(entry => {
      const li = document.createElement("li");
      const mark = document.createElement("span");
      mark.className = "print-check-mark";
      mark.textContent = entry.checked ? "[✓]" : "[ ]";
      li.appendChild(mark);
      li.appendChild(
        document.createTextNode(
          ` ${entry.text} (${entry.checked ? "Completed" : "Pending"})`
        )
      );
      ul.appendChild(li);
    });
    checkSec.appendChild(ul);
  }
  container.appendChild(checkSec);

  // 7. Prioritised Client Clarification Questions
  const qSec = createPrintSection("7. Prioritised Client Clarification Questions");
  if (prioritizedQuestions.length === 0) {
    const empty = document.createElement("p");
    empty.className = "print-empty";
    empty.textContent = "No follow-up clarification questions needed.";
    qSec.appendChild(empty);
  } else {
    const ol = document.createElement("ol");
    ol.className = "print-list";
    prioritizedQuestions.forEach(item => {
      const li = document.createElement("li");
      const tag = document.createElement("span");
      tag.className = "print-priority";
      tag.textContent = item.priority;
      li.appendChild(tag);
      li.appendChild(document.createTextNode(item.question));
      ol.appendChild(li);
    });
    qSec.appendChild(ol);
  }
  container.appendChild(qSec);

  const foot = document.createElement("p");
  foot.className = "print-footer-note";
  foot.textContent =
    "Generated locally by BriefReady (rule-based analysis; Brief Completeness measures brief detail, not project success probability).";
  container.appendChild(foot);

  return true;
}

function exportBriefAsPdf() {
  if (!currentData) {
    $("exportPdfBtn").disabled = true;
    setExportStatus(
      "Please analyze a client project request before exporting to PDF.",
      true
    );
    return;
  }

  if (typeof window.print !== "function") {
    setExportStatus(
      "Print-to-PDF is not available in this browser. Use Copy Complete Brief instead.",
      true
    );
    return;
  }

  const ready = populatePrintDocument();
  if (!ready) {
    setExportStatus("Unable to prepare PDF content.", true);
    return;
  }

  setExportStatus(
    "Print dialog opened — choose 'Save as PDF' to download your brief."
  );
  window.print();
}

function setHistoryStatus(message, stateClass = "") {
  const el = $("historyStatus");
  el.textContent = message;
  el.className = "tool-status" + (stateClass ? " " + stateClass : "");
  el.hidden = !message;
}

function deriveTitleFromRequest(requestText) {
  const firstLine = String(requestText || "").trim().split(/\r?\n/)[0].trim();
  if (!firstLine) return "Untitled Brief";
  return firstLine.length > 64 ? firstLine.slice(0, 61) + "..." : firstLine;
}

function isValidSavedEntry(item) {
  return (
    item &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    item.id.length > 0 &&
    typeof item.request === "string" &&
    item.request.trim().length > 0 &&
    typeof item.brief === "string" &&
    Array.isArray(item.confirmed) &&
    Array.isArray(item.unclear) &&
    Array.isArray(item.missing)
  );
}

function loadSavedAnalyses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSavedEntry).slice(0, MAX_SAVED_ANALYSES);
  } catch {
    return [];
  }
}

function persistSavedAnalyses(list) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(list.slice(0, MAX_SAVED_ANALYSES))
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err && err.name === "QuotaExceededError"
          ? "Local storage limit reached. Please delete older saved analyses."
          : "Unable to access local storage in this browser."
    };
  }
}

function updateHistoryBadge() {
  const countText = String(loadSavedAnalyses().length);
  ["historyBadge", "navHistoryBadge", "workspaceHistoryCount"].forEach(id => {
    const el = $(id);
    if (el) {
      el.textContent = countText;
    }
  });
}

function getCurrentChecklistState() {
  return Array.from($("checklist").querySelectorAll("label")).map(label => {
    const checkbox = label.querySelector('input[type="checkbox"]');
    return {
      text: label.textContent.trim(),
      checked: Boolean(checkbox && checkbox.checked)
    };
  });
}

function saveCurrentAnalysis() {
  if (!currentData) {
    setSaveStatus("Run an analysis first before saving.", true);
    return;
  }

  const list = loadSavedAnalyses();
  const briefValue = $("brief").value;
  const checklistState = getCurrentChecklistState();
  const now = new Date().toISOString();

  const scoreObj =
    currentData.score || calculateCompletenessScore(currentData);

  const entryPayload = {
    title: deriveTitleFromRequest(currentData.request),
    request: currentData.request,
    brief: briefValue,
    confirmed: currentData.confirmed,
    unclear: currentData.unclear,
    missing: currentData.missing,
    questions: Array.isArray(currentData.questions)
      ? currentData.questions
      : buildQuestions(currentData),
    checklist: checklistState,
    score: scoreObj,
    updatedAt: now
  };

  if (activeSavedId) {
    const idx = list.findIndex(item => item.id === activeSavedId);
    if (idx !== -1) {
      const updated = {
        ...list[idx],
        ...entryPayload
      };
      list.splice(idx, 1);
      list.unshift(updated);
      const saved = persistSavedAnalyses(list);
      if (!saved.ok) {
        setSaveStatus(saved.error, true);
        return;
      }
      updateHistoryBadge();
      setSaveStatus("Saved analysis updated!");
      return;
    }
  }

  const duplicateIdx = list.findIndex(
    item =>
      item.request === entryPayload.request &&
      item.brief === entryPayload.brief &&
      JSON.stringify(item.checklist || []) === JSON.stringify(checklistState)
  );

  if (duplicateIdx !== -1) {
    list[duplicateIdx] = {
      ...list[duplicateIdx],
      ...entryPayload
    };
    const [matched] = list.splice(duplicateIdx, 1);
    list.unshift(matched);
    activeSavedId = matched.id;
    activeSavedBaseRequest = matched.request;
    const saved = persistSavedAnalyses(list);
    if (!saved.ok) {
      setSaveStatus(saved.error, true);
      return;
    }
    $("saveBtn").textContent = "Update Saved Analysis";
    updateHistoryBadge();
    setSaveStatus("Matched existing saved analysis and updated timestamp.");
    return;
  }

  const newEntry = {
    id: "br_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    createdAt: now,
    ...entryPayload
  };

  list.unshift(newEntry);
  if (list.length > MAX_SAVED_ANALYSES) {
    list.length = MAX_SAVED_ANALYSES;
  }

  const saved = persistSavedAnalyses(list);
  if (!saved.ok) {
    setSaveStatus(saved.error, true);
    return;
  }

  activeSavedId = newEntry.id;
  activeSavedBaseRequest = newEntry.request;
  $("saveBtn").textContent = "Update Saved Analysis";
  updateHistoryBadge();
  setSaveStatus("Analysis saved to local history!");
}

function reopenSavedAnalysis(id) {
  const list = loadSavedAnalyses();
  const entry = list.find(item => item.id === id);
  if (!entry) {
    setHistoryStatus("Could not find that saved analysis.", "is-warning");
    return;
  }

  if (isRecording && recognition) {
    recognition.stop();
  }

  $("error").textContent = "";
  $("copyStatus").textContent = "";
  setExportStatus("");
  setSaveStatus("");

  $("request").value = entry.request;
  updateSuggestions();

  activeSavedId = entry.id;
  activeSavedBaseRequest = entry.request;
  currentData = {
    request: entry.request,
    confirmed: entry.confirmed,
    unclear: entry.unclear,
    missing: entry.missing,
    questions: Array.isArray(entry.questions)
      ? entry.questions
      : buildQuestions(entry),
    score:
      entry.score && typeof entry.score.total === "number"
        ? entry.score
        : calculateCompletenessScore(entry)
  };

  showWorkspaceView({ scroll: false, instant: true });

  displayResults({
    preserveBrief: entry.brief,
    checklist: Array.isArray(entry.checklist) ? entry.checklist : undefined
  });

  closeModal($("historyModal"));
  setSaveStatus("Loaded saved analysis. You can edit and update it anytime.");
}

function renderHistoryList() {
  const listEl = $("historyList");
  const query = ($("historySearch").value || "").trim().toLowerCase();
  const allItems = loadSavedAnalyses();

  listEl.textContent = "";
  updateHistoryBadge();

  if (allItems.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent =
      "No saved analyses yet. Run an analysis and click Save Analysis to store it here.";
    listEl.appendChild(empty);
    return;
  }

  const filtered = query
    ? allItems.filter(
        item =>
          (item.title || "").toLowerCase().includes(query) ||
          item.request.toLowerCase().includes(query)
      )
    : allItems;

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "No saved analyses match your search.";
    listEl.appendChild(empty);
    return;
  }

  filtered.forEach(item => {
    const card = document.createElement("div");
    card.className = "history-item";

    const top = document.createElement("div");
    top.className = "history-item-top";

    const titleEl = document.createElement("span");
    titleEl.className = "history-item-title";
    titleEl.textContent = item.title || deriveTitleFromRequest(item.request);

    const scoreVal =
      item.score && typeof item.score.total === "number"
        ? item.score.total
        : calculateCompletenessScore(item).total;
    const scorePill = document.createElement("span");
    scorePill.className = "menu-badge";
    scorePill.textContent = `Score: ${scoreVal}/100`;

    top.appendChild(titleEl);
    top.appendChild(scorePill);
    card.appendChild(top);

    const meta = document.createElement("div");
    meta.className = "history-item-meta";
    const stamp = item.updatedAt || item.createdAt;
    const dateLabel = stamp ? new Date(stamp).toLocaleString() : "Saved";
    meta.textContent = `Updated: ${dateLabel} · Confirmed: ${item.confirmed.length} · Unclear: ${item.unclear.length} · Missing: ${item.missing.length}`;
    card.appendChild(meta);

    const promptPreview = document.createElement("p");
    promptPreview.className = "history-item-prompt";
    promptPreview.textContent =
      item.request.length > 140
        ? item.request.slice(0, 137) + "..."
        : item.request;
    card.appendChild(promptPreview);

    const actions = document.createElement("div");
    actions.className = "history-item-actions";

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "tool-btn";
    openBtn.textContent = "Open / Edit";
    openBtn.addEventListener("click", () => reopenSavedAnalysis(item.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "tool-btn danger-btn";
    deleteBtn.textContent = "Delete";

    const confirmDeleteBtn = document.createElement("button");
    confirmDeleteBtn.type = "button";
    confirmDeleteBtn.className = "tool-btn danger-solid-btn";
    confirmDeleteBtn.textContent = "Confirm Delete";
    confirmDeleteBtn.hidden = true;

    const cancelDeleteBtn = document.createElement("button");
    cancelDeleteBtn.type = "button";
    cancelDeleteBtn.className = "tool-btn";
    cancelDeleteBtn.textContent = "Cancel";
    cancelDeleteBtn.hidden = true;

    deleteBtn.addEventListener("click", () => {
      deleteBtn.hidden = true;
      confirmDeleteBtn.hidden = false;
      cancelDeleteBtn.hidden = false;
    });

    cancelDeleteBtn.addEventListener("click", () => {
      deleteBtn.hidden = false;
      confirmDeleteBtn.hidden = true;
      cancelDeleteBtn.hidden = true;
    });

    confirmDeleteBtn.addEventListener("click", () => {
      const updated = loadSavedAnalyses().filter(x => x.id !== item.id);
      const res = persistSavedAnalyses(updated);
      if (!res.ok) {
        setHistoryStatus(res.error, "is-warning");
        return;
      }
      if (activeSavedId === item.id) {
        activeSavedId = null;
        activeSavedBaseRequest = "";
        if (currentData) {
          $("saveBtn").textContent = "Save Analysis";
        }
      }
      setHistoryStatus("Saved analysis deleted.");
      renderHistoryList();
    });

    actions.appendChild(openBtn);
    actions.appendChild(deleteBtn);
    actions.appendChild(confirmDeleteBtn);
    actions.appendChild(cancelDeleteBtn);
    card.appendChild(actions);
    listEl.appendChild(card);
  });
}

function closeMenu() {
  const navMenu = $("navMenu");
  const menuBtn = $("menuBtn");
  if (navMenu) navMenu.hidden = true;
  if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
}

function closeAllModals() {
  ["historyModal", "guidanceModal", "authModal"].forEach(id => {
    const modal = $(id);
    if (modal) modal.hidden = true;
  });
}

function closeAssistantDrawer() {
  const drawer = $("assistantDrawer");
  const fab = $("helpAssistantBtn");
  if (drawer) drawer.hidden = true;
  if (fab) fab.setAttribute("aria-expanded", "false");
}

function openAssistantDrawer() {
  closeMenu();
  closeAllModals();
  const drawer = $("assistantDrawer");
  const fab = $("helpAssistantBtn");
  if (!drawer) return;
  drawer.hidden = false;
  if (fab) fab.setAttribute("aria-expanded", "true");
  const searchInput = $("assistantSearch");
  if (searchInput) searchInput.focus();
}

function openModal(modal) {
  if (!modal) return;
  closeMenu();
  closeAssistantDrawer();
  ["historyModal", "guidanceModal", "authModal"].forEach(id => {
    const other = $(id);
    if (other && other !== modal) {
      other.hidden = true;
    }
  });
  modal.hidden = false;
}

function closeModal(modal) {
  if (modal) modal.hidden = true;
}

function showLandingView(options = {}) {
  const landing = $("landingView");
  const workspace = $("appWorkspace");
  if (landing) landing.hidden = false;
  if (workspace) workspace.hidden = true;

  closeMenu();
  closeAllModals();
  closeAssistantDrawer();

  const homeBtn = $("brandHomeBtn");
  const navAppBtn = $("navWorkspaceBtn");
  if (homeBtn) homeBtn.setAttribute("aria-current", "page");
  if (navAppBtn) navAppBtn.removeAttribute("aria-current");

  if (options.scroll !== false) {
    window.scrollTo({ top: 0, behavior: options.instant ? "auto" : "smooth" });
  }
}

function showWorkspaceView(options = {}) {
  const landing = $("landingView");
  const workspace = $("appWorkspace");
  if (landing) landing.hidden = true;
  if (workspace) workspace.hidden = false;

  const homeBtn = $("brandHomeBtn");
  const navAppBtn = $("navWorkspaceBtn");
  if (homeBtn) homeBtn.removeAttribute("aria-current");
  if (navAppBtn) navAppBtn.setAttribute("aria-current", "page");

  if (options.scroll !== false) {
    window.scrollTo({ top: 0, behavior: options.instant ? "auto" : "smooth" });
  }

  if (options.focusInput && $("request")) {
    $("request").focus({ preventScroll: true });
  }
}

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function applyTheme(theme, options = {}) {
  const nextTheme = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", nextTheme);

  const toggleBtn = $("themeToggleBtn");
  if (toggleBtn) {
    const isLight = nextTheme === "light";
    toggleBtn.textContent = isLight ? "🌙 Dark" : "☀ Light";
    toggleBtn.setAttribute("aria-pressed", String(isLight));
    toggleBtn.title = isLight ? "Switch to dark mode" : "Switch to light mode";
  }

  if (options.persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage write errors
    }
  }
}

function initTheme() {
  const saved = getSavedTheme();
  const systemPrefersLight =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  const initialTheme = saved || (systemPrefersLight ? "light" : "dark");
  applyTheme(initialTheme, { persist: false });

  const toggleBtn = $("themeToggleBtn");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") === "light"
        ? "light"
        : "dark";
      applyTheme(current === "light" ? "dark" : "light", { persist: true });
    });
  }

  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const handleSystemChange = (e) => {
      if (!getSavedTheme()) {
        applyTheme(e.matches ? "light" : "dark", { persist: false });
      }
    };
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", handleSystemChange);
    }
  }
}

const assistantTopics = [
  {
    id: "write-request",
    label: "Write a project request",
    title: "How to write a clear project request",
    summary:
      "Write what you want to build in plain sentences. BriefReady checks features, vague words, and missing planning details automatically.",
    steps: [
      "Start with the project type and target audience (for example: portfolio website for photographers, or Android app for students).",
      "List concrete features or pages you need, such as contact form, login, search, payment gateway, or admin panel.",
      "Mention budget, target deadline, page count, hosting, and whether content or maintenance is included.",
      "You can also type notes, dictate with Voice input (English), attach .txt/.md files, or click Try Sample Project."
    ],
    keywords: [
      "write", "request", "prompt", "how to start", "input", "example",
      "sample", "voice", "attach", "describe", "idea"
    ]
  },
  {
    id: "confirmed",
    label: "Confirmed requirements",
    title: "What Confirmed Requirements mean",
    summary:
      "Confirmed Requirements are explicit features, scope details, numbers, or constraints that BriefReady detected in the client request.",
    steps: [
      "Includes concrete features (like contact page, login, shopping cart, API, CMS, or dashboard).",
      "Includes recognised planning details when stated clearly (for example deadline, budget currency/amount, page count, target audience, or hosting provider).",
      "Negated items like 'without login' are skipped instead of being falsely marked Confirmed.",
      "Each confirmed item shows the original phrase from the request so you can verify it."
    ],
    keywords: [
      "confirmed", "green", "required", "detected", "recognized", "feature", "features"
    ]
  },
  {
    id: "unclear",
    label: "Unclear requirements",
    title: "What Unclear Requirements mean",
    summary:
      "Unclear Requirements highlight subjective words or uncertain statements that need clarification before estimation or development.",
    steps: [
      "Flags subjective adjectives like 'modern', 'beautiful', 'quickly', 'simple', 'best', or 'user-friendly'.",
      "Flags uncertain phrasing such as 'not sure about the deadline'.",
      "For each flagged item, BriefReady generates a clarification question in Questions for the Client and explains why it matters in Guidance."
    ],
    keywords: [
      "unclear", "vague", "amber", "yellow", "clarify", "clarification",
      "not sure", "modern", "quickly", "simple", "needs review"
    ]
  },
  {
    id: "missing",
    label: "Missing information",
    title: "What Missing Information means",
    summary:
      "Missing Information lists essential planning details that were not confirmed in the request (or were explicitly marked as not provided).",
    steps: [
      "BriefReady checks 7 core planning fields: Deadline, Number of pages, Budget, Target audience, Content and images, Hosting responsibility, and Maintenance requirements.",
      "Click any Live Suggestion chip below the input box to insert missing details quickly, or ask the client using the generated questions.",
      "Open the Missing Information Guidance card to see why each missing item matters before starting work."
    ],
    keywords: [
      "missing", "red", "deadline", "budget", "pages", "audience",
      "hosting", "maintenance", "content", "images", "gap", "guidance"
    ]
  },
  {
    id: "completeness-score",
    label: "Completeness score",
    title: "How Brief Completeness Score (0–100) works",
    summary:
      "The circular score measures how complete and specific the written brief is based on deterministic rules — not project success probability.",
    steps: [
      "Essential Details (up to 65 points): Awarded based on how many of the 7 core planning fields are covered.",
      "Confirmed Scope (up to 20 points): Awarded based on explicit requirements detected (up to 5 items × 4 pts).",
      "Clarity Check (up to 15 points): Starts at 15 when at least one confirmed item exists, and deducts 5 points per unclear statement.",
      "Add missing details and clarify vague phrases, then re-run Analyze Request to see the score update."
    ],
    keywords: [
      "score", "completeness", "100", "points", "percentage", "calculate", "formula", "circle"
    ]
  },
  {
    id: "templates",
    label: "Project templates",
    title: "How to use Project Templates",
    summary:
      "BriefReady includes 8 ready-to-use templates so you can explore realistic project requests or start a brief faster.",
    steps: [
      "Choose from E-commerce Website, Portfolio Website, Business Website, Food Delivery App, Education Platform, Blog Website, Mobile Application, or Landing Page.",
      "Click a template card to preview its description and sample client request.",
      "Click Use Template to load the text into the Client Project Request editor without overwriting any previously saved analysis.",
      "Edit the sample text to match your real project, then click Analyze Request."
    ],
    keywords: [
      "template", "templates", "library", "preview", "ecommerce", "portfolio",
      "blog", "food delivery", "education", "mobile application", "landing page"
    ]
  },
  {
    id: "export-pdf",
    label: "Export PDF",
    title: "How to export a Project Brief as PDF",
    summary:
      "Export PDF builds a formatted multi-page document using your browser's print-to-PDF dialog, including your edited brief and checked checklist items.",
    steps: [
      "First run Analyze Request (Export PDF is disabled until an analysis is active).",
      "Optionally edit the Project Brief textarea and check off Deliverables Checklist items.",
      "Click Export PDF in the results actions bar.",
      "In your browser's print window, choose 'Save as PDF' as the destination/printer to save the file locally."
    ],
    keywords: [
      "pdf", "export", "print", "download", "save pdf", "document"
    ]
  },
  {
    id: "history",
    label: "Saved history & guest mode",
    title: "How to save, search, and reopen History",
    summary:
      "All core features work in Guest Mode with analyses stored locally in your browser's localStorage — no account or backend server required.",
    steps: [
      "After analyzing a request, click Save Analysis to store the prompt, edited brief, classifications, checklist states, questions, and score.",
      "Open Saved History from the navbar (History button), the workspace quick bar, or the ⋮ menu.",
      "Search saved entries by title or prompt, click Reopen to edit and update, or Delete / Clear History to remove records.",
      "Note: Because history is stored in localStorage on this browser, clearing browser site data removes saved briefs."
    ],
    keywords: [
      "history", "save", "saved", "reopen", "load", "search", "delete",
      "clear", "localstorage", "guest", "account", "sign in", "login", "sync"
    ]
  }
];

function findAssistantTopic(query) {
  const normalized = String(query || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return null;

  let bestTopic = null;
  let bestScore = 0;

  assistantTopics.forEach(topic => {
    let score = 0;
    const labelLower = topic.label.toLowerCase();
    const titleLower = topic.title.toLowerCase();

    if (normalized === labelLower || normalized === titleLower) {
      score += 20;
    }

    topic.keywords.forEach(kw => {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp("\\b" + escaped + "\\b", "i").test(normalized)) {
        score += kw.includes(" ") ? 6 : 4;
      } else if (normalized.includes(kw)) {
        score += 2;
      }
    });

    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  });

  return bestScore > 0 ? bestTopic : null;
}

function renderAssistantAnswer(topic, rawQuery = "") {
  const container = $("assistantResponse");
  if (!container) return;

  container.textContent = "";
  const card = document.createElement("div");
  card.className = "assistant-answer-card";

  if (!topic) {
    const h3 = document.createElement("h3");
    h3.textContent = "No matching help topic found";
    const p1 = document.createElement("p");
    p1.textContent = rawQuery.trim()
      ? `No curated help guide matched "${rawQuery.trim()}". BriefReady's Help Assistant uses local keyword lookup (not AI), so it can only answer documented topics.`
      : "Enter a keyword above or select one of the suggested topics.";
    const p2 = document.createElement("p");
    p2.className = "hint";
    p2.textContent =
      "Try topics such as: write a project request, confirmed, unclear, missing, completeness score, templates, export PDF, or saved history.";
    card.appendChild(h3);
    card.appendChild(p1);
    card.appendChild(p2);
    container.appendChild(card);
    return;
  }

  const h3 = document.createElement("h3");
  h3.textContent = topic.title;
  card.appendChild(h3);

  const summary = document.createElement("p");
  summary.textContent = topic.summary;
  card.appendChild(summary);

  if (Array.isArray(topic.steps) && topic.steps.length > 0) {
    const ul = document.createElement("ul");
    topic.steps.forEach(stepText => {
      const li = document.createElement("li");
      li.textContent = stepText;
      ul.appendChild(li);
    });
    card.appendChild(ul);
  }

  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = "Source: BriefReady curated guide (offline keyword lookup).";
  card.appendChild(note);

  container.appendChild(card);
}

function renderAssistantOverview() {
  const container = $("assistantResponse");
  if (!container) return;

  container.textContent = "";
  const card = document.createElement("div");
  card.className = "assistant-answer-card";

  const h3 = document.createElement("h3");
  h3.textContent = "How can BriefReady help?";

  const p = document.createElement("p");
  p.textContent =
    "Select a suggested topic above or search with keywords like 'PDF', 'score', 'templates', 'unclear', or 'history'.";

  const note = document.createElement("p");
  note.className = "hint";
  note.textContent =
    "This assistant provides curated offline documentation using keyword matching — it is not an AI chatbot.";

  card.appendChild(h3);
  card.appendChild(p);
  card.appendChild(note);
  container.appendChild(card);
}

function initHelpAssistant() {
  const suggestionsBox = $("assistantSuggestions");
  const searchInput = $("assistantSearch");
  const askBtn = $("assistantAskBtn");
  const drawer = $("assistantDrawer");

  if (suggestionsBox) {
    suggestionsBox.textContent = "";
    assistantTopics.forEach(topic => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "suggestion-chip";
      btn.textContent = topic.label;
      btn.addEventListener("click", () => {
        if (searchInput) searchInput.value = topic.label;
        renderAssistantAnswer(topic, topic.label);
      });
      suggestionsBox.appendChild(btn);
    });
  }

  renderAssistantOverview();

  const runSearch = () => {
    const query = searchInput ? searchInput.value.trim() : "";
    if (!query) {
      renderAssistantOverview();
      return;
    }
    renderAssistantAnswer(findAssistantTopic(query), query);
  };

  if (askBtn) {
    askBtn.addEventListener("click", runSearch);
  }

  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runSearch();
      }
    });
  }

  if ($("helpAssistantBtn")) {
    $("helpAssistantBtn").addEventListener("click", () => {
      if (drawer && !drawer.hidden) {
        closeAssistantDrawer();
      } else {
        openAssistantDrawer();
      }
    });
  }

  if ($("workspaceHelpBtn")) {
    $("workspaceHelpBtn").addEventListener("click", openAssistantDrawer);
  }

  if ($("openAssistantMenuBtn")) {
    $("openAssistantMenuBtn").addEventListener("click", openAssistantDrawer);
  }

  if ($("closeAssistantBtn")) {
    $("closeAssistantBtn").addEventListener("click", closeAssistantDrawer);
  }

  if (drawer) {
    drawer.addEventListener("click", (e) => {
      if (e.target === drawer) {
        closeAssistantDrawer();
      }
    });
  }
}

function initAuthModal() {
  const authModal = $("authModal");
  const openAuth = () => openModal(authModal);

  if ($("accountBtn")) {
    $("accountBtn").addEventListener("click", openAuth);
  }
  if ($("landingSignInBtn")) {
    $("landingSignInBtn").addEventListener("click", openAuth);
  }
  if ($("closeAuthBtn")) {
    $("closeAuthBtn").addEventListener("click", () => closeModal(authModal));
  }
  if ($("continueGuestBtn")) {
    $("continueGuestBtn").addEventListener("click", () => {
      closeModal(authModal);
      showWorkspaceView({ focusInput: true });
    });
  }
  if (authModal) {
    authModal.addEventListener("click", (e) => {
      if (e.target === authModal) {
        closeModal(authModal);
      }
    });
  }
}

function initNavigationAndWorkspace() {
  const openWorkspace = () => showWorkspaceView({ focusInput: true });

  if ($("getStartedBtn")) {
    $("getStartedBtn").addEventListener("click", openWorkspace);
  }
  if ($("landingGuestBtn")) {
    $("landingGuestBtn").addEventListener("click", openWorkspace);
  }
  if ($("navWorkspaceBtn")) {
    $("navWorkspaceBtn").addEventListener("click", openWorkspace);
  }
  if ($("brandHomeBtn")) {
    $("brandHomeBtn").addEventListener("click", () => showLandingView());
  }

  if ($("trySampleBtn")) {
    $("trySampleBtn").addEventListener("click", () => {
      showWorkspaceView({ scroll: false, instant: true });
      activeSavedId = null;
      activeSavedBaseRequest = "";
      $("saveBtn").textContent = "Save Analysis";
      $("request").value = SAMPLE_PROJECT_REQUEST;
      $("error").textContent = "";
      setSaveStatus("");
      setExportStatus("");
      updateSuggestions();
      $("request").focus();
      $("request").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const openHistory = () => {
    $("clearHistoryConfirm").hidden = true;
    $("historySearch").value = "";
    setHistoryStatus("");
    openModal($("historyModal"));
    renderHistoryList();
    $("historySearch").focus();
  };

  if ($("workspaceHistoryBtn")) {
    $("workspaceHistoryBtn").addEventListener("click", openHistory);
  }
  if ($("openHistoryNavBtn")) {
    $("openHistoryNavBtn").addEventListener("click", openHistory);
  }
}

function initSaveAndHistory() {
  updateHistoryBadge();

  $("saveBtn").addEventListener("click", saveCurrentAnalysis);
  $("exportPdfBtn").addEventListener("click", exportBriefAsPdf);

  $("menuBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const menu = $("navMenu");
    const isOpen = !menu.hidden;
    menu.hidden = isOpen;
    $("menuBtn").setAttribute("aria-expanded", String(!isOpen));
  });

  document.addEventListener("click", (e) => {
    if (
      !$("navMenu").hidden &&
      !$("navMenu").contains(e.target) &&
      e.target !== $("menuBtn")
    ) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeMenu();
      closeAllModals();
      closeAssistantDrawer();
    }
  });

  $("openHistoryMenuBtn").addEventListener("click", () => {
    $("clearHistoryConfirm").hidden = true;
    $("historySearch").value = "";
    setHistoryStatus("");
    openModal($("historyModal"));
    renderHistoryList();
    $("historySearch").focus();
  });

  $("closeHistoryBtn").addEventListener("click", () =>
    closeModal($("historyModal"))
  );

  $("historyModal").addEventListener("click", (e) => {
    if (e.target === $("historyModal")) {
      closeModal($("historyModal"));
    }
  });

  $("historySearch").addEventListener("input", renderHistoryList);

  $("clearHistoryBtn").addEventListener("click", () => {
    if (loadSavedAnalyses().length === 0) {
      setHistoryStatus("History is already empty.");
      return;
    }
    $("clearHistoryConfirm").hidden = false;
  });

  $("cancelClearHistoryBtn").addEventListener("click", () => {
    $("clearHistoryConfirm").hidden = true;
  });

  $("confirmClearHistoryBtn").addEventListener("click", () => {
    const res = persistSavedAnalyses([]);
    $("clearHistoryConfirm").hidden = true;
    if (!res.ok) {
      setHistoryStatus(res.error, "is-warning");
      return;
    }
    activeSavedId = null;
    activeSavedBaseRequest = "";
    if (currentData) {
      $("saveBtn").textContent = "Save Analysis";
    }
    setHistoryStatus("All saved analyses cleared.");
    renderHistoryList();
  });

  const openGuidance = () => {
    renderGuidanceLearningLinks();
    openModal($("guidanceModal"));
  };
  $("openGuidanceMenuBtn").addEventListener("click", openGuidance);
  $("helpGuidanceBtn").addEventListener("click", openGuidance);
  $("closeGuidanceBtn").addEventListener("click", () =>
    closeModal($("guidanceModal"))
  );
  $("guidanceModal").addEventListener("click", (e) => {
    if (e.target === $("guidanceModal")) {
      closeModal($("guidanceModal"));
    }
  });
}

initTheme();
renderGuidanceLearningLinks();
initNavigationAndWorkspace();
initAuthModal();
initHelpAssistant();
initSaveAndHistory();
showLandingView({ scroll: false, instant: true });
