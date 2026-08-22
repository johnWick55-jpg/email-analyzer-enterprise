export async function saveTasks(db, analysisId, tasks = []) {
    if (!Array.isArray(tasks) || tasks.length === 0) return;

    // Use a single transaction to execute inserts safely and quickly
    await db.exec("BEGIN TRANSACTION;");
    try {
        const stmt = await db.prepare(`
            INSERT INTO tasks (analysis_id, title, description, owner, priority)
            VALUES (?, ?, ?, ?, ?)
        `);

        for (const t of tasks) {
            await stmt.run(
                analysisId,
                t.title || "Untitled Task",
                t.description || "",
                t.owner || "unknown",
                t.priority || "medium"
            );
        }

        await stmt.finalize();
        await db.exec("COMMIT;");
    } catch (err) {
        await db.exec("ROLLBACK;");
        throw new Error(`Failed to persist tasks: ${err.message}`);
    }
}
