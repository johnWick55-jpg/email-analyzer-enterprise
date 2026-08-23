// =====================================================
// db/db.js — SQLite driver initialization & migrations
// Uses Bun's built-in SQLite (bun:sqlite) — zero native compilation needed.
// WAL mode for high-concurrency read/writes.
// =====================================================

import { Database } from "bun:sqlite";
import { config } from "../config.js";

export function initDB() {
    const db = new Database(config.dbPath, { create: true });

    // Enable WAL mode for high-concurrency read/writes
    db.exec("PRAGMA journal_mode = WAL;");

    // Apply migrations
    db.exec(`
        CREATE TABLE IF NOT EXISTS analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            summary TEXT,
            story TEXT,
            players TEXT,
            blame TEXT,
            risks TEXT,
            actions TEXT,
            reply TEXT,
            pro_reply TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            analysis_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            owner TEXT,
            priority TEXT,
            status TEXT DEFAULT 'pending',
            FOREIGN KEY (analysis_id) REFERENCES analyses (id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_tasks_analysis_id ON tasks (analysis_id);
        CREATE INDEX IF NOT EXISTS idx_analyses_created_at ON analyses (created_at);
    `);

    return db;
}
