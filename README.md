# Email Analyzer Enterprise

Production-grade email analysis pipeline.

## Stack
- **Express** — HTTP server
- **Bun:SQLite** — Database (zero native compilation)
- **z-ai-web-dev-sdk** — AI reasoning engine
- **Port 3001**

## Quick Start

### Prerequisites
- [Bun](https://bun.sh) installed (`curl -fsSL https://bun.sh/install | bash`)

### Install & Run
```bash
cd email-analyzer-enterprise
bun install
bun server.js
```

Server starts at `http://localhost:3001`

### Open the Dashboard
Visit `http://localhost:3001` in your browser — the frontend is built-in.

## API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/` | Web dashboard |
| GET | `/health` | Health check |
| POST | `/analyze` | Analyze single email |
| POST | `/batch` | Batch process multiple emails |
| GET | `/history` | View past analyses |

## File Structure
```
email-analyzer-enterprise/
├── config.js               → Centralized settings
├── server.js               → Express entrypoint
├── package.json            → Dependencies
├── public/
│   └── index.html          → Web dashboard (built-in frontend)
├── core/
│   ├── analyzer.js         → LLM reasoning engine
│   ├── summarizer.js       → Text compression layer
│   └── batch.js            → Lock-free concurrent worker pool
├── db/
│   └── db.js               → Bun:SQLite init + migrations
├── routes/
│   ├── analyze.js          → POST /analyze
│   └── batch.js            → POST /batch
├── services/
│   └── taskService.js      → Atomic task persistence
└── utils/
    └── parser.js           → Multi-stage fallback JSON parser
```

## Switch to Ollama (Offline AI)

1. Install [Ollama](https://ollama.com) → `ollama pull llama3.1`
2. In `core/summarizer.js` and `core/analyzer.js`, replace:
   ```javascript
   import ZAI from "z-ai-web-dev-sdk";
   // ...
   const engine = await getEngine();
   const res = await engine.chat.completions.create({...});
   ```
   With:
   ```javascript
   import axios from "axios";
   import { config } from "../config.js";
   // ...
   const res = await axios.post("http://127.0.0.1:11434/api/chat", {
       model: config.model,
       messages: [...],
       stream: false
   }, { timeout: config.requestTimeoutMs });
   return res.data.message.content;
   ```
3. Add `axios` to dependencies: `bun add axios`
4. Done — 100% offline!

## Deploy (Free)
- **Render.com**: Push to GitHub → New Web Service → Start: `bun server.js`
- **Railway.app**: Push to GitHub → Auto-deploys
