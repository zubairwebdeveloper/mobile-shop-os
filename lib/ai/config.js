import "server-only";

// Gemini key sirf server env se. NEXT_PUBLIC_ prefix kabhi nahi lagana.
export const isAiConfigured = () => Boolean(process.env.GEMINI_API_KEY);
export const aiModel = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";
