// =====================================================
// core/batch.js — Lock-free concurrent worker pool
// Uses an atomic index-based worker pattern instead of
// unreliable Promise.race tracking.
// =====================================================

import { summarize } from "./summarizer.js";
import { analyze } from "./analyzer.js";
import { config } from "../config.js";

/**
 * Executes async tasks over an array with controlled concurrency.
 * Uses an atomic worker-pool pattern instead of unreliable Promise.race tracking.
 *
 * @param {Array} items — array of items to process
 * @param {number} limit — max concurrent workers
 * @param {Function} taskFn — async function (item, index) => result
 * @returns {Promise<Array>} — results in original order
 */
async function mapConcurrent(items, limit, taskFn) {
    const results = new Array(items.length);
    let index = 0;

    async function worker() {
        while (index < items.length) {
            const currentIndex = index++;
            try {
                results[currentIndex] = await taskFn(items[currentIndex], currentIndex);
            } catch (err) {
                results[currentIndex] = {
                    id: items[currentIndex]?.id,
                    error: err.message
                };
            }
        }
    }

    const workers = Array.from(
        { length: Math.min(limit, items.length) },
        () => worker()
    );

    await Promise.all(workers);
    return results;
}

/**
 * Process a batch of emails through the full pipeline:
 *   1. Concurrent Summarization (limit: batchConcurrency)
 *   2. Filter failed summaries
 *   3. Concurrent Analysis (limit: batchConcurrency)
 *
 * @param {Array} emails — array of email objects
 * @returns {Promise<Array>} — array of { id, summary, ...analysis }
 */
export async function processBatch(emails) {
    if (!Array.isArray(emails) || emails.length === 0) {
        return [];
    }

    // Step 1: Concurrent Summarization
    const summarized = await mapConcurrent(emails, config.batchConcurrency, async (e) => {
        const bodyContent = e.body?.content || e.body || "";
        const fromAddress = e.from?.emailAddress?.address || e.from || "unknown";
        const subject = e.subject || "No Subject";

        const textToSummarize = `From: ${fromAddress}\nSubject: ${subject}\nBody: ${bodyContent}`;
        const summaryText = await summarize(textToSummarize);

        return { id: e.id, summaryText };
    });

    // Filter failed summaries before proceeding to heavy reasoning
    const validSummaries = summarized.filter((item) => !item.error);

    // Step 2: Concurrent Analysis
    return mapConcurrent(validSummaries, config.batchConcurrency, async (item) => {
        const analysis = await analyze(item.summaryText);
        return {
            id: item.id,
            summary: item.summaryText,
            ...analysis
        };
    });
}
