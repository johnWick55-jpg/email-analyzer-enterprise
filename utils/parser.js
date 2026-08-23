// =====================================================
// utils/parser.js — Multi-stage fallback JSON parser
// Handles clean JSON, markdown code blocks, and embedded JSON objects safely.
// =====================================================

/**
 * Multi-stage JSON parser for raw LLM string outputs.
 * Handles clean JSON, markdown code blocks, and embedded JSON objects safely.
 *
 * @param {string} text — raw LLM response
 * @returns {object} — parsed JSON or { error, raw } on failure
 */
export function extractJSON(text) {
    if (typeof text !== "string" || !text.trim()) {
        return { error: "Empty or non-string input received", raw: text };
    }

    // Attempt 1: Direct parse
    try {
        return JSON.parse(text);
    } catch {
        // Fallback continuation
    }

    // Attempt 2: Strip Markdown code blocks (```json ... ```)
    const stripped = text.replace(/```(?:json)?\s*([\s\S]*?)\s*```/gi, "$1").trim();
    try {
        return JSON.parse(stripped);
    } catch {
        // Fallback continuation
    }

    // Attempt 3: Regex extraction of the outermost JSON object
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
        try {
            return JSON.parse(match[0]);
        } catch {
            // Fallback continuation
        }
    }

    return {
        error: "Failed to extract valid JSON from LLM response",
        raw: text
    };
}
