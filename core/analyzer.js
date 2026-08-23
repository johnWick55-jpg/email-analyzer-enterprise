// =====================================================
// core/analyzer.js — LLM Reasoning Engine
// Takes summary → structured analysis JSON.
// Uses z-ai-web-dev-sdk (Ollama-compatible reasoning engine).
// Includes normalizeResult() to prevent "undefined" crashes.
// =====================================================

import ZAI from "z-ai-web-dev-sdk";
import { config } from "../config.js";
import { extractJSON } from "../utils/parser.js";

// Singleton ZAI instance — shared with summarizer
let _zai = null;
async function getEngine() {
    if (!_zai) {
        _zai = await ZAI.create();
    }
    return _zai;
}

/**
 * Normalize the parsed result so every field exists and is the correct type.
 * This prevents "Cannot read properties of undefined" errors downstream.
 */
function normalizeResult(raw) {
    // If extractJSON returned an error object, pass it through
    if (raw && raw.error) {
        return raw;
    }

    // Ensure raw is an object
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return {
            story: String(raw || "unknown"),
            players: "unknown",
            blame: [],
            risks: "unknown",
            actions: "unknown",
            reply: "unknown",
            pro_reply: "unknown",
            tasks: []
        };
    }

    // Normalize each field to its expected type
    return {
        story: typeof raw.story === "string" ? raw.story : String(raw.story || "unknown"),
        players: typeof raw.players === "string" ? raw.players : String(raw.players || "unknown"),
        blame: Array.isArray(raw.blame) ? raw.blame.map(String) : [],
        risks: typeof raw.risks === "string" ? raw.risks : String(raw.risks || "unknown"),
        actions: typeof raw.actions === "string" ? raw.actions : String(raw.actions || "unknown"),
        reply: typeof raw.reply === "string" ? raw.reply : String(raw.reply || "unknown"),
        pro_reply: typeof raw.pro_reply === "string" ? raw.pro_reply : String(raw.pro_reply || "unknown"),
        tasks: Array.isArray(raw.tasks)
            ? raw.tasks.map(t => ({
                title: typeof t?.title === "string" ? t.title : String(t?.title || "Untitled Task"),
                description: typeof t?.description === "string" ? t.description : String(t?.description || ""),
                owner: typeof t?.owner === "string" ? t.owner : String(t?.owner || "unknown"),
                priority: typeof t?.priority === "string" ? t.priority : "medium"
              }))
            : []
    };
}

export async function analyze(summary) {
    if (!summary || typeof summary !== "string") {
        throw new Error("Invalid or missing summary content for analysis.");
    }

    const systemPrompt = `You are an enterprise operational reasoning system.
Analyze the provided email summary and respond strictly with valid JSON.
Do not include commentary or markdown formatting outside the JSON object.

Expected JSON Structure:
{
  "story": "Brief explanation of events",
  "players": "Key individuals or entities involved",
  "blame": ["List of parties accountable"],
  "risks": "Identified operational risks",
  "actions": "Immediate actions required",
  "reply": "Standard suggested response",
  "pro_reply": "Executive/professional response",
  "tasks": [
    {
      "title": "Task name",
      "description": "Details",
      "owner": "Responsible party",
      "priority": "low|medium|high"
    }
  ]
}
If data is missing for any field, use "unknown" or an empty array.`;

    try {
        const engine = await getEngine();
        const res = await engine.chat.completions.create({
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: `SUMMARY:\n${summary}` }
            ],
            thinking: { type: "disabled" },
            temperature: 0.2,
        });

        const rawContent = res.choices[0]?.message?.content || "";
        const parsed = extractJSON(rawContent);

        // Normalize the result so every field exists with the correct type
        return normalizeResult(parsed);
    } catch (err) {
        // Return a safe fallback instead of throwing (prevents server crash)
        return {
            story: `Analysis failed: ${err.message}`,
            players: "unknown",
            blame: [],
            risks: "unknown",
            actions: "unknown",
            reply: "unknown",
            pro_reply: "unknown",
            tasks: []
        };
    }
}
