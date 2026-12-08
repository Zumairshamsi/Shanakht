import {
  Agent,
  OpenAIChatCompletionsModel,
  run,
  setTracingDisabled,
  tool,
} from "@openai/agents";
import OpenAI from "openai";
import { z } from "zod";
import { extractJson, ModelError } from "./groq";
import { GROQ_BASE_URL, MODELS } from "./models";
import { collectForensics } from "./forensics";
import { compareIdentity, type IdentityResult } from "./vision";

process.env.OPENAI_AGENTS_DISABLE_TRACING ??= "1";
setTracingDisabled(true);

let cachedClient: OpenAI | null = null;

function groqClient(): OpenAI {
  if (!process.env.GROQ_API_KEY) {
    throw new ModelError(500, "GROQ_API_KEY is not configured on the server");
  }
  cachedClient ??= new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: GROQ_BASE_URL,
    timeout: 60_000,
    maxRetries: 1,
  });
  return cachedClient;
}

function chatModel(name: string): OpenAIChatCompletionsModel {
  return new OpenAIChatCompletionsModel(groqClient(), name, {
    strictFeatureValidation: false,
  });
}

export interface AgentAnalysisInput {
  suspectDataUrl: string;
  referenceDataUrls: string[];
  forensicsBuffer?: ArrayBuffer;
  mime?: string;
}

interface ReasoningJson {
  reasoning?: string;
}

export interface AgentOutcome {
  identity: IdentityResult | null;
  reasoning?: string;
}

export function agentEnabled(): boolean {
  return process.env.AGENT_ORCHESTRATOR !== "off" && !!process.env.GROQ_API_KEY;
}

/**
 * Optional reasoning agent. It gathers identity and forensic signals and writes
 * an explanation, but it does NOT decide the verdict — deterministic fusion in
 * `verdict.ts` owns that decision.
 */
export async function runAnalysisAgent(
  input: AgentAnalysisInput,
): Promise<AgentOutcome> {
  const state: { identity: IdentityResult | null } = { identity: null };

  const tools = [
    tool({
      name: "compare_identity",
      description:
        "Compare the suspect media against the enrolled reference samples. Returns JSON with similarity, matched, confidence and reasoning.",
      parameters: z.object({}),
      execute: async () => {
        const identity = await compareIdentity(
          input.suspectDataUrl,
          input.referenceDataUrls,
        );
        state.identity = identity;
        return JSON.stringify({
          similarity: identity.identity.similarity,
          matched: identity.identity.matched,
          confidence: identity.confidence,
          reasoning: identity.reasoning,
        });
      },
    }),
    tool({
      name: "analyze_forensics",
      description:
        "Return forensic metadata and compression evidence for the suspect file, or null when unavailable.",
      parameters: z.object({}),
      execute: async () => {
        const forensics = await collectForensics({
          buffer: input.forensicsBuffer,
          mime: input.mime,
        });
        return JSON.stringify(forensics);
      },
    }),
  ];

  try {
    const agent = new Agent({
      name: "Authenticity Analyst",
      instructions: [
        "You are a forensic analyst for a deepfake detection platform.",
        "You MUST call the compare_identity tool, and may also call analyze_forensics.",
        "Base your explanation only on the tool outputs; never invent evidence.",
        "Do NOT invent a verdict — a separate deterministic system decides it.",
        'Reply with ONLY a JSON object of the form {"reasoning":"<2-3 sentences citing the evidence>"}.',
      ].join(" "),
      model: chatModel(MODELS.reasoner.primary),
      tools,
    });

    const result = await run(
      agent,
      "Summarize the identity and forensic evidence for the uploaded media.",
      { maxTurns: 6 },
    );
    const text = typeof result.finalOutput === "string" ? result.finalOutput : "";
    const parsed = extractJson<ReasoningJson>(text);

    return {
      identity: state.identity,
      reasoning:
        typeof parsed?.reasoning === "string" && parsed.reasoning.trim()
          ? parsed.reasoning.trim()
          : undefined,
    };
  } catch {
    return { identity: state.identity };
  }
}
