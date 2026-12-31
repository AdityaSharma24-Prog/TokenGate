export const key = process.env.OPENAI_API_KEY?.trim();
export const mock = !key || process.env.MOCK_MODE === "true";
export const base = (
  process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"
).replace(/\/+$/, "");
export const cheap = process.env.CHEAP_MODEL || "gpt-4o-mini";
export const strong = process.env.STRONG_MODEL || "gpt-4o";
