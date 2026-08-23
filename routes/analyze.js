// =====================================================
// routes/analyze.js — Safe single-analysis router
// Pipeline: summarize → analyze → validate → persist → save tasks
// =====================================================

import express from "express";
import { summarize } from "../core/summarizer.js";
import { analyze } from "../core/analyzer.js";
import { saveTasks } from "../services/taskService.js";

export default function createAnalyzeRouter(db) {
    const router = express.Router();

    router.post("/", async (req, res, next) => {
        try {
            const { email } = req.body;

            if (!email || typeof email !== "string" || !email.trim()) {
                return res.status(400).json({ error: "Field 'email' is required and must be a non-empty string." });
            }

            // Phase 1: Summarize
            const summary = await summarize(email);

            // Phase 2: Analyze (always returns a normalized object, never throws)
            const result = await analyze(summary);

            // Phase 3: Validate — result.error means JSON parsing failed
            if (result.error) {
                return res.status(422).json({
                    error: "Model analysis output parsing failed",
                    details: result
                });
            }

            // Phase 4: Safe DB insert — all fields are strings/arrays (guaranteed by normalizeResult)
            const dbRes = db.prepare(`
                INSERT INTO analyses (email, summary, story, players, blame, risks, actions, reply, pro_reply)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                String(email),
                String(summary || ""),
                String(result.story || ""),
                String(result.players || ""),
                String(JSON.stringify(Array.isArray(result.blame) ? result.blame : [])),
                String(result.risks || ""),
                String(result.actions || ""),
                String(result.reply || ""),
                String(result.pro_reply || "")
            );

            // Phase 5: Save tasks (safe — tasks is always an array)
            const analysisId = Number(dbRes.lastInsertRowid);
            const tasks = Array.isArray(result.tasks) ? result.tasks : [];
            if (tasks.length > 0) {
                saveTasks(db, analysisId, tasks);
            }

            return res.status(200).json({
                id: analysisId,
                summary,
                story: result.story,
                players: result.players,
                blame: result.blame,
                risks: result.risks,
                actions: result.actions,
                reply: result.reply,
                pro_reply: result.pro_reply,
                tasks: result.tasks,
                tasksSaved: tasks.length
            });
        } catch (err) {
            console.error("[Analyze Route Error]:", err.message);
            return res.status(500).json({
                error: "Analysis failed",
                message: err.message
            });
        }
    });

    return router;
}
