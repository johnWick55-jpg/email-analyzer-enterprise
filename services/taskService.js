// =====================================================
// services/taskService.js — Atomic task persistence
// Uses Bun:sqlite transaction for safe, fast bulk inserts.
// =====================================================

/**
 * Save extracted tasks to the database within a single transaction.
 *
 * @param {Database} db — bun:sqlite Database instance
 * @param {number} analysisId — the analyses row ID
 * @param {Array} tasks — array of task objects
 */
export function saveTasks(db, analysisId, tasks = []) {
    if (!Array.isArray(tasks) || tasks.length === 0) return;

    const insert = db.prepare(`
        INSERT INTO tasks (analysis_id, title, description, owner, priority)
        VALUES (?, ?, ?, ?, ?)
    `);

    db.transaction(() => {
        for (const t of tasks) {
            insert.run(
                Number(analysisId),
                String(t.title || "Untitled Task"),
                String(t.description || ""),
                String(t.owner || "unknown"),
                String(t.priority || "medium")
            );
        }
    })();
}

/**
 * Retrieve all tasks for a given analysis.
 */
export function getTasksByAnalysis(db, analysisId) {
    return db.prepare(`
        SELECT * FROM tasks WHERE analysis_id = ? ORDER BY id DESC
    `).all(Number(analysisId));
}
