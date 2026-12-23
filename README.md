# AgriSahayak AI

**AgriSahayak AI** is a full-stack precision agriculture, agro-meteorological intelligence, and multilingual farm advisory platform engineered for Indian farmers and agricultural extension administrators.

It integrates a tri-lingual **React 19 + Vite 8** single-page application (**English**, **Kannada / ಕನ್ನಡ**, and **Hindi / हिंदी**), an **Express 5** REST backend, Google **Gemini (`gemini-4-hydrogen` with `gemini-3.8-flash+` fallback chain)** grounded in a 20-article ICAR/university Retrieval-Augmented Generation (RAG) knowledge base, multi-model calibrated live weather (`Open-Meteo` + `MET.no` + `NOAA/AVWX` Indian airport METARs), **NASA POWER** daily agroclimatology, client-side **TensorFlow.js MobileNet v2** soil image verification, and a Python **Scikit-Learn** Growing Degree Days (GDD) crop phenology & harvest prediction engine.

---

## Table of Contents

1. [Core Design Principles](#1-core-design-principles)
2. [Key Capabilities & Modules](#2-key-capabilities--modules)
3. [Role-Based Portal Architecture](#3-role-based-portal-architecture)
4. [System Architecture & Pipelines](#4-system-architecture--pipelines)
5. [Multilingual & All-India Location Architecture](#5-multilingual--all-india-location-architecture)
6. [Tech Stack](#6-tech-stack)
7. [Project Structure](#7-project-structure)
8. [Database & Persistence Model](#8-database--persistence-model)
9. [Prerequisites, Installation & Client Handover](#9-prerequisites-installation--client-handover)
10. [Environment Variables Reference](#10-environment-variables-reference)
11. [Running & Deploying the Application](#11-running--deploying-the-application)
12. [ML Phenology & Harvest Engine](#12-ml-phenology--harvest-engine)
13. [Complete REST API Reference](#13-complete-rest-api-reference)
14. [Testing, Linting & Verification](#14-testing-linting--verification)
15. [Security Architecture & Agronomic Guardrails](#15-security-architecture--agronomic-guardrails)
16. [Operational Notes & Troubleshooting](#16-operational-notes--troubleshooting)

---

## 1. Core Design Principles

- **100% Live Operational Telemetry (No Synthetic Weather/AI Fakes):**
  - Live weather relies exclusively on real meteorological feeds (`Open-Meteo`, `MET.no`, `NOAA`, `AviationWeather.gov`). If all upstream providers fail and no recent live cache (< 30 minutes) exists, `/api/weather/current` returns HTTP `503` and the UI displays explicit unavailable states (`--`) rather than fabricated temperatures.
  - All site branding, defaults, MSP overrides, schemes, and APMC updates are loaded dynamically from `server/config.js` and `db.json` rather than locked static client strings.
- **Resilient AI Architecture (Gemini API Key + Deterministic ICAR Fallback):**
  - Uses Google's `@google/genai` SDK directly with `GEMINI_API_KEY` (no external/Ollama local daemon required).
  - If `GEMINI_API_KEY` is missing or rate-limited, AI Chat, Market Intelligence, and Crop Growth narratives transparently transition to curated ICAR agronomic & MSP reasoning engines without crashing user workflows.
- **Tri-Lingual Single-Language Strictness:**
  - Enforces clean **English (`en`)**, **Kannada (`kn`)**, or **Hindi (`hi`)** responses across UI copy, location/crop/soil catalogs, smart irrigation advisories, and AI prompts without mixed-script leakage.
- **Separation of Concerns Between Farmers & Administrators:**
  - Dedicated route guards (`ProtectedRoute` on frontend; `requireAdmin` on backend), tailored navigation shells, and role-appropriate profile/settings views.

---

## 2. Key Capabilities & Modules

### Farmer Portal Services

| Module | Route | Backend Engine | Capabilities |
| :--- | :--- | :--- | :--- |
| **Farmer Dashboard** | `/` | `weatherService.js`, `irrigationEngine.js` | Live farm/district weather card, GPS exact badge, feels-like & `0.1°C` precision display, farm profile summary, quick service navigation, and proactive irrigation alerts. |
| **Live Weather & Alerts** | `/weather` | `weatherService.js` | Multi-model NWP consensus (`ECMWF IFS`, `Open-Meteo best_match`, `DWD ICON`, `MET.no`) calibrated with 36 Indian airport METAR stations using elevation lapse-rate & diurnal trend correction, hourly (24h) & 7-day forecasts, plus agro-weather alerts. |
| **Crop Recommendation** | `/crop-recommendation` | `crops.js`, `soilEngine.js`, `weatherService.js` | Scores Indian crops using soil type, pH, N-P-K levels, season (`Kharif`/`Rabi`/`Zaid`), irrigation availability, and live district weather telemetry with suitability explanations. |
| **AI Growth Stage & Harvest Prediction** | `/crop-growth-prediction` (alias `/growth-stage`) | `growthStageService.js`, `nasaPowerService.js`, `predict_growth_stage.py` | Hybrid thermal-time (capped GDD) + Python Random Forest ensemble across 11 crops, DAS/DAT age clocks, NASA POWER daily climatology + forecast integration, daily GDD audit log, field observation confirmation, and AI/ICAR narrative. |
| **Soil Test & Health Card** | `/soil-test` | `soilEngine.js`, `soilCriticalAdvisor.js` | Evaluates laboratory/kit N, P2O5, K2O (kg/ha), pH, EC salinity, Organic Carbon, and moisture; generates a 0–100 Soil Health Index, gypsum/lime amendments, and suitability across 24 crops. |
| **Soil Camera Assistant** | `/soil-camera` | `soilImageClassifier.js` + `soilImageValidator.js` | Live camera/file upload verified client-side with TensorFlow.js MobileNet v2 + YCbCr skin/foliage/tile/blur pixel heuristics, then validated server-side via magic-bytes, dimensions, and bitmap sanity checks. |
| **Smart Irrigation Advisory** | `/irrigation` | `irrigationEngine.js`, `weatherService.js` | FAO-56 inspired daily water requirement (`Litres/day`) across 19 crop `Kc` profiles and 6 soil water-retention classes, 5 HP pump runtime calculation, rain-delay / heat-hour / saturated-soil safeguards, and modal/audio alerts. |
| **District APMC Market Prices** | `/market-prices` | `marketEngine.js`, `geminiService.js` | Typo-tolerant tri-lingual crop search, Cards/Table layouts, 30-day price trends, forecasts, CACP MSP/FRP comparisons, optional live `data.gov.in` Agmarknet feeds (`DATA_GOV_API_KEY`) or transparent APMC Baseline labeling, plus AI Sell-vs-Hold strategy. |
| **Government Schemes** | `/schemes` | `schemes.js`, `seedData.js` | Searchable, category-filtered catalog (PM-KISAN, PMFBY, PMKSY, KCC, Soil Health Card, e-NAM, etc.) with EN/KN/HI benefits, eligibility criteria, required documents, and official portals. |
| **AI Agricultural Assistant** | `/ai-assistant` | `aiService.js`, `ragService.js`, `agronomyDiagnosisService.js`, `geminiService.js` | Context-aware multi-turn chat injecting live weather, farmer location/crop/soil, 20-article ICAR RAG snippets, pest/disease diagnosis, banned-pesticide checks, and crop/soil image attachments (`JPEG`/`PNG`/`WebP`). |
| **Universal Voice Assistant** | `/voice-assistant` | `voiceRecorder.js`, `speechUtils.js`, `/api/ai/transcribe`, `/api/ai/speak` | Hands-free voice Q&A in `en-IN`, `kn-IN`, and `hi-IN`. Uses Web Speech API where available, automatically captures microphone audio via `MediaRecorder` + Gemini multimodal transcription (`/api/ai/transcribe`) on Edge/Brave/Firefox/offline-speech browsers, and falls back to server `audio/mpeg` TTS (`/api/ai/speak`) when OS voice packs are absent. |
| **Farmer Profile & Settings** | `/profile`, `/settings` | `auth.js`, `useLocationCascade.js` | Cascading all-India location editor (`State -> District -> Taluk -> Village`), primary crop/soil/land size defaults, GPS detection trigger, and persistent `en`/`kn`/`hi` language selection. |

### Admin Console Modules

- **Admin Overview (`/admin`):** Live counts (registered farmers, active schemes, tracked crops, APMC records), system health indicators, live `/api/ai/status` Gemini telemetry, and section quick-launch cards.
- **Farmer Directory (`/admin/farmers`):** Searchable farmer account table (excluding admin accounts) with account removal (`DELETE /api/admin/farmers/:id`).
- **Schemes Manager (`/admin/schemes`):** Create tri-lingual schemes, pause/activate visibility, and remove outdated programs (`POST/PUT/DELETE /api/schemes`).
- **APMC Mandi & MSP Overrides (`/admin/mandi`):** Publish or upsert district APMC commodity prices (`POST /api/market/update`) and override CACP MSP/FRP benchmarks (`PUT /api/config/msp`).
- **Site Configuration (`/admin/config`):** Update branding (`appName`, `appSubtitle`, `tagline`), Kisan Call Centre helpline fields, official portal link, and default state/district/crop/soil/land size (`PUT /api/config`).
- **Admin Profile & Settings (`/admin/profile`, `/admin/settings`):** Administrator jurisdiction/contact maintenance and console language preferences.
- **One-Time First-Run Bootstrap:** If zero `admin` accounts exist in `db.json`, `/login` opens an initial admin creation form (`POST /api/auth/setup-admin`), permanently locked after creation.

---

## 3. Role-Based Portal Architecture

- **Authentication:** `JWT` (`HS256`) stored alongside cached profile metadata in `AuthContext`; passwords hashed with `bcryptjs` (`10` salt rounds).
- **Client Routing (`src/App.jsx` + `ProtectedRoute.jsx`):**
  - Public routes: `/login`, `/register`.
  - `farmerOnly` routes: `/`, `/weather`, `/crop-recommendation`, `/crop-growth-prediction`, `/growth-stage`, `/soil-test`, `/soil-camera`, `/irrigation`, `/market-prices`, `/schemes`, `/ai-assistant`, `/voice-assistant`, `/profile`, `/settings`. Admin tokens are redirected to `/admin`.
  - `adminOnly` routes: `/admin`, `/admin/farmers`, `/admin/schemes`, `/admin/mandi`, `/admin/config`, `/admin/profile`, `/admin/settings`. Farmer tokens are redirected to `/`.
- **API Enforcement:** Protected endpoints validate `Authorization: Bearer <token>` via `authenticateToken`; administrative mutations additionally require `role === 'admin'` via `requireAdmin` (HTTP `403` otherwise).

---

## 4. System Architecture & Pipelines

### Full-Stack Architecture

```mermaid
flowchart TD
    UI["React 19 + Vite 8 SPA (src/)"] -->|"HTTP /api/* (Vite Dev Proxy -> :5000)"| API["Express 5 API Server (server/index.js)"]
    UI -->|"In-Browser CV"| TF["TensorFlow.js + MobileNet v2 + Pixel Heuristics"]
    UI -->|"Voice UX"| Voice["Web Speech API / MediaRecorder + MP3 Audio"]

    API -->|"Security & Auth"| Sec["CORS · CSP · 3 Rate Limiters · HS256 JWT"]
    Sec --> Routes["12 Route Modules (server/routes/)"]

    Routes -->|"Persistence"| DB["Atomic JSON DB (db.json) & seedData.js"]
    Routes -->|"LLM + RAG"| Gemini["Gemini Engine + 20-Article ICAR KB + Agronomy Engine"]
    Routes -->|"Phenology IPC"| PyML["Python scikit-learn 1.8.0 Ensemble (--stdin)"]
    Routes -->|"External Telemetry"| Ext["Open-Meteo · MET.no · NOAA/AVWX METAR · NASA POWER · data.gov.in"]
```

### Live Weather Calibration Pipeline (`server/services/weatherService.js`)

```mermaid
flowchart LR
    Loc["GPS Lat/Lon or District/Taluk/Village"] --> Geo["District Lookup / Open-Meteo Geocoding"]
    Geo --> Models["Parallel Fetch: ECMWF IFS + best_match + DWD ICON + MET.no"]
    Geo --> Metar["Nearest Fresh METAR (36 Indian ICAOs via NOAA + AVWX, <= 65m)"]
    Models --> Consensus["Median-Anchored Outlier Consensus (robustModelConsensus)"]
    Metar --> Diurnal["Elevation Lapse (6.5 C / 1000m) + Hourly Diurnal Progression Shift"]
    Consensus --> Blend["Tarmac-Guarded Bias Calibration (calibrateWithMetar)"]
    Diurnal --> Blend
    Blend --> Out["Live Temperature, Exact 0.1 C, Hourly/7-Day Forecast & Alerts"]
```

### AI & Voice Resilience Pipeline (`server/services/geminiService.js`, `aiService.js`)

```mermaid
flowchart LR
    Query["Farmer Question / Voice Audio / Crop Image"] --> Check{"GEMINI_API_KEY Present?"}
    Check -->|"Yes"| ModelChain["Primary: gemini-4-hydrogen -> 3.8+ Fallback Chain"]
    ModelChain -->|"Success"| Reply["Grounded Gemini Response (EN / KN / HI)"]
    ModelChain -->|"429 / 503 / 401 / Timeout"| ICAR["Verified ICAR RAG & Agronomy Engine"]
    Check -->|"No (NO_KEY)"| ICAR
    Reply -->|"TTS Playback"| Speak["Browser SpeechSynthesis -> /api/ai/speak MP3"]
    ICAR -->|"TTS Playback"| Speak
```

---

## 5. Multilingual & All-India Location Architecture

- **Languages Supported:** English (`en`), Kannada (`kn` / `kn-IN`), Hindi (`hi` / `hi-IN`).
- **Translation Coverage:** `18` top-level namespaces across [`src/i18n/en.json`](src/i18n/en.json), [`src/i18n/kn.json`](src/i18n/kn.json), and [`src/i18n/hi.json`](src/i18n/hi.json) managed by [`src/i18n/I18nContext.jsx`](src/i18n/I18nContext.jsx) and [`src/utils/bilingual.js`](src/utils/bilingual.js).
- **Non-Latin RAG Normalization:** [`server/services/ragService.js`](server/services/ragService.js) includes suffix-aware Kannada and Hindi tokenization (e.g., matching inflected forms like `ಕಬ್ಬಿಗೆ` -> `ಕಬ್ಬು` / sugarcane) alongside English agronomic synonyms.
- **All-India Geographic Hierarchy:** [`server/data/indiaLocations.json`](server/data/indiaLocations.json) (and its lazy-loaded frontend bundle `centralizedLocations.js`) covers **36 States/UTs**, **786 Districts**, **4,952 Taluks/Blocks**, and **19,788 Villages**, paired with [`src/hooks/useLocationCascade.js`](src/hooks/useLocationCascade.js) and `/api/locations/*`.

---

## 6. Tech Stack

| Layer | Technologies & Versions |
| :--- | :--- |
| **Frontend Core** | React `19.2.8`, React Router DOM `7.18.4`, Vite `8.3.0`, Lucide React `1.49.0` |
| **Client Computer Vision** | `@tensorflow/tfjs` `4.22.0`, `@tensorflow-models/mobilenet` `2.1.1`, custom YCbCr + Laplacian pixel heuristics |
| **Backend Runtime** | Node.js ESM (`v20+`), Express `5.2.1`, CORS `2.8.6`, `dotenv` `18.0.5` |
| **Auth & Security** | `jsonwebtoken` `9.0.3` (`HS256`), `bcryptjs` `3.0.3` |
| **Generative AI** | `@google/genai` `2.32.0` targeting `gemini-4-hydrogen` (with `gemini-3.8-flash` / `gemini-flash-lite-latest` fallback chain) |
| **ML Phenology (Python)** | `scikit-learn >= 1.5.0` (trained with `1.8.0`), `numpy >= 1.26.0`, `pandas >= 2.1.0`, `joblib >= 1.3.0` |
| **External Data Sources** | Open-Meteo Forecast/Archive/Geocoding, MET.no Locationforecast 2.0, NOAA NWS METAR, AviationWeather.gov, NASA POWER Agroclimatology, Data.gov.in Agmarknet |
| **Tooling & QA** | `oxlint` `1.81.0`, `concurrently` `10.0.5`, Vite Rolldown manual chunking |

---

## 7. Project Structure

```text
AgriSahayak proj/
├── index.html                           # Vite root HTML entry
├── package.json                         # NPM scripts & dependencies
├── vite.config.js                       # Vite dev proxy (/api -> :5000) & manual chunk splits
├── .env.example                         # Environment template (copy to .env)
├── .oxlintrc.json                       # Oxlint configuration
├── public/
│   └── favicon.svg
├── src/
│   ├── main.jsx                         # React root mount
│   ├── App.jsx                          # Code-split routes, ErrorBoundary, AuthLayout & LayoutRoute
│   ├── index.css                        # Global theme design tokens & responsive layout CSS
│   ├── components/
│   │   ├── AlertBanner.jsx              # Weather/soil/irrigation critical banner
│   │   ├── DashboardHeader.jsx          # Top bar with notifications, language toggle & user menu
│   │   ├── DashboardLayout.jsx          # Responsive Sidebar + Header + Footer shell
│   │   ├── Footer.jsx                   # Dynamic helpline, ministry badge & quick language toggle
│   │   ├── IrrigationAlertModal.jsx     # Interactive modal for urgent irrigation alerts
│   │   ├── LanguageSelector.jsx         # Single-language switcher (English / ಕನ್ನಡ / हिंदी)
│   │   ├── NotificationBell.jsx         # Notification popover & unread triggers
│   │   ├── ProtectedRoute.jsx           # JWT auth gate + adminOnly / farmerOnly redirects
│   │   ├── SearchableSelect.jsx         # Accessible tri-lingual dropdown filter
│   │   └── Sidebar.jsx                  # Role-split Farmer Services & Admin Console menus
│   ├── context/
│   │   ├── AppConfigContext.jsx         # Live /api/config/public & /reference + GPS auto-resolution
│   │   ├── AuthContext.jsx              # Auth state, token hydration, profile updates & language sync
│   │   └── NotificationsContext.jsx     # Cross-module alert history & chime triggers
│   ├── data/
│   │   ├── centralizedCrops.js          # 24 canonical crops & tri-lingual alias matcher
│   │   ├── centralizedLocations.js      # Lazy-loaded all-India hierarchy (19,788 villages)
│   │   ├── centralizedSoils.js          # 8 ICAR soil classifications (EN/KN/HI)
│   │   ├── locations.js                 # Soil/irrigation options & regional helpers
│   │   └── stateDistrictIndex.js        # Chunked State/District coordinate lookup
│   ├── hooks/
│   │   └── useLocationCascade.js        # Cascading State -> District -> Taluk -> Village state hook
│   ├── i18n/
│   │   ├── I18nContext.jsx              # Strict single-language provider
│   │   ├── en.json                      # English translations (18 namespaces)
│   │   ├── kn.json                      # Kannada translations (18 namespaces)
│   │   └── hi.json                      # Hindi translations (18 namespaces)
│   ├── pages/
│   │   ├── AdminDashboardPage.jsx       # Admin Console overview, farmers, schemes, mandi & config
│   │   ├── AIAssistantPage.jsx          # Multi-turn RAG/Gemini chat + voice + image diagnostics
│   │   ├── CropGrowthPredictionPage.jsx # Hybrid GDD + Random Forest growth & harvest tracker
│   │   ├── CropRecommendationPage.jsx   # Soil & weather crop suitability ranker
│   │   ├── Dashboard.jsx                # Farmer overview home & live telemetry snapshot
│   │   ├── IrrigationPage.jsx           # FAO-56 irrigation calculator & 5 HP pump runtime tool
│   │   ├── Login.jsx                    # Farmer/Admin login + one-time Admin bootstrap
│   │   ├── MarketPricesPage.jsx         # APMC rates, trends, forecasts, MSP & AI Sell/Hold advisor
│   │   ├── ProfilePage.jsx              # Role-aware Farmer farm details / Admin jurisdiction page
│   │   ├── Register.jsx                 # Farmer onboarding form
│   │   ├── SchemesPage.jsx              # Tri-lingual government schemes directory
│   │   ├── SettingsPage.jsx             # Notification, voice & language preferences
│   │   ├── SoilCameraPage.jsx           # MobileNet v2 + heuristic CV soil scanner
│   │   ├── SoilTestPage.jsx             # Soil Health Card scoring & amendment generator
│   │   ├── VoiceAssistantPage.jsx       # Hands-free speech + MediaRecorder + MP3 playback assistant
│   │   └── WeatherPage.jsx              # Live weather, 24h hourly & 7-day forecast + alerts
│   └── utils/
│       ├── alertSound.js                # Web Audio alert chimes
│       ├── apiClient.js                 # Centralized API fetch wrapper (VITE_API_BASE_URL aware)
│       ├── bilingual.js                 # Language formatting & normalization helpers
│       ├── cropNutrientAdvisor.js       # Growth-stage NPK advisory helper
│       ├── irrigationAlertAdvisor.js    # Irrigation threshold warning evaluator
│       ├── soilCalculations.js          # Client soil index & nutrient helpers
│       ├── soilCriticalAlertAdvisor.js  # Acidic/alkaline/saline Soil Health Card alerts
│       ├── soilImageClassifier.js       # Client MobileNet v2 + YCbCr/blur/tile soil validator
│       ├── speechUtils.js               # Multilingual SpeechSynthesis + /api/ai/speak MP3 failover
│       └── voiceRecorder.js             # Universal MediaRecorder + trailing-silence detector
├── server/
│   ├── index.js                         # Express 5 entry, CSP/security headers, rate limiters & SPA serve
│   ├── config.js                        # Typed env config, IST date/season helpers & live DB MSP/config overrides
│   ├── db.js                            # In-memory JSON DB with atomic write-rename & transactions
│   ├── seedData.js                      # First-run seed loader (schemes, APMC records, demo users, optional admin)
│   ├── data/
│   │   ├── db.json                      # Persistent runtime datastore (gitignored)
│   │   ├── indiaLocations.json          # 36 States/UTs, 786 Districts, 4,952 Taluks, 19,788 Villages
│   │   └── cache/nasa_power/            # 24h NASA POWER JSON disk cache
│   ├── ml/
│   │   ├── phenology_data.py            # Phenology schedules & crop thermal-time thresholds
│   │   ├── phenology_extra.py           # Extended crop phenology definitions
│   │   ├── predict_growth_stage.py      # Inference script called over stdin/stdout IPC
│   │   ├── train_growth_model.py        # Random Forest training & evaluation script
│   │   ├── requirements.txt             # Python package specifications
│   │   └── models/                      # Pre-trained .joblib ensemble + model_metrics.json
│   ├── routes/
│   │   ├── admin.js                     # Admin telemetry & farmer management
│   │   ├── ai.js                        # AI status, suggestions, history, chat, transcribe & speak
│   │   ├── auth.js                      # Registration, login, first-run admin setup & profile
│   │   ├── config.js                    # Public config, reference catalogs, site config & MSP updates
│   │   ├── crops.js                     # Live-weather-enriched crop suitability recommendations
│   │   ├── growthStageRoutes.js         # Growth prediction, crop metadata, model info & field confirmation
│   │   ├── irrigation.js                # FAO-56 irrigation calculator & log persistence
│   │   ├── locations.js                 # All-India hierarchy queries & GPS coordinate resolution
│   │   ├── market.js                    # APMC prices, trends, forecast, MSP & Gemini/engine selling advisor
│   │   ├── schemes.js                   # Tri-lingual schemes CRUD
│   │   ├── soil.js                      # Soil Health Card analysis & server Soil Camera validator
│   │   └── weather.js                   # Live calibrated weather endpoint
│   └── services/
│       ├── agriculturalKnowledgeBase.js # 20 curated ICAR / university agronomic articles
│       ├── agronomyDiagnosisService.js  # Rule-based diagnosis, dosage & banned-chemical guardrails
│       ├── aiService.js                 # Prompt orchestration, RAG injection & ICAR fallback builder
│       ├── geminiService.js             # @google/genai client, model fallback chain & multimodal audio/vision
│       ├── growthStageService.js        # GDD computation, NASA POWER merge, Python IPC & AI explanation
│       ├── irrigationEngine.js          # FAO-56 Kc water demand & rain/heat/saturation decision logic
│       ├── marketEngine.js              # Agmarknet API integration, fuzzy search & MSP trend analytics
│       ├── nasaPowerService.js          # NASA POWER daily climatology fetcher & disk LRU pruner
│       ├── ragService.js                # Tri-lingual keyword + suffix-stemming RAG retriever
│       ├── soilCriticalAdvisor.js       # Critical pH/EC/NPK threshold detector
│       ├── soilEngine.js                # 8-soil Health Index calculator & 24-crop matcher
│       ├── soilImageValidator.js        # Magic-byte, dimension & PNG pixel validation
│       └── weatherService.js            # 4-model NWP consensus + 36-airport METAR calibration + MET.no backup
└── scripts/
    ├── testAll20FarmingQuestions.js     # 20 EN/KN farming query + scope guardrail integration test
    ├── testIrrigationEngine.mjs         # FAO-56 irrigation logic unit test
    ├── testPixelClassifier.js           # Computer-vision pixel classification unit test
    ├── testRagRetrieval.mjs             # RAG retrieval accuracy verification
    ├── testSoilImageClassifier.js       # Soil vs non-soil rejection verification
    ├── testSuite.js                     # Full-stack API E2E suite
    ├── test_soil_matrix.js              # 14-case balanced soil vs non-soil CV matrix
    ├── verifyAll10Modules.mjs           # End-to-end 9-check system smoke suite
    └── verifyLanguageSupport.js         # Single-language compliance audit (EN/KN/HI)
```

---

## 8. Database & Persistence Model

Data persistence is handled by [`server/db.js`](server/db.js) over an in-memory cached JSON store (`server/data/db.json` by default, or `process.env.DB_FILE` if overridden):

- **Atomic Writes & Corruption Protection:** Writes serialize JSON into a temporary PID/random-suffixed file and atomically rename over `db.json` (`saveDB`), backing up malformed JSON files before reinitializing.
- **Batched Transactions:** Multi-step operations use `db.transaction()` so state writes flush once cleanly on exit.
- **11 Collections:**
  `users`, `siteConfig`, `mspRates`, `soilTests`, `soilImageAssessments`, `irrigationLogs`, `marketPrices`, `governmentSchemes`, `aiConversations`, `cropGrowthPredictions`, and `systemLogs`.

---

## 9. Prerequisites, Installation & Client Handover

### System Prerequisites
- **Node.js** `v20+` (ESM + `--watch-path` support) and **npm**
- **Python** `3.10+` with `pip` (required by the ML Crop Growth Stage module)

### Installation
1. **Install Node.js dependencies:**
   ```bash
   npm install
   ```
2. **Install Python ML dependencies:**
   ```bash
   pip install -r server/ml/requirements.txt
   ```
   *(If Python resides in a virtualenv, configure `PYTHON_EXECUTABLE` in `.env`.)*
3. **Create `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```

### Client Handover & Onboarding Checklist
1. **Add Client Gemini API Key:** Open `.env` and set `GEMINI_API_KEY=<client-google-ai-studio-key>` (starts with `AIza...` from Google AI Studio). No developer API key is stored in the codebase.
2. **Production `JWT_SECRET`:** Before deploying with `NODE_ENV=production`, generate a strong random 64-character hex string for `JWT_SECRET` in `.env` (startup fails fast in production if `JWT_SECRET` is empty or weak).
3. **Optional Live Mandi Feed Key:** Set `DATA_GOV_API_KEY` in `.env` to merge live official Agmarknet/data.gov.in arrivals dynamically alongside district APMC records.
4. **Reset or Inspect Seeded Data (`server/data/db.json`):**
   - `server/seedData.js` populates initial government schemes, district APMC records, and demo users on an empty database (`db.json` is gitignored).
   - For a clean production database without existing farmer test chats/logs, delete `server/data/db.json` (or point `DB_FILE` to a fresh path) and restart the backend; use `/login` to complete the one-time initial Admin setup if `INITIAL_ADMIN_*` variables are blank.

---

## 10. Environment Variables Reference

All runtime environment options are documented in [`.env.example`](.env.example), [`server/config.js`](server/config.js), and [`vite.config.js`](vite.config.js):

| Variable | Default / Example | Purpose |
| :--- | :--- | :--- |
| `PORT` | `5000` | Express API listening port |
| `NODE_ENV` | `development` | `development` or `production` (enforces strict `JWT_SECRET`, CORS & HSTS) |
| `TRUST_PROXY` | *(empty)* | Express `trust proxy` configuration behind Nginx / Render / Cloudflare |
| `JWT_SECRET` | *(required in prod)* | HMAC-SHA256 JWT signing secret |
| `JWT_EXPIRES_IN` | `7d` | JWT session lifetime |
| `DB_FILE` | `server/data/db.json` | Optional custom path for the JSON database file |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins |
| `JSON_BODY_LIMIT` | `2mb` | Global JSON body size limit |
| `IMAGE_BODY_LIMIT` | `12mb` | Upload limit for camera, chat image & voice audio endpoints |
| `GLOBAL_RATE_WINDOW_MS` / `GLOBAL_RATE_LIMIT_MAX` | `900000` / `600` | Global `/api/*` rate-limiter window & cap |
| `AUTH_RATE_WINDOW_MS` / `AUTH_RATE_LIMIT_MAX` | `900000` / `40` | Auth route brute-force limiter window & cap |
| `AI_RATE_WINDOW_MS` / `AI_RATE_LIMIT_MAX` | `900000` / `120` | Heavy AI/Weather/ML/Market endpoint limiter window & cap |
| `INITIAL_ADMIN_NAME` / `EMAIL` / `MOBILE` / `PASSWORD` | *(empty)* | Optional first-run admin bootstrap (if omitted and 0 admins exist, `/login` opens first-run Setup UI) |
| `SETUP_ADMIN_TOKEN` | *(empty)* | Optional one-time token required by `/api/auth/setup-admin` in production |
| `GEMINI_API_KEY` | *(empty)* | Google AI Studio (`AIza...`) or compatible key (`GEMINI_USE_VERTEXAI` optional) |
| `GEMINI_MODEL` | `gemini-4-hydrogen` | Primary Gemini model ID (`gemini-3.8-flash+` fallback chain configured) |
| `OPEN_METEO_API_URL` / `ARCHIVE_URL` / `GEOCODING_URL` | Open-Meteo endpoints | Weather forecast, historical archive, and location geocoding URLs |
| `NASA_POWER_API_URL` | NASA POWER URL | Daily historical T2M/precipitation/RH/solar agroclimatology endpoint |
| `DATA_GOV_API_KEY` | *(empty)* | Optional `data.gov.in` API key for live Agmarknet market arrivals |
| `DATA_GOV_API_URL` / `DATA_GOV_MARKET_RESOURCE_ID` | `https://api.data.gov.in/resource` / `9ef84268-...` | Agmarknet API origin & resource ID |
| `PYTHON_EXECUTABLE` | *(auto `python`/`python3`)* | Custom Python interpreter path for `growthStageService.js` |
| `VITE_API_TARGET` / `VITE_API_BASE_URL` / `VITE_PORT` | `http://localhost:5000` / *(empty)* / `5173` | Vite dev server proxy target, custom production API origin & Vite dev port |

---

## 11. Running & Deploying the Application

### Development Mode (Concurrent Vite + Express Watcher)
```bash
npm run dev
```
- **Frontend UI:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (all `/api/*` requests are proxied by Vite automatically)

### Production Build & Single-Server Start
```bash
npm run build
NODE_ENV=production npm start
```
When `dist/index.html` exists, [`server/index.js`](server/index.js) serves both the compiled SPA bundle and all `/api/*` endpoints from the configured `PORT`.

---

## 12. ML Phenology & Harvest Engine

Located under `server/ml/`, Crop Growth Prediction pairs biological Growing Degree Days (`GDD = clamp(Tavg, Tmin_cap, Tmax_cap) - Tbase`) with three pre-trained Random Forest models serialized via `joblib`:

- **Model Metrics (`server/ml/models/model_metrics.json`):**
  - **Ensemble:** `AgriSahayak GDD-Phenology Random Forest Ensemble` (`scikit-learn 1.8.0`)
  - **Training Benchmark:** `ICAR-AICRP on Agrometeorology Multi-Site Historical Phenology Benchmarks` (Belagavi, Dharwad, Mandya, Ludhiana, Anand, Coimbatore)
  - **Dataset Size:** `120,367` training samples / `28,709` test samples
  - **Validation Scores:** **97.82%** stage classification accuracy (`0.9781` F1), **2.31 days** next-stage transition MAE, **1.73 days** harvest date MAE
  - **Supported Crops (11):** `rice`, `wheat`, `tomato`, `sugarcane`, `maize`, `cotton`, `soybean`, `groundnut`, `tur_dal`, `chilli`, `chickpea`
  - **Feature Vector & Importances (8):**
    `cum_gdd` (`0.3217`), `das` (`0.2057`), `crop_idx` (`0.1492`), `variety_duration_days` (`0.1300`), `cum_rainfall` (`0.0752`), `gdd_rate` (`0.0554`), `mean_temp` (`0.0446`), `mean_rh` (`0.0182`)

To retrain all `.joblib` artifacts and regenerate `model_metrics.json`:
```bash
python server/ml/train_growth_model.py
```

---

## 13. Complete REST API Reference

| Router | Prefix | Endpoints & Methods | Access | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| Health | `/api/health` | `GET /` | Public | Server online check, version, active LLM name & timestamp |
| Auth | `/api/auth` | `GET /setup-status`, `POST /setup-admin`, `POST /register`, `POST /login`, `GET /profile`, `PUT /profile` | Public / JWT (`profile`) | Registration, login, first-run admin bootstrap, and profile updates |
| Config | `/api/config` | `GET /public`, `GET /reference`, `PUT /`, `PUT /msp` | Public (`GET`), Admin (`PUT`) | Site branding, defaults, crop/soil/MSP reference catalogs & live overrides |
| Locations | `/api/locations` | `GET /states`, `GET /districts`, `GET /taluks`, `GET /villages`, `GET /resolve`, `GET /search`, `GET /hierarchy` | Public | Cascading 36-State/786-District/4,952-Taluk/19,788-Village lookup & GPS reverse-mapping |
| Weather | `/api/weather` | `GET /current` | Public | Live calibrated weather (`district`/`state`/`taluk`/`village` or `lat`/`lon`, `refresh=1`), forecasts & alerts (`503` on upstream outage) |
| Crops | `/api/crops` | `POST /recommend` | Public | Soil/NPK/pH/season/weather crop suitability scoring |
| Growth | `/api/growth` | `GET /crops`, `GET /model-info`, `POST /predict`, `GET /history`, `POST /feedback` | Public / Optional JWT | ML phenology prediction, saved prediction history & field stage confirmation |
| Soil | `/api/soil` | `GET /latest`, `GET /history`, `POST /analyze`, `POST /camera-analyze` | Optional JWT (`latest`/`history` empty if guest) | Soil Health Card index/amendments & server Soil Camera binary validation |
| Irrigation | `/api/irrigation` | `POST /calculate` | Optional JWT | FAO-56 daily Litres/day calculation, 5 HP pump hours & weather delay logic |
| Market | `/api/market` | `GET /prices`, `GET /trend`, `GET /forecast`, `POST /recommendations`, `GET /markets`, `GET /commodities`, `POST /update`, `POST /ai-advisor` | Public (`POST /update` Admin-only) | APMC rates, fuzzy search, 30d trends, forecasts, MSP benchmarks & AI Sell/Hold advisor |
| Schemes | `/api/schemes` | `GET /`, `POST /`, `PUT /:id`, `DELETE /:id` | Public `GET`, Admin mutations | Tri-lingual government schemes management |
| AI & Voice | `/api/ai` | `GET /status`, `GET /suggestions`, `GET /history`, `DELETE /history`, `POST /chat`, `POST /transcribe`, `POST /speak` | Public / Optional JWT | Gemini/RAG status, chip suggestions, chat history, multimodal chat, voice STT (`transcribe`) & `audio/mpeg` TTS (`speak`) |
| Admin | `/api/admin` | `GET /stats`, `GET /farmers`, `DELETE /farmers/:id` | Admin (`requireAdmin`) | System KPIs, health checks & farmer directory management |

---

## 14. Testing, Linting & Verification

### Static Lint & Production Bundle
```bash
npm run lint
npm run build
```

### Verification Scripts (`scripts/`)
*(Ensure the server is running via `npm run dev` or `npm start` for HTTP integration scripts.)*

| Script Command | Coverage |
| :--- | :--- |
| `node scripts/verifyAll10Modules.mjs` | End-to-end API smoke test across Weather, Crops, Soil Test, Soil Camera, Irrigation, Market, Schemes, AI Status & Voice/Chat bridge |
| `node scripts/testSuite.js` | Comprehensive API E2E suite (auth, weather, crops, soil, camera, irrigation, market, schemes, multi-turn AI, and admin checks via `TEST_ADMIN_LOGIN` / `TEST_ADMIN_PASSWORD`) |
| `node scripts/verifyLanguageSupport.js` | Audits `en.json`, `kn.json`, `hi.json` key parity, pure script separation, DB language tags & single-language prompts |
| `node scripts/testIrrigationEngine.mjs` | Unit tests for FAO-56 water calculations, heavy-rain delays, saturated soil & extreme heat timing |
| `node scripts/testRagRetrieval.mjs` | ICAR RAG retrieval & non-Latin query matching checks |
| `node scripts/testAll20FarmingQuestions.js` | 20 English & Kannada agronomic questions + non-farming guardrail validation |
| `node scripts/testSoilImageClassifier.js` | Soil vs tile, skin, foliage, screenshot & blur rejection checks |
| `node scripts/testPixelClassifier.js` | Pixel spectrum & texture analyzer unit tests |
| `node scripts/test_soil_matrix.js` | 14-case balanced Soil vs Non-Soil CV evaluation matrix |

---

## 15. Security Architecture & Agronomic Guardrails

- **HTTP Hardening (`server/index.js`):** Disables `X-Powered-By`, sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, strict Content Security Policy (whitelisting `self`, Open-Meteo, and NASA POWER), plus `Strict-Transport-Security` in production.
- **Rate Limiting & Payload Caps:** Sliding-window rate limiters for global `/api` traffic, `/api/auth/*`, and heavy AI/ML/weather endpoints, paired with `2mb` JSON vs `12mb` media upload parsers.
- **Auth & Prototype Guardrails:** `bcryptjs` password hashing (`10` salt rounds), strict `HS256` JWT validation, admin token isolation, and `__proto__`/`constructor`/`prototype` filtering in dynamic configuration updates.
- **Banned Pesticide Safeguard:** All AI system prompts and deterministic diagnosis rules explicitly prohibit recommending **Streptocycline** (banned for agricultural use in India since February 2024).

---

## 16. Operational Notes & Troubleshooting

- **AI Status Shows `NO_KEY` or `INVALID_API_KEY`:**
  - Verify `GEMINI_API_KEY` is populated in `.env` with an active Google AI Studio (`AIza...`) key and restart the server (`npm run dev` or `npm start`).
  - `/api/ai/status` exposes the non-sensitive `diagnosticHint`. Even without an API key, Chat & Growth Predictions continue operating via the curated ICAR RAG & deterministic engines (only multimodal voice transcription `/api/ai/transcribe` requires Gemini).
- **APMC Market Prices Show "APMC BASELINE" Banner:**
  - Live Agmarknet arrivals require `DATA_GOV_API_KEY` in `.env`. Without it, `MarketPricesPage` transparently badges rates as APMC baseline benchmarks alongside any admin-published updates.
- **Voice Assistant Behavior Across Browsers (Kannada / Hindi / English):**
  - If `webkitSpeechRecognition` reports a network/language failure or is unavailable (e.g., Edge, Brave, Firefox), the UI automatically transitions to microphone capture (`MediaRecorder` -> `/api/ai/transcribe`), and audio playback uses `/api/ai/speak` (`audio/mpeg`) whenever local OS speech voices are missing.
- **Weather Shows Unavailable (`503`) or No Airport Station Code:**
  - `observationStation` shows the nearest METAR station only when a valid Indian airport observation within `48 km`, `<= 160 m` elevation difference, and `<= 65 min` freshness is available; otherwise the 4-model NWP consensus runs independently. HTTP `503` indicates all live upstream meteorological providers failed simultaneously.
- **Startup Proxy Notice (`ECONNREFUSED` in Vite):**
  - During `npm run dev`, Vite starts slightly faster than Express or while `node --watch` reloads; `AppConfigContext` automatically retries `/api/config/public` and `/api/config/reference`.
