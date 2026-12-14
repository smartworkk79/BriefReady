# BriefReady

**Turn vague client requests into clear, structured project briefs.**  
Built by **Team KALAJAADU**

- **Live Website:** https://smartworkk79.github.io/BriefReady/
- **Repository:** https://github.com/smartworkk79/BriefReady

## Team Members
- Dhrup Jadhao
- Isha Hood
- Khushi Kukade
- Kartiki Kadam

---

## Problem Statement
Client project requests are frequently short, subjective, and incomplete (for example: *"Build a modern website quickly with a contact page"*). Freelancers, student hackathon teams, and small agencies lose hours going back and forth trying to separate concrete deliverables from vague adjectives and uncover missing scope details such as budget, deadline, page count, hosting, and ongoing maintenance.

## Solution & Target Users
**BriefReady** is a static, client-side web application (HTML, CSS, and Vanilla JavaScript) that converts plain-text client requests into structured, actionable project briefs using **deterministic rule-based analysis** (keyword dictionaries, regular expressions, protected sentence splitting, and clause-level polarity checks — **not AI or external APIs**).

### Target Users
- Freelancers, web/mobile developers, and student teams scoping client projects.
- Project managers and non-technical clients learning which details must be confirmed before design and development begin.

---

## User Workflow
1. **Welcome Landing Page:** Inspect product capabilities or launch the workspace via **Get Started →**, **Continue as Guest**, or **Open App** (no login required).
2. **Enter or Select Request:** Type a client request, click **Try Sample Project**, pick from **8 Project Templates**, dictate with **Voice Input**, attach `.txt`/`.md` notes (or preview image/video references locally), or insert missing fields via **Live Suggestions**.
3. **Analyze Request:** Classify sentences into **Confirmed Requirements**, **Unclear Requirements**, and **Missing Information**, inspect the **Brief Completeness Score (`0–100`)** and **Missing/Unclear Guidance**, and open **Contextual Learning Links** for unfamiliar technical terms.
4. **Refine, Save & Export:** Edit the generated **Project Brief** directly, check off **Deliverables Checklist** items, review prioritized **Questions for the Client**, save to searchable browser **History** (`localStorage`), **Copy Complete Brief**, or export a multi-page brief via **Export PDF**.

---

## Features & Progression

### Core & Round 1–2 Capabilities
- **Rule-Based Requirement Analyzer (`analyzeRequest`):**
  - Validates requests (`>= 10` characters) and detects `34` concrete features (`knownFeatures`), `13` subjective/vague adjectives (`vagueWords`), and `7` essential planning fields (`Deadline`, `Number of pages`, `Budget`, `Target audience`, `Content and images`, `Hosting responsibility`, `Maintenance requirements`).
  - Displays original client phrases alongside each confirmed or unclear match.
- **Brief Completeness Score (`0–100`):** SVG circular ring clearly labeled **Brief Completeness** (*not* project success probability), scored transparently from essential fields covered (`up to 65 pts`), confirmed scope (`up to 20 pts`), and clarity (`up to 15 pts`, deducting `5` per unclear phrase).
- **Missing & Unclear Guidance:** Explains *what is missing/unclear*, *why it matters*, and *a suggested client question* for every gap, paired with a Scoping Guide modal.
- **Smart Input Experience:** Dynamic clickable **Live Suggestions**, optional browser **Voice Input** (`English`, `Hindi`, `Marathi` via Web Speech API where supported), and local multi-file attachments (`.txt`/`.md` content read locally into the request; images/videos previewed locally without uploading).
- **Editable Brief, Deliverables Checklist & Copy:** Directly editable plain-text brief, interactive checklist persisted across save/copy/export, and one-click clipboard copy with `document.execCommand("copy")` fallback.
- **Save & Searchable History:** Stores up to `30` briefs in `localStorage` (`briefready_saved_analyses_v1`) with search by title/prompt, reopen/edit/update, inline confirmation for single delete or clear-all, and corrupted-entry validation.

### Round 2 Technical Improvements
1. **Smarter Requirement Analysis:** Fixed `"rs "` substring false positives (`"users"`, `"customers"`, `"orders"`) and `"support"` maintenance false positives (`"support dark mode"`), added clause-level negation & uncertainty detection (`"without login"`, `"no budget"`, `"not sure"`), implemented protected sentence splitting (`Rs. 10,000`, `v2.0`, `2.5 weeks`, domains/URLs, `e.g.`, `i.e.`), expanded recognition patterns, removed cross-sentence duplicate confirmed entries, and prevented accidental overwrites when turning a reopened analysis into a new project.
2. **Exportable Project Brief (PDF):** Dedicated `@media print` / `@page` multi-page document builder (`#printDocument`) triggered by **Export PDF** (`#exportPdfBtn`), including BriefReady branding, generation date, completeness score, original request, classifications, edited brief, checklist states, and prioritized client questions without leaking unrelated `localStorage` history.
3. **8 Project Templates:** Filterable template cards (`E-commerce Website`, `Portfolio Website`, `Business Website`, `Food Delivery App`, `Education Platform`, `Blog Website`, `Mobile Application`, `Landing Page`) with live preview, inline replace confirmation, and safe `activeSavedId` reset.

### Round 3 Product Experience Improvements
- **Welcome Landing Page & Navigation:** Clean SaaS landing screen (`#landingView`) with capability cards, 3-step guide, interactive sample preview card, and seamless switching to `#appWorkspace` (including automatic workspace switching when reopening a saved item from History).
- **Improved Workspace Header:** Quick bar with **Try Sample Project**, **Saved History** drawer/modal triggers with synchronized badge counts (`#historyBadge`, `#navHistoryBadge`, `#workspaceHistoryCount`), and **Open Help Assistant**.
- **Light & Dark Theme (`briefready_theme_v1`):** Persistent theme toggle (`#themeToggleBtn`) respecting OS `prefers-color-scheme` when unset, with an inline pre-paint script in `<head>` to prevent flash on reload.
- **Rule-Based Help Assistant Drawer (`#assistantDrawer`):** Persistent `? Help` panel providing `8` curated offline topics, clickable suggestions, keyword lookup, `Escape`/backdrop close, and an honest non-AI fallback when no curated match exists.
- **Contextual Learning Links:** Verified external MDN Web Docs and Wikipedia reference links (`target="_blank" rel="noopener noreferrer"`) for `Domain`, `Web Hosting`, `SEO`, `CMS`, `API`, `Payment Gateway`, `Responsive Design`, and `Database`.
- **Guest & Sign-In Experience (`#authModal`):** Full core functionality immediately in **Guest Mode** using `localStorage`, with an honest disclosure modal explaining that real cross-device account sync is unavailable because no backend/auth server is configured (zero password collection).

---

## Technologies & Architecture
- **Frontend Stack:** Pure HTML5 ([index.html](index.html)), CSS3 Custom Properties / Flexbox / Grid / `@media print` ([style.css](style.css)), and Vanilla ES6+ JavaScript ([script.js](script.js)).
- **Dependencies & Backend:** Zero frameworks, zero build step, zero npm dependencies, zero backend servers, and zero paid or AI APIs.
- **Security & State:** User-supplied text and filenames are rendered via `document.createElement()` + `textContent` rather than `innerHTML` injection. History (`briefready_saved_analyses_v1`) and theme preference (`briefready_theme_v1`) persist locally in `localStorage`.

---

## Running Locally

### Option 1: Static HTTP Server (Recommended)
```powershell
python -m http.server 8000 --bind 127.0.0.1
```
Open http://127.0.0.1:8000/ in Google Chrome or Microsoft Edge. (Serving over `http://` ensures Web Speech API, Clipboard API, and `localStorage` behave consistently.)

### Option 2: Direct Browser File
Double-click `index.html` to open it via `file://` (voice capture and modern async clipboard permissions may be restricted by browser security policies on `file://`).

---

## GitHub Pages Deployment
Because **BriefReady** is a zero-build static site, deploying to GitHub Pages only requires publishing the root static files (`index.html`, `style.css`, `script.js`, documentation, and assets):
1. Push your verified commit to the repository's configured Pages branch (typically `main`, root directory `/`).
2. In the GitHub repository **Settings → Pages**, verify **Source** is set to **Deploy from a branch** (`main` / `/(root)`).
3. Wait for the `pages-build-deployment` workflow to finish, then inspect the live site at `https://smartworkk79.github.io/BriefReady/`.

---

## Known Limitations & Honest Technical Details
- **Rule-Based English Matching Only:** Analysis relies on curated English keywords and regex patterns; unrecognized synonyms may appear as `"Needs review"` or `"Missing"`.
- **Hindi/Marathi Voice Input:** Browser Speech Recognition can transcribe Hindi (`hi-IN`) and Marathi (`mr-IN`) where supported, and the app explicitly warns users that English rule-based requirement analysis does not classify non-English text.
- **Browser API Dependency:** `SpeechRecognition` is unavailable in Firefox and several embedded webviews; print-to-PDF requires choosing **Save as PDF** in the browser print dialog.
- **Session-Only Media Previews:** Attached images/videos use `URL.createObjectURL()` for local viewing only and are neither analyzed nor saved in `localStorage` or exported PDFs.
- **Client-Only Storage & Access:** History is stored locally per browser (`localStorage`), with a curated non-AI Help Assistant and Guest Mode (no cloud accounts or authentication backend).

---

## Project Structure
```text
BriefReady/
├── .gitignore
├── index.html
├── LICENSE
├── PROJECT_HANDOVER.md
├── README.md
├── script.js
└── style.css
```

---

## License
Distributed under the MIT License. See [`LICENSE`](LICENSE) for terms. *(Note: the copyright holder field in `LICENSE` remains a clearly marked placeholder pending confirmation by Team KALAJAADU.)*
