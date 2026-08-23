// =====================================================
// config.js — Centralized environment & app settings
// =====================================================

export const config = {
    port: parseInt(process.env.PORT || "3001", 10),
    model: process.env.OLLAMA_MODEL || "llama3.1",
    dbPath: process.env.DB_PATH || "./database.sqlite",
    batchConcurrency: parseInt(process.env.BATCH_CONCURRENCY || "3", 10),
    requestTimeoutMs: parseInt(process.env.REQUEST_TIMEOUT_MS || "45000", 10)
};
