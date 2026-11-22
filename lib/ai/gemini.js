import "server-only";
import { aiModel } from "@/lib/ai/config";

export class GeminiError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "GeminiError";
    this.code = code; // AI_NOT_CONFIGURED | AI_TIMEOUT | AI_UPSTREAM | AI_BLOCKED | AI_BAD_OUTPUT
  }
}

const TIMEOUT_MS = 20_000;

// Gemini REST API (generateContent). Structured JSON output (responseSchema) maangta hai aur
// parse hua object wapas karta hai. Key header mein jati hai, URL mein nahi (logs mein leak na ho).
//   system:   system instruction (rules)      messages: [{role:"user"|"model", text}]
//   schema:   Gemini responseSchema (type names uppercase: OBJECT, STRING, ARRAY, ...)
export async function generateJson({ system, messages, schema, temperature = 0.4, maxOutputTokens = 900 }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("AI_NOT_CONFIGURED", "AI is not configured.");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(aiModel())}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: {
          temperature,
          maxOutputTokens,
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      }),
    });
  } catch (e) {
    throw new GeminiError(e?.name === "AbortError" ? "AI_TIMEOUT" : "AI_UPSTREAM", "AI request failed.");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) throw new GeminiError("AI_UPSTREAM", `AI upstream error (${res.status}).`);

  let data;
  try {
    data = await res.json();
  } catch {
    throw new GeminiError("AI_BAD_OUTPUT", "AI returned an unreadable response.");
  }
  if (data?.promptFeedback?.blockReason) throw new GeminiError("AI_BLOCKED", "AI could not answer that request.");
  const candidate = data?.candidates?.[0];
  if (!candidate || candidate.finishReason === "SAFETY") throw new GeminiError("AI_BLOCKED", "AI could not answer that request.");
  const text = candidate.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try {
    return JSON.parse(text);
  } catch {
    throw new GeminiError("AI_BAD_OUTPUT", "AI returned an unexpected format.");
  }
}
