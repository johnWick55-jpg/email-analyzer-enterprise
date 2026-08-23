// =====================================================
// routes/batch.js — Batch processing router
// Accepts array of emails → concurrent pipeline → persist all
// =====================================================

import express from "express";
import { processBatch } from "../core/batch.js";
import { saveTasks } from "../services/taskService.js";

export default function createBatchRouter(db) {
    const router = express.Router();

    router.post("/", async (req, res, next) => {
        try {
            const { emails } = req.body;

            if (!Array.isArray(emails) || emails.length === 0) {
                return res.status(400).json({ error: "Payload must include a non-empty 'emails' array." });
            }

            // Phase 1: Concurrent pipeline (summarize → analyze)
            const processedResults = await processBatch(emails);

            // Phase 2: Persist valid processing results
            let totalTasksSaved = 0;
            const persistedResults = [];

            for (const item of processedResults) {
                if (item.error) {
                    persistedResults.push(item);
                    continue;
                }

                const emailText = `From: ${item.id || "batch-item"}\nSubject: ${item.subject || "N/A"}\nBody: ${item.summary || ""}`;

                const dbRes = db.prepare(`
                    INSERT INTO analyses (email, summary, story, players, blame, risks, actions, reply, pro_reply)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `).run(
                    String(emailText),
                    String(item.summary || ""),
                    String(item.story || ""),
                    String(item.players || ""),
                    String(JSON.stringify(Array.isArray(item.blame) ? item.blame : [])),
                    String(item.risks || ""),
                    String(item.actions || ""),
                    String(item.reply || ""),
                    String(item.pro_reply || "")
                );

                const analysisId = Number(dbRes.lastInsertRowid);
                let taskCount = 0;

                if (Array.isArray(item.tasks) && item.tasks.length > 0) {
                    saveTasks(db, analysisId, item.tasks);
                    taskCount = item.tasks.length;
                    totalTasksSaved += taskCount;
                }

                persistedResults.push({
                    id: item.id,
                    dbId: analysisId,
                    story: item.story,
                    players: item.players,
                    risks: item.risks,
                    tasksSaved: taskCount
                });
            }

            return res.status(200).json({
                processedCount: processedResults.length,
                totalTasksSaved,
                data: persistedResults
            });
        } catch (err) {
            console.error("[Batch Route Error]:", err.message);
            return res.status(500).json({
                error: "Batch processing failed",
                message: err.message
            });
        }
    });

    return router;
}
