# Multi-Agent Research Assistant (MERN + Separate AI Service)

Clean 3-folder architecture keeping your original multi-agent files (`agents.py`, `tools.py`, `pipeline.py`) **100% unchanged** inside `ai-service/`:

```text
MULTI AGENT/
├── ai-service/                 # Python AI microservice (unchanged agents)
│   ├── agents.py               # UNCHANGED
│   ├── app.py                  # CLI bridge (for Node) + optional Flask API (:8000)
│   ├── pipeline.py             # UNCHANGED
│   ├── requirements-app.txt    # Flask wrapper dependencies
│   ├── requirements.txt        # AI / LangChain / scraping dependencies
│   └── tools.py                # UNCHANGED
├── backend/                    # Pure MERN backend (Node.js + Express + MongoDB)
│   ├── config/db.js            # Mongoose connection
│   ├── controllers/            # authController.js, researchController.js
│   ├── middleware/             # authMiddleware.js, errorMiddleware.js
│   ├── models/                 # User.js, Report.js
│   ├── routes/                 # authRoutes.js, researchRoutes.js
│   ├── services/               # pipelineService.js (calls ai-service/app.py --cli)
│   ├── utils/                  # response.js, token.js, validation.js
│   ├── app.js                  # Express app configuration
│   ├── server.js               # Server entry point (:5000)
│   ├── package.json
│   └── package-lock.json
└── frontend/                   # React + Vite frontend (:5173)
```

## How to Run

### 1. Install Python dependencies for `ai-service`
```powershell
pip install -r ai-service/requirements.txt -r ai-service/requirements-app.txt
```

### 2. Start the MERN Backend
```powershell
cd backend
npm install
npm start
```
Runs at `http://localhost:5000` (use `npm run dev` for auto-reload).

### 3. Start the React Frontend
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
