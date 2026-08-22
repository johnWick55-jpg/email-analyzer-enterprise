import sqlite3 from "sqlite3";
import { open } from "sqlite";
import { config } from "../config.js";

export async function initDB() {
    const db = await open({
        filename: config.dbPath,
        driver: sqlite3.Database
    });

    // Apply WAL mode for high-concurrency read/writes
    await db.exec("PRAGMA journal_mode = WAL;");

    await db.exec(`
        CREATE TABLE IF NOT EXISTS analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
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
            FOREIGN KEY (analysis_id) REFERENCES analyses (id) ON DELETE CASCADE
        );
    `);

    return db;
}
