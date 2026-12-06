# BriefReady

**Plan smarter. Build better.**  
Built by **Team KALAJAADU**

## Team Members
- Dhrup Jadhao
- Isha Hood
- Khushi Kukade
- Kartiki Kadam

---

## Problem
Client project requests are often short, vague, and incomplete (for example: *"Build a modern website quickly with a contact page"*). Freelancers and student/developer teams frequently spend extra back-and-forth time figuring out what is actually confirmed, which words are subjective, and what critical planning details—such as budget, deadline, or hosting—are missing.

## Solution
**BriefReady** is a lightweight, client-side web tool that takes a raw client project request and immediately structures it into:
1. **Confirmed Requirements** (explicitly requested features and specified details)
2. **Unclear Requirements** (vague terms or uncategorized statements needing clarification)
3. **Missing Information** (important planning fields absent from the request)
4. **An Editable Project Brief**, a **Deliverables Checklist**, and **Follow-up Questions for the Client** ready to copy and send.

---

## Tech Stack
- **HTML** (`index.html`) — Semantic page layout and accessible form/result sections
- **CSS** (`style.css`) — Responsive card-based UI for desktop and mobile viewports
- **JavaScript** (`script.js`) — Client-side rule-based analyzer, DOM rendering, checklist state tracking, and clipboard copy logic (no frameworks, backend, or external APIs)

---

## Implemented Features
- **Input Validation:** Checks that the client request has at least 10 non-whitespace characters before analyzing and hides stale results on invalid input.
- **Summary Counters:** Live counts for **Confirmed**, **Unclear**, and **Missing** items.
- **Confirmed Requirements Detection:** Identifies 24 common project features (e.g., `contact page`, `login`, `website`, `portfolio`, `mobile app`, `online shopping`, `payment`, `checkout`, `search`) using word-boundary matching, plus explicitly specified project details (`Deadline`, `Number of pages`, `Budget`, etc.), displaying the original client phrase.
- **Unclear Requirements Detection:** Flags 13 subjective/vague terms (e.g., `modern`, `attractive`, `user-friendly`, `simple`, `quickly`, `fast`, `responsive`) and marks unrecognized statements as `Needs review`, preserving the original phrase.
- **Missing Information Detection:** Checks for 7 essential project fields:
  - Deadline
  - Number of pages
  - Budget
  - Target audience
  - Content and images
  - Hosting responsibility
  - Maintenance requirements
- **Editable Project Brief:** Pre-fills a plain-text brief inside an editable `<textarea>` so you can customize wording before copying.
- **Interactive Deliverables Checklist:** Lists confirmed items and missing-field confirmations with checkboxes; checked states (`[x]` / `[ ]`) are included when copying.
- **Relevant Client Questions:** Generates targeted follow-up questions for missing fields (adapting page/hosting phrasing to screens and app store/backend hosting for mobile-app-only requests) and highlights vague words from unclear statements.
- **Copy Complete Brief:** Copies the edited brief, checklist state, and client questions via `navigator.clipboard.writeText` with a `document.execCommand("copy")` fallback for local `file://` usage.
- **Reset (`New Request`):** Clears the request, error, and copy status messages and resets the view.
- **Responsive Design:** Adapts cleanly across desktop and mobile screens (`@media(max-width: 600px)`).

---

## How Analysis Works (Rule-Based, Not AI)
BriefReady does **not** use AI, machine learning, or any paid/external LLM API.  
All classification happens locally in the browser using deterministic **keyword lists and regular expressions** defined in `script.js` (`vagueWords`, `knownFeatures`, and `missingFieldRules`). This makes the tool fast, private, offline-capable, and free to run.

---

## Running Locally

### Option 1: Open Directly in a Browser
1. Download or clone the repository.
2. Open the `BriefReady` folder.
3. Double-click `index.html` to open it in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run with a Local HTTP Server (Recommended)
1. Open a terminal inside the `BriefReady` folder.
2. Start a simple static server using Python:
   ```bash
   python -m http.server 8000
   ```
3. Visit `http://localhost:8000` in your browser.

---

## Known Limitations
- **Keyword/Rule-Dependent:** Phrasing or synonyms outside the predefined `vagueWords`, `knownFeatures`, and `missingFieldRules` lists (for example, `"approx ten grand"` or `"iOS & Android"` without `"mobile app"`) will not be matched automatically and may fall under `"Needs review"` or `"Missing"`.
- **Period-Based Sentence Splitting:** Sentences are split on `.`, `!`, `?`, and newlines, so abbreviations or decimals with periods (such as `"Rs. 10,000"` or `"v2.0"`) split into fragments and can trigger extra `"Needs review"` items.
- **Static Missing-Field Labels:** For mobile-app-only requests, generated questions adapt to ask about `"screens"`, while the missing-fields list and checklist retain the `"Number of pages"` label.
- **Clipboard Permissions:** Automatic copying depends on browser clipboard support (`navigator.clipboard` in secure contexts or `document.execCommand("copy")` fallback); if blocked by browser security settings, the app prompts you to copy manually.

---

## Project Structure
```text
BriefReady/
├── .gitignore
├── index.html
├── LICENSE
├── README.md
├── script.js
└── style.css
```

---

## License
Distributed under the MIT License. See [`LICENSE`](LICENSE) for details (copyright owner field pending confirmation by Team KALAJAADU).
