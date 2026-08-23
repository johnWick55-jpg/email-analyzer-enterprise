// =====================================================
// server.js — App entrypoint & lifecycle management
// Express app with CORS, JSON body parsing, route mounting,
// healthcheck, history, static frontend, and global error handler.
//
// Stack: Express · Bun:SQLite · z-ai-web-dev-sdk · Port 3001
// =====================================================

// Prevent silent crashes from unhandled rejections
process.on("unhandledRejection", (reason) => {
    console.error("[Unhandled Rejection]:", reason);
});
process.on("uncaughtException", (err) => {
    console.error("[Uncaught Exception]:", err);
});

import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { initDB } from "./db/db.js";
import createAnalyzeRouter from "./routes/analyze.js";
import createBatchRouter from "./routes/batch.js";

async function startServer() {
    const app = express();

    app.use(cors());
    app.use(express.json({ limit: "10mb" }));

    // Serve the frontend from /public
    app.use(express.static("public"));

    // Initialize Database
    const db = initDB();
    console.log("[DB]: SQLite (Bun:sqlite) initialized with WAL mode");

    // Mount API Routes
    app.use("/analyze", createAnalyzeRouter(db));
    app.use("/batch", createBatchRouter(db));

    // Healthcheck
    app.get("/health", (req, res) => {
        res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
    });

    // History — retrieve all past analyses with their tasks
    app.get("/history", (req, res) => {
        const limit = Math.min(parseInt(req.query.limit || "20"), 100);
        const analyses = db.prepare(`
            SELECT * FROM analyses ORDER BY created_at DESC LIMIT ?
        `).all(limit);

        const tasksRows = db.prepare(`
            SELECT * FROM tasks ORDER BY id DESC
        `).all();

        const results = analyses.map(a => ({
            id: a.id,
            story: a.story,
            players: a.players,
            blame: a.blame ? JSON.parse(a.blame) : [],
            risks: a.risks,
            actions: a.actions,
            reply: a.reply,
            proReply: a.pro_reply,
            createdAt: a.created_at,
            tasks: tasksRows
                .filter(t => t.analysis_id === a.id)
                .map(t => ({ title: t.title, owner: t.owner, priority: t.priority, status: t.status }))
        }));

        res.status(200).json({ count: results.length, analyses: results });
    });

    // Global Error Handler
    app.use((err, req, res, next) => {
        console.error("[Fatal System Error]:", err.stack || err.message);
        res.status(500).json({
            error: "Internal Server Error",
            message: err.message
        });
    });

    app.listen(config.port, () => {
        console.log(`[Engine Online]: Listening on port ${config.port}`);
        console.log(`[Stack]: Express · Bun:SQLite · z-ai SDK`);
        console.log(`[Config]: model=${config.model}, concurrency=${config.batchConcurrency}, timeout=${config.requestTimeoutMs}ms`);
        console.log(`[Frontend]: http://localhost:${config.port}`);
        console.log(`[API]: http://localhost:${config.port}/analyze, /batch, /history, /health`);
    });
}

startServer().catch((err) => {
    console.error("Startup sequence failed:", err);
    process.exit(1);
});
