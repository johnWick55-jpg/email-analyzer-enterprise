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

            const processedResults = await processBatch(emails);

            // Persist valid processing results
            for (const item of processedResults) {
                if (item.error) continue;

                const dbRes = await db.run(
                    `INSERT INTO analyses (email, story, players, blame, risks, actions, reply, pro_reply)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        item.id || "batch-item",
                        item.story || "",
                        item.players || "",
                        JSON.stringify(item.blame || []),
                        item.risks || "",
                        item.actions || "",
                        item.reply || "",
                        item.pro_reply || ""
                    ]
                );

                if (Array.isArray(item.tasks) && item.tasks.length > 0) {
                    await saveTasks(db, dbRes.lastID, item.tasks);
                }
            }

            return res.status(200).json({
                processedCount: processedResults.length,
                data: processedResults
            });
        } catch (err) {
            next(err);
        }
    });

    return router;
}
