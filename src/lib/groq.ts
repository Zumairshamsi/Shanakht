import OpenAI from "openai";
import { GROQ_BASE_URL, MODELS } from "./models";

export class ModelError extends Error {
  code: "RATE_LIMIT" | "TIMEOUT" | "MODEL_ERROR";
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ModelError";
    this.status = status;
    this.code = status === 429 ? "RATE_LIMIT" : status === 504 ? "TIMEOUT" : "MODEL_ERROR";
  }
}

let client: OpenAI | null = null;

export function groq(): OpenAI {
  if (!process.env.GROQ_API_KEY) {
    throw new ModelError(500, "GROQ_API_KEY is not configured on the server");
  }
  client ??= new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: GROQ_BASE_URL,
    timeout: 45_000,
    maxRetries: 1,
  });
  return client;
}

function wrap(err: unknown): never {
  if (err instanceof ModelError) throw err;
  const status = (err as { status?: number })?.status ?? 500;
  const message = err instanceof Error ? err.message : "Unknown model error";
  throw new ModelError(status, message);
}

export async function chatText(
  prompt: string,
  model: string = MODELS.reasoner.primary,
): Promise<string> {
  try {
    const res = await groq().chat.completions.create({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    });
    return res.choices[0]?.message?.content ?? "";
  } catch (err) {
    return wrap(err);
  }
}

/** images are data URLs: "data:image/jpeg;base64,..." */
export async function chatVision(
  prompt: string,
  images: string[],
  model: string = MODELS.vision.primary,
): Promise<string> {
  try {
    const res = await groq().chat.completions.create({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            ...images.map((url) => ({
              type: "image_url" as const,
              image_url: { url },
            })),
          ],
        },
      ],
    });
    return res.choices[0]?.message?.content ?? "";
  } catch (err) {
    return wrap(err);
  }
}

export async function transcribeAudio(
  file: File,
  model: string = MODELS.audio.whisper,
): Promise<string> {
  try {
    const res = await groq().audio.transcriptions.create({
      file,
      model,
      response_format: "json",
    });
    return res.text ?? "";
  } catch (err) {
    return wrap(err);
  }
}

/** Extract a JSON object from an LLM response that may include prose/fences. */
export function extractJson<T>(text: string): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
