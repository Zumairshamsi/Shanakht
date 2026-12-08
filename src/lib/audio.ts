import { transcribeAudio } from "./groq";
import type { Verdict } from "./types";

export interface AudioResult {
  transcript: string;
  referenceTranscripts: string[];
  similarity: number;
  verdict: Verdict;
  confidence: number;
  reasoning: string;
}

function tokenSet(text: string): Set<string> {
  const words = text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  return new Set(words.filter((w) => w.length > 2));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  return intersection / (a.size + b.size - intersection);
}

export async function compareAudio(
  suspect: File,
  references: File[],
): Promise<AudioResult> {
  const transcript = await transcribeAudio(suspect);

  const referenceTranscripts: string[] = [];
  let similarity = 0;

  for (const reference of references.slice(0, 2)) {
    try {
      const text = await transcribeAudio(reference);
      referenceTranscripts.push(text);
      similarity = Math.max(
        similarity,
        jaccard(tokenSet(transcript), tokenSet(text)) * 100,
      );
    } catch {
      continue;
    }
  }

  const rounded = Math.round(similarity);
  const hasReferences = referenceTranscripts.length > 0;

  let verdict: Verdict = "UNCERTAIN";
  if (hasReferences) verdict = rounded >= 45 ? "REAL" : "UNCERTAIN";

  const confidence = hasReferences ? Math.min(90, 40 + rounded) : 30;
  const reasoning = hasReferences
    ? `Whisper transcription matched your enrolled voice samples with ${rounded}% content similarity. This is a content-level heuristic; true voice-clone detection needs speaker embeddings (roadmap).`
    : `Transcribed the audio${transcript ? ` ("${transcript.slice(0, 100)}")` : ""}. No enrolled voice samples were available to compare against, so authenticity is uncertain.`;

  return {
    transcript,
    referenceTranscripts,
    similarity: rounded,
    verdict,
    confidence: Math.round(confidence),
    reasoning,
  };
}
