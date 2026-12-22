# ResearchFlow — MERN + Python AI

A full-stack multi-agent AI research workspace built with a **React (Vite)** frontend, a **Node.js + Express + MongoDB (MVC)** backend, and a **Python + LangChain** AI service powered by **Groq** and **Tavily**.

Users sign in, enter a research topic, and watch a 4-stage AI pipeline search the web, scrape a primary source, draft a structured report, and evaluate it with a critic review. Live stage updates stream over Server-Sent Events (SSE) while the Express API persists users and reports in MongoDB and invokes the unchanged Python agents (`agents.py`, `tools.py`, `pipeline.py`).

---

## Tech Stack

| Layer | Technologies | Port |
| --- | --- | --- |
| **Frontend** | React 18, Vite 6, `react-markdown`, `remark-gfm`, custom CSS | `5173` |
| **Backend (MVC)** | Node.js, Express 4, Mongoose 8, MongoDB, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv` | `5000` |
| **AI Service** | Python 3.13+, LangChain (`langchain-groq`), Tavily (`tavily-python`), BeautifulSoup4, Flask (optional HTTP mode) | CLI bridge (or `8000` HTTP) |

---

## Key Features

- **Authentication (No OTP):** Account registration (Full Name, Email, Phone Number, Password, Confirm Password), email/password login, `bcryptjs` password hashing, JWT token signing, Remember Me (`localStorage` / `sessionStorage`), and dark layered auth screens matching the app palette.
- **4-Stage AI Research Pipeline** (original `agents.py`, `tools.py`, `pipeline.py` kept unchanged):
  1. **Search Agent:** Queries Tavily (`web_search`) for recent, reliable sources with titles, URLs, and snippets.
  2. **Reader Agent:** Picks the most relevant direct URL and scrapes page text (`scrape_url`) with a Tavily extract fallback.
  3. **Writer Chain:** Synthesizes search results and scraped content into a structured Markdown report.
  4. **Critic Chain:** Strictly reviews the report, assigns a score (`X/10`), and lists strengths and areas for improvement.
- **Live Progress Streaming (SSE):** Real-time stage status transitions (`Waiting` → `In Progress` → `Completed`) streamed from Express to the React UI.
- **Structured Multi-Page Workspace:**
  - **Dashboard:** Overview stats (saved reports, average critic score, latest research), pipeline overview, and recent report cards.
  - **New Research:** Topic input, suggested prompts, and live 4-stage progress tracker.
  - **Full Output Page:** View all outputs or switch between individual sections with formatted Markdown tables/links and one-click copy.
  - **Saved Reports Sidebar:** Search/filter saved reports, open any previous report, or delete it from MongoDB.

---

## Project Structure

```text
mulit_agent_research_flow/
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── App.css
│       ├── api.js
│       └── pages/
│           ├── DashboardPage.jsx
│           ├── LoginPage.jsx
│           ├── OutputPage.jsx
│           ├── ResearchPage.jsx
│           └── SignupPage.jsx
├── backend/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── researchController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Report.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── researchRoutes.js
│   ├── services/
│   │   └── pipelineService.js
│   └── utils/
│       ├── response.js
│       ├── token.js
│       └── validation.js
├── ai-service/
│   ├── app.py
│   ├── agents.py
│   ├── pipeline.py
│   ├── tools.py
│   ├── requirements.txt
│   └── requirements-app.txt
├── .gitignore
└── README.md
```

---

## MVC Backend Architecture

- **Routes (`routes/`):** Map HTTP endpoints to controller handlers.
- **Controllers (`controllers/`):** Validate inputs and coordinate Mongoose models and `pipelineService.js`.
- **Models (`models/`):** Define `User` (`users` collection) and `Report` (`research_reports` collection) Mongoose schemas.
- **Middleware (`middleware/`):** Provide JWT verification (`authMiddleware.js`) and centralized `404`/error handling (`errorMiddleware.js`).
- **Services (`services/`):** `pipelineService.js` spawns `ai-service/app.py --cli` and streams structured JSON events back to Express.
- **Utils (`utils/`):** Standard JSON responses, JWT generation/verification, and input validation helpers.

---

## Setup & Running Locally

### Prerequisites

- **Node.js** 18+ (20+ recommended)
- **Python** 3.11–3.13
- **MongoDB** (local instance or MongoDB Atlas URI)
- **Groq API Key** and **Tavily API Key**

### 1. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
MONGO_URI=mongodb://localhost:27017
MONGO_DB_NAME=multi_agent_db
PORT=5000
JWT_SECRET=replace_with_a_long_random_secret
TAVILY_API_KEY=your_tavily_api_key
OPEN_AI_KEY=your_openai_api_key
GROQ_API_KEY=your_groq_api_key
```

Generate a strong `JWT_SECRET` with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

*(Optional runtime tuning for `ai-service/app.py` via `backend/.env`: `MAX_SCRAPE_CHARS=1500`, `MAX_SCRAPES_PER_RUN=1`, `PIPELINE_MAX_ATTEMPTS=2`.)*

### 2. Install Python Dependencies (`ai-service`)

From the project root:

```powershell
pip install -r ai-service/requirements.txt -r ai-service/requirements-app.txt
```

### 3. Start the Express Backend (Terminal 1 — `:5000`)

```powershell
cd backend
npm install
npm start
```

Use `npm run dev` for automatic restarts while editing (`node --watch server.js`).

### 4. Start the React Frontend (Terminal 2 — `:5173`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, create a new account (no OTP required), and you will be redirected to the Dashboard.

*(Optional: you can also run `ai-service/app.py` standalone as a Flask server on port `8000` with `python ai-service/app.py`.)*

---

## API Endpoints

### Express Backend (`http://localhost:5000/api`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`status`, `stack`) |
| `POST` | `/api/auth/register` | Register a new user (`name`, `email`, `phone`, `password`, `confirm_password`) and return `{ user, token }` |
| `POST` | `/api/auth/login` | Log in with `email` and `password` (no OTP) and return `{ user, token }` |
| `POST` | `/api/research` | Run the 4-stage AI pipeline and save the report to MongoDB |
| `POST` | `/api/research/stream` | Stream live stage updates (`stage`, `done`, `error`) over SSE and save the report |
| `GET` | `/api/reports` | List all saved reports from MongoDB (newest first) |
| `GET` | `/api/reports/:id` | Fetch a single saved report by ID |
| `DELETE` | `/api/reports/:id` | Delete a saved report by ID |

### Optional AI Service HTTP Mode (`http://localhost:8000`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | AI service health check |
| `POST` | `/run` | Run `run_research_pipeline(topic)` and return JSON result |
| `POST` | `/stream` | Stream stage updates and final result over SSE |

---

## Known Problems & Solutions

### 1. Groq `413` Request Too Large / TPM Rate Limit (`Limit 8000`)

- **Problem:** Groq's free `on_demand` tier caps `openai/gpt-oss-20b` at **8,000 tokens per minute (TPM)**. Repeated `scrape_url` calls in the Reader Agent can push a single request past 8,000 tokens.
- **Built-in Mitigation:** `ai-service/app.py` wraps `scrape_url` at runtime (without modifying `tools.py`) to cap each scraped page at `MAX_SCRAPE_CHARS` (default `1500`) and limit scraping to `MAX_SCRAPES_PER_RUN` (default `1`).
- **Additional Solution:** Wait ~60 seconds between back-to-back runs, lower `MAX_SCRAPE_CHARS=1000` in `backend/.env`, or upgrade your Groq tier.

### 2. Groq `400` `tool_use_failed` (Malformed Tool Call JSON)

- **Problem:** `openai/gpt-oss-20b` occasionally emits malformed JSON arguments when calling `web_search` or `scrape_url`.
- **Built-in Mitigation:** `ai-service/app.py` automatically retries transient `tool_use_failed` and `rate_limit_exceeded` errors up to `PIPELINE_MAX_ATTEMPTS` (default `2`).
- **Additional Solution:** For higher tool-calling reliability, change the model in `ai-service/agents.py` (for example to `llama-3.3-70b-versatile`).

### 3. Research Generation Latency

- **Problem:** All 4 stages run sequentially, and Steps 1 & 2 each run a full ReAct agent loop (LLM → tool call → LLM summary).
- **Solution:** If you ever choose to optimize the pipeline, call `web_search` directly in Step 1, reduce `requests.get(..., timeout=15)` in `ai-service/tools.py`, or switch intermediate steps to a faster Groq model.

### 4. SSRF Risk in URL Scraper

- **Problem:** `scrape_url` in `ai-service/tools.py` calls `requests.get(clean_url)` without blocking private/internal IP ranges or non-HTTP(S) schemes.
- **Solution:** Keep this app for **local development** as configured. Before public deployment, validate URLs against private/loopback/link-local IP ranges and enforce `http`/`https` schemes.

### 5. Earlier Flask Password Hashes Incompatible

- **Problem:** Accounts created with the earlier Flask backend used `werkzeug.security` hashes, which `bcryptjs` cannot verify.
- **Solution:** Register a new account through the MERN backend (`POST /api/auth/register`).

### 6. Unprotected Report Routes by Default

- **Problem:** JWT signing and `backend/middleware/authMiddleware.js` (`protect`) are implemented, while `/api/reports` and `/api/research` are currently left open for easy local testing.
- **Solution:** For multi-user deployments, attach `protect` to `researchRoutes.js`, send the `Authorization: Bearer <token>` header from `frontend/src/api.js`, and scope reports by `userId`.
