// =====================================================
// core/summarizer.js — Text compression layer
// Takes raw email → concise operational summary (6 lines max).
// Uses z-ai-web-dev-sdk (Ollama-compatible reasoning engine).
// =====================================================

import ZAI from "z-ai-web-dev-sdk";

// Singleton ZAI instance — avoids re-creating on every call
let _zai = null;
async function getEngine() {
    if (!_zai) {
        _zai = await ZAI.create();
    }
    return _zai;
}

export async function summarize(emailContent) {
    if (!emailContent || typeof emailContent !== "string") {
        throw new Error("Invalid or missing email content for summarization.");
    }

    // Truncate to prevent token overflow
    const truncated = emailContent.length > 8000
        ? emailContent.substring(0, 8000) + "\n[...truncated]"
        : emailContent;

    const prompt = `Summarize the following operational email concisely.
Focus on:
- Primary operational issue
- Key parties involved
- Current status
- Missing information

Keep the output under 6 lines. Plain text only.

EMAIL:
${truncated}`;

    try {
        const engine = await getEngine();
        const res = await engine.chat.completions.create({
            messages: [{ role: "user", content: prompt }],
            thinking: { type: "disabled" },
            temperature: 0.3,
        });

        return res.choices[0]?.message?.content?.trim() || "No summary generated.";
    } catch (err) {
        throw new Error(`Summarizer upstream failure: ${err.message}`);
    }
}
