const $ = (id) => document.getElementById(id);

const vagueWords = [
  "modern", "beautiful", "attractive", "quickly",
  "fast", "user-friendly", "professional", "simple",
  "advanced", "good", "best", "easy", "responsive"
];

const knownFeatures = [
  "contact page", "login", "signup", "registration",
  "dashboard", "payment", "search", "booking",
  "home page", "about page", "gallery", "blog",
  "database", "authentication", "mobile app",
  "admin panel", "shopping cart", "online shopping",
  "e-commerce", "ecommerce", "checkout",
  "form", "website", "portfolio"
];

const missingFieldRules = {
  "Deadline": [
    "deadline", "by tomorrow", "by monday", "by tuesday", "by wednesday",
    "by thursday", "by friday", "by saturday", "by sunday",
    "within a week", "by next week", "in a week", "timeline", "launch date",
    /\b(?:within|in)\s+\d+\s+(?:days?|weeks?|months?)\b/
  ],
  "Number of pages": [
    "number of pages", "five pages", "four pages", "three pages",
    "two pages", "one page", "single page", "several pages",
    /\b\d+\s+(?:pages?|screens?)\b/
  ],
  "Budget": ["budget", "rupees", "₹", "rs.", "rs ", "inr", "$"],
  "Target audience": [
    "target audience", "audience", "for students", "for customers",
    "for users", "for businesses", "for teachers", "for patients"
  ],
  "Content and images": [
    "content provided", "images provided", "provide content",
    "provide images", "have content", "have images",
    "send content", "send images", "content and images"
  ],
  "Hosting responsibility": ["hosting", "hosted"],
  "Maintenance requirements": ["maintenance", "support"]
};

const missingFields = Object.keys(missingFieldRules);

function findMatchedFields(text) {
  const lower = text.toLowerCase();
  return missingFields.filter(field =>
    missingFieldRules[field].some(rule =>
      rule instanceof RegExp ? rule.test(lower) : lower.includes(rule)
    )
  );
}

let currentData = null;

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

function analyzeRequest() {
  const request = $("request").value.trim();
  $("error").textContent = "";
  $("copyStatus").textContent = "";

  if (request.length < 10) {
    $("error").textContent =
      "Please enter a more detailed project request.";
    $("results").hidden = true;
    currentData = null;
    return;
  }

  const sentences = request.match(/[^.!?\n]+[.!?]?/g) || [request];

  const confirmed = [];
  const unclear = [];

  sentences.forEach(sentence => {
    const clean = sentence.trim();
    if (!clean) return;

    const lower = clean.toLowerCase();

    const vagueMatches = vagueWords.filter(word =>
      new RegExp("\\b" + escapeRegExp(word) + "\\b").test(lower)
    );

    const featureMatches = knownFeatures.filter(feature =>
      new RegExp("\\b" + escapeRegExp(feature) + "\\b").test(lower)
    );

    const detailMatches = findMatchedFields(clean);

    if (vagueMatches.length > 0) {
      unclear.push({
        text: "Needs clarification: " + vagueMatches.join(", "),
        vagueWords: vagueMatches,
        source: clean
      });
    }

    if (featureMatches.length > 0) {
      confirmed.push({
        text: "Required: " + featureMatches.join(", "),
        source: clean
      });
    }

    if (detailMatches.length > 0) {
      confirmed.push({
        text: "Specified: " + detailMatches.join(", "),
        source: clean
      });
    }

    if (vagueMatches.length === 0 && featureMatches.length === 0 && detailMatches.length === 0) {
      unclear.push({
        text: "Needs review",
        source: clean
      });
    }
  });

  const matchedRequestFields = new Set(findMatchedFields(request));
  const missing = missingFields.filter(field => !matchedRequestFields.has(field));

  const uniqueConfirmed = [...new Map(
    confirmed.map(item => [item.source + item.text, item])
  ).values()];

  const uniqueUnclear = [...new Map(
    unclear.map(item => [item.source + item.text, item])
  ).values()];

  currentData = {
    request,
    confirmed: uniqueConfirmed,
    unclear: uniqueUnclear,
    missing
  };

  displayResults();
}

function displayResults() {
  const data = currentData;

  $("results").hidden = false;

  $("confirmedCount").textContent = data.confirmed.length;
  $("unclearCount").textContent = data.unclear.length;
  $("missingCount").textContent = data.missing.length;

  $("confirmedList").innerHTML = data.confirmed.length
    ? data.confirmed.map(item =>
      `<li><strong>${escapeHTML(item.text)}</strong>
      <span class="source">Original phrase: "${escapeHTML(item.source)}"</span></li>`
    ).join("")
    : "<li>No clearly identified requirements yet. Please review manually.</li>";

  $("unclearList").innerHTML = data.unclear.length
    ? data.unclear.map(item =>
      `<li><strong>${escapeHTML(item.text)}</strong>
      <span class="source">Original phrase: "${escapeHTML(item.source)}"</span></li>`
    ).join("")
    : "<li>No unclear statements detected by the current rules.</li>";

  $("missingList").innerHTML = data.missing.length
    ? data.missing.map(item =>
      `<li>${escapeHTML(item)} — <strong>To be confirmed</strong></li>`
    ).join("")
    : "<li>No missing fields detected by the current rules. Review the request to confirm.</li>";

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

  $("brief").value = briefText;

  const checklistItems = [
    ...data.confirmed.map(item =>
      `<label><input type="checkbox"> ${escapeHTML(item.text)}</label>`
    ),
    ...data.missing.map(item =>
      `<label><input type="checkbox"> Confirm ${escapeHTML(item)}</label>`
    )
  ];

  $("checklist").innerHTML = checklistItems.length
    ? checklistItems.join("")
    : '<p class="hint">No checklist items generated.</p>';

  const isMobileAppOnly =
    /\bmobile app\b/i.test(data.request) && !/\bwebsite\b/i.test(data.request);

  const questions = [];

  if (data.missing.includes("Deadline"))
    questions.push("What is the expected project deadline?");

  if (data.missing.includes("Number of pages"))
    questions.push(
      isMobileAppOnly
        ? "How many screens are required in the app?"
        : "How many pages are required?"
    );

  if (data.missing.includes("Budget"))
    questions.push("What is the estimated project budget?");

  if (data.missing.includes("Target audience"))
    questions.push("Who is the target audience?");

  if (data.missing.includes("Content and images"))
    questions.push("Will you provide the content and images?");

  if (data.missing.includes("Hosting responsibility"))
    questions.push(
      isMobileAppOnly
        ? "Who will handle backend hosting and app store publishing?"
        : "Who will handle website hosting?"
    );

  if (data.missing.includes("Maintenance requirements"))
    questions.push("Is ongoing maintenance required?");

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

  $("questions").innerHTML = questions.length
    ? questions.map(q => `<li>${escapeHTML(q)}</li>`).join("")
    : "<li>Are all project requirements confirmed?</li>";

  $("results").scrollIntoView({ behavior: "smooth" });
}

$("analyzeBtn").addEventListener("click", analyzeRequest);

$("resetBtn").addEventListener("click", () => {
  $("request").value = "";
  $("results").hidden = true;
  $("error").textContent = "";
  $("copyStatus").textContent = "";
  currentData = null;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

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
    $("copyStatus").textContent = "Complete brief copied successfully!";
  } catch {
    $("copyStatus").textContent =
      "Copy unavailable. Please select and copy the text manually.";
  }
});
