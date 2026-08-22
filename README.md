# 📧 Email Analyzer Enterprise

A production-grade email analysis pipeline built with Express + SQLite + AI.

## 🚀 Quick Start (5 Minutes)

### Step 1: Download & Unzip
Download the ZIP file and extract it to any folder on your computer.

### Step 2: Install Node.js
If you don't have Node.js yet:
- Go to **nodejs.org**
- Download the "LTS" version (green button)
- Install it (keep clicking Next)

### Step 3: Open Terminal in the Folder
- **Windows:** Right-click inside the folder → "Open in Terminal" (or "Open PowerShell")
- **Mac:** Open Terminal app, type `cd ` then drag the folder into the terminal
- **Linux:** Open terminal, `cd /path/to/email-analyzer-enterprise`

### Step 4: Install Dependencies
```bash
npm install
```
This downloads the packages your code needs. Takes about 30 seconds.

### Step 5: Start the Server
```bash
node server.js
```

You should see:
```
[DB]: SQLite initialized with WAL mode
[Engine Online]: Listening on port 3001
```

### Step 6: Test It!
Open your browser and go to:
```
http://localhost:3001/health
```
If you see `{"status":"ok"}` — it works! 🎉

### Step 7: Analyze an Email
Open another terminal and run:
```bash
curl -X POST http://localhost:3001/analyze \
  -H "Content-Type: application/json" \
  -d '{"email":"From: boss@company.com\nSubject: Budget Approval\n\nWe need $5,000 for new equipment by Friday. Please approve. John"}'
```

## 📁 File Structure

```
email-analyzer-enterprise/
├── config.js               → Settings (port, model, database path)
├── server.js               → Main entry point (starts Express)
├── package.json            → Dependencies list
├── core/
│   ├── analyzer.js         → AI reasoning engine
│   ├── summarizer.js       → Text compression layer
│   └── batch.js            → Concurrent batch processing
├── db/
│   └── db.js               → SQLite database setup
├── routes/
│   ├── analyze.js          → POST /analyze endpoint
│   └── batch.js            → POST /batch endpoint
├── services/
│   └── taskService.js      → Saves tasks to database
└── utils/
    └── parser.js           → Safe JSON parser (3-stage fallback)
```

## 🔌 API Endpoints

| Method | URL | What It Does |
|--------|-----|-------------|
| GET | `/health` | Check if server is alive |
| POST | `/analyze` | Analyze a single email |
| POST | `/batch` | Analyze multiple emails at once |
| GET | `/history` | See all past analyses |

## 🖥️ Using with Ollama (Local AI)

This code uses `z-ai-web-dev-sdk` (cloud AI). To use **Ollama** (local, free, offline AI):

### 1. Install Ollama
- Go to **ollama.com**
- Download and install
- Run: `ollama pull llama3.1`

### 2. Edit `core/summarizer.js`
Replace the ZAI import and call with:
```javascript
import axios from "axios";
import { config } from "../config.js";

export async function summarize(emailContent) {
    const res = await axios.post(config.ollamaUrl, {
        model: config.model,
        messages: [{ role: "user", content: `Summarize: ${emailContent}` }],
        stream: false
    }, { timeout: config.requestTimeoutMs });
    return res.data?.message?.content?.trim() || "No summary.";
}
```

### 3. Edit `core/analyzer.js`
Same swap — replace ZAI with axios post to Ollama.

### 4. Create `.env` file
```
PORT=3000
OLLAMA_URL=http://127.0.0.1:11434/api/chat
OLLAMA_MODEL=llama3.1
DB_PATH=./database.sqlite
BATCH_CONCURRENCY=3
REQUEST_TIMEOUT_MS=45000
```

### 5. Add axios to package.json
```bash
npm install axios
```

Done! Your app now runs 100% offline with local AI. 🔒

## 🌐 Deploy to the Internet (Free)

### Option A: Render.com
1. Push code to GitHub
2. Go to render.com → New Web Service → connect repo
3. Build: `npm install`
4. Start: `node server.js`
5. Get free URL like `https://email-analyzer.onrender.com`

### Option B: Railway.app
1. Push to GitHub
2. Go to railway.app → New Project → Deploy from GitHub
3. Auto-detects Node.js
4. Get free URL

## 📝 License
Free to use. Built with Express + SQLite + z-ai-web-dev-sdk.
