import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { initDB } from "./db/db.js";
import createAnalyzeRouter from "./routes/analyze.js";
import createBatchRouter from "./routes/batch.js";

// Prevent silent crashes from unhandled rejections
process.on("unhandledRejection", (reason) => {
    console.error("[Unhandled Rejection]:", reason);
});
process.on("uncaughtException", (err) => {
    console.error("[Uncaught Exception]:", err);
});

async function startServer() {
    const app = express();

    app.use(cors());
    app.use(express.json({ limit: "10mb" }));

    // Initialize Database
    const db = await initDB();
    console.log("[DB]: SQLite initialized with WAL mode");

    // Mount API Routes
    app.use("/analyze", createAnalyzeRouter(db));
    app.use("/batch", createBatchRouter(db));

    // Healthcheck
    app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));

    // History
    app.get("/history", async (req, res) => {
        const limit = Math.min(parseInt(req.query.limit || "20"), 100);
        const analyses = await db.all("SELECT * FROM analyses ORDER BY created_at DESC LIMIT ?", [limit]);
        const tasks = await db.all("SELECT * FROM tasks ORDER BY id DESC");

        const results = analyses.map(a => ({
            ...a,
            blame: a.blame ? JSON.parse(a.blame) : [],
            tasks: tasks.filter(t => t.analysis_id === a.id)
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
    });
}

startServer().catch((err) => {
    console.error("Startup sequence failed:", err);
    process.exit(1);
});
