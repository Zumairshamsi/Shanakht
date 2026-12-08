export const GROQ_BASE_URL =
  process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1";

export const MODELS = {
  vision: {
    primary: process.env.GROQ_VISION_MODEL ?? "qwen/qwen3.8-27b",
    fallback: process.env.GROQ_VISION_FALLBACK ?? "qwen/qwen3.8-27b",
  },
  reasoner: {
    primary: process.env.GROQ_REASONER_MODEL ?? "openai/gpt-oss-120b",
    fallback: process.env.GROQ_REASONER_FALLBACK ?? "qwen/qwen3.8-27b",
  },
  audio: {
    whisper: process.env.GROQ_WHISPER_MODEL ?? "whisper-large-v3-turbo",
  },
};
