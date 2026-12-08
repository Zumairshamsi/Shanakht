export const GROQ_BASE_URL =
  process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1";

export const MODELS = {
  vision: {
    primary: "meta-llama/llama-4-scout-17b-16e-instruct",
    fallback: "meta-llama/llama-4-maverick-17b-128e-instruct",
  },
  reasoner: {
    primary: "llama-3.3-70b-versatile",
    fallback: "openai/gpt-oss-120b",
  },
  audio: {
    whisper: "whisper-large-v3-turbo",
  },
} as const;
