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
let activeSavedId = null;
let recognition = null;
let isRecording = false;
let attachedFiles = [];
let attachmentCounter = 0;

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

    list.appendChild(card);
  });
}

function analyzeRequest() {
  const request = $("request").value.trim();
  $("error").textContent = "";
  $("copyStatus").textContent = "";
  setSaveStatus("");

  if (request.length < 10) {
    $("error").textContent =
      "Please enter a more detailed project request.";
    $("results").hidden = true;
    currentData = null;
    return;
  }

  if (/[\u0900-\u097F]/.test(request)) {
    setVoiceStatus(
      "Note: Non-English (Hindi/Marathi) text detected. BriefReady's rule-based analyzer evaluates English keywords only.",
      "is-warning"
    );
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
  setSaveStatus("");
  setVoiceStatus("");
  setAttachmentStatus("");
  clearAllAttachments();
  currentData = null;
  activeSavedId = null;
  $("saveBtn").textContent = "Save Analysis";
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
  const badge = $("historyBadge");
  if (badge) {
    badge.textContent = String(loadSavedAnalyses().length);
  }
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
  setSaveStatus("");

  $("request").value = entry.request;
  updateSuggestions();

  activeSavedId = entry.id;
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
  $("navMenu").hidden = true;
  $("menuBtn").setAttribute("aria-expanded", "false");
}

function openModal(modal) {
  closeMenu();
  modal.hidden = false;
}

function closeModal(modal) {
  modal.hidden = true;
}

function initSaveAndHistory() {
  updateHistoryBadge();

  $("saveBtn").addEventListener("click", saveCurrentAnalysis);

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
      closeModal($("historyModal"));
      closeModal($("guidanceModal"));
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
    if (currentData) {
      $("saveBtn").textContent = "Save Analysis";
    }
    setHistoryStatus("All saved analyses cleared.");
    renderHistoryList();
  });

  const openGuidance = () => openModal($("guidanceModal"));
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

initSaveAndHistory();
