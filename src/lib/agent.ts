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
import {
  compareIdentityDirect,
  normalizeVerdict,
  type ComparisonResult,
} from "./vision";
import type { Verdict } from "./types";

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

interface VerdictJson {
  verdict?: string;
  confidence?: number;
  reasoning?: string;
}

export interface AgentOutcome {
  comparison: ComparisonResult | null;
  verdict?: Verdict;
  confidence?: number;
  reasoning?: string;
}

export function agentEnabled(): boolean {
  return process.env.AGENT_ORCHESTRATOR !== "off" && !!process.env.GROQ_API_KEY;
}

export async function runAnalysisAgent(
  input: AgentAnalysisInput,
): Promise<AgentOutcome> {
  const state: { comparison: ComparisonResult | null } = { comparison: null };

  const tools = [
    tool({
      name: "compare_identity",
      description:
        "Compare the suspect media against the enrolled reference samples. Returns JSON with similarity, matched, verdict, confidence and reasoning.",
      parameters: z.object({}),
      execute: async () => {
        const comparison = await compareIdentityDirect(
          input.suspectDataUrl,
          input.referenceDataUrls,
        );
        state.comparison = comparison;
        return JSON.stringify({
          similarity: comparison.identity.similarity,
          matched: comparison.identity.matched,
          verdict: comparison.verdict,
          confidence: comparison.confidence,
          reasoning: comparison.evidence.reasoning ?? "",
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
        "You are a forensic authenticity analyst for a deepfake detection platform.",
        "You MUST call the compare_identity tool before concluding, and may also call analyze_forensics.",
        "Base your conclusion only on the tool outputs; never invent evidence.",
        'Then reply with ONLY a JSON object of the form {"verdict":"REAL"|"LIKELY_FAKE"|"UNCERTAIN","confidence":<0-100>,"reasoning":"<2-3 sentences citing the evidence>"}.',
      ].join(" "),
      model: chatModel(MODELS.reasoner.primary),
      tools,
    });

    const result = await run(
      agent,
      "Analyze the uploaded media and return your authenticity verdict.",
      { maxTurns: 6 },
    );
    const text = typeof result.finalOutput === "string" ? result.finalOutput : "";
    const parsed = extractJson<VerdictJson>(text);

    return {
      comparison: state.comparison,
      verdict: parsed?.verdict ? normalizeVerdict(parsed.verdict) : undefined,
      confidence:
        typeof parsed?.confidence === "number"
          ? Math.max(0, Math.min(100, Math.round(parsed.confidence)))
          : undefined,
      reasoning:
        typeof parsed?.reasoning === "string" && parsed.reasoning.trim()
          ? parsed.reasoning.trim()
          : undefined,
    };
  } catch {
    return { comparison: state.comparison };
  }
}
