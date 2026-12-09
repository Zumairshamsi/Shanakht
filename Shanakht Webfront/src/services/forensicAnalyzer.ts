import {
  EvidenceSignal,
  ForensicReport,
  MediaModality,
  SignalStatus,
  VerdictType,
} from '../types/forensics';
import type { AnalyzeResponse, ApiBreakdownItem } from '../types/api';
import { analyzeMediaFile } from '../lib/api';
import { inspectMediaFile, type InspectedMedia } from './mediaInspector';

export interface ScanProgressUpdate {
  stepIndex: number;
  percent: number;
  label: string;
  logLine: string;
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

/** Backend scores can arrive as 0–1 fractions or 0–100 percentages. */
function toPercent(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const scaled = value > 0 && value <= 1 ? value * 100 : value;
  return clamp(Math.round(scaled));
}

function statusFor(score: number): SignalStatus {
  if (score >= 65) return 'flagged';
  if (score >= 35) return 'warning';
  return 'passed';
}

type SignalKind = 'risk' | 'similarity' | 'confidence';

/**
 * The backend `breakdown` mixes three kinds of numbers: risk scores (higher is
 * worse), similarity scores (higher is better), and confidence scores (higher
 * means the engine is more certain). Classify each label before deciding its
 * status, otherwise a strong identity match renders as a red flag.
 */
function kindFor(label: string): SignalKind {
  const lower = label.toLowerCase();
  if (/(risk|likelihood|synthetic|fake)/.test(lower)) return 'risk';
  if (/(identity|similarity|match|transcript)/.test(lower)) return 'similarity';
  return 'confidence';
}

function riskFor(kind: SignalKind, value: number): number {
  return kind === 'risk' ? value : 100 - value;
}

function categoryFor(label: string): string {
  const lower = label.toLowerCase();
  if (/(identity|similarity|match|transcript)/.test(lower)) return 'Identity';
  if (lower.includes('metadata') || lower.includes('exif')) return 'Provenance';
  if (lower.includes('model') || lower.includes('detector')) return 'Model ensemble';
  if (lower.includes('confidence')) return 'Calibration';
  return 'Ensemble evidence';
}

function explanationFor(kind: SignalKind, status: SignalStatus): string {
  if (kind === 'similarity') {
    if (status === 'passed') return 'The subject is consistent with your enrolled references.';
    if (status === 'warning') return 'The subject only partially matches your enrolled references.';
    return 'The subject diverges from your enrolled references.';
  }
  if (kind === 'confidence') {
    if (status === 'passed') return 'The engine is confident in this signal.';
    if (status === 'warning') return 'The engine has only moderate confidence in this signal.';
    return 'The engine has low confidence in this signal, so treat it cautiously.';
  }
  if (status === 'flagged') {
    return 'This risk signal is above the synthetic threshold and contributed to the verdict.';
  }
  if (status === 'warning') return 'This risk signal is borderline and warrants a closer look.';
  return 'This risk signal falls within the authentic range.';
}

function signalFromBreakdown(item: ApiBreakdownItem, index: number): EvidenceSignal {
  const value = toPercent(item.value);
  const kind = kindFor(item.label);
  const status = statusFor(riskFor(kind, value));
  const metricLabel =
    kind === 'similarity'
      ? `${value}% similarity`
      : kind === 'confidence'
        ? `${value}% confidence`
        : `${value}%`;

  const technicalDetail =
    kind === 'similarity'
      ? `Identity similarity with the enrolled reference samples is ${value}%.`
      : kind === 'confidence'
        ? `The detection engine reported ${value}% confidence for this signal.`
        : `The detection ensemble measured ${item.label.toLowerCase()} at ${value}%.`;

  return {
    id: `signal-${index}`,
    category: categoryFor(item.label),
    title: item.label,
    status,
    score: value,
    metricLabel,
    technicalDetail,
    plainExplanation: explanationFor(kind, status),
  };
}

function buildSignals(response: AnalyzeResponse): EvidenceSignal[] {
  const evidence = response.evidence;
  const breakdown = evidence.breakdown ?? [];
  const signals = breakdown.map(signalFromBreakdown);

  const hasIdentity = breakdown.some((item) =>
    /(identity|similarity|match|transcript)/i.test(item.label),
  );
  if (!hasIdentity) {
    const score = toPercent(response.identity.similarity);
    signals.unshift({
      id: 'identity-match',
      category: 'Identity',
      title: 'Identity match with enrolled references',
      status: statusFor(100 - score),
      score: score,
      metricLabel: `${score}% similarity`,
      technicalDetail: `Compared the suspect media with ${response.identity.referenceCount} enrolled reference sample(s).`,
      plainExplanation: response.identity.matched
        ? 'The subject is consistent with your enrolled references.'
        : 'The subject diverges from your enrolled references.',
    });
  }

  if (evidence.model && !breakdown.some((item) => /AI likelihood|Voice mismatch|Model/i.test(item.label))) {
    const score = toPercent(evidence.model.score);
    signals.push({
      id: 'model-evidence',
      category: 'Model ensemble',
      title: evidence.model.label || 'Independent detector',
      status: statusFor(score),
      score,
      metricLabel: evidence.model.name,
      technicalDetail: `Independent model ${evidence.model.name} scored the media ${score}% synthetic.`,
      plainExplanation:
        score >= 65
          ? 'An independent model found strong synthetic-media signals.'
          : 'An independent model did not find strong synthetic-media signals.',
    });
  }

  const flags = evidence.metadata?.flags ?? [];
  if (flags.length > 0) {
    signals.push({
      id: 'metadata-flags',
      category: 'Provenance',
      title: 'File metadata anomalies',
      status: 'warning',
      score: 55,
      metricLabel: `${flags.length} flag${flags.length === 1 ? '' : 's'}`,
      technicalDetail: flags.join('; '),
      plainExplanation: 'The file metadata is incomplete or inconsistent with a direct camera capture.',
    });
  }

  if (signals.length === 0) {
    const score = clamp(response.confidence);
    signals.push({
      id: 'overall-confidence',
      category: 'Calibration',
      title: 'Overall detector confidence',
      status: statusFor(score),
      score,
      metricLabel: `${score}%`,
      technicalDetail: 'No per-signal breakdown was returned by the detection engine.',
      plainExplanation: 'Review the summary and reasoning for the full verdict.',
    });
  }

  return signals;
}

function verdictFromApi(verdict: AnalyzeResponse['verdict']): VerdictType {
  if (verdict === 'REAL') return 'authentic';
  if (verdict === 'LIKELY_FAKE') return 'synthetic';
  return 'inconclusive';
}

function syntheticProbabilityFrom(response: AnalyzeResponse): number {
  const modelScore = response.evidence.model ? toPercent(response.evidence.model.score) : null;
  if (modelScore !== null) return modelScore;
  if (response.verdict === 'LIKELY_FAKE') return clamp(response.confidence);
  if (response.verdict === 'REAL') return clamp(100 - response.confidence);
  return 50;
}

function summaryFor(response: AnalyzeResponse, verdict: VerdictType): string {
  if (response.evidence.reasoning) return response.evidence.reasoning;
  if (verdict === 'synthetic') {
    return `Multiple detectors flagged synthetic or manipulated media (${response.confidence}% confidence).`;
  }
  if (verdict === 'authentic') {
    return 'The detection ensemble found no significant synthetic-media indicators.';
  }
  return 'The evidence is mixed, so the result cannot be called definitively.';
}

function recommendationFor(verdict: VerdictType): string {
  if (verdict === 'synthetic') {
    return 'Exercise caution before trusting or sharing. Verify the original source through an independent channel.';
  }
  if (verdict === 'authentic') {
    return 'No strong deepfake indicators found, though provenance should still be confirmed for high-stakes decisions.';
  }
  return 'Treat as unverified. Request the original unedited file or corroborate with secondary evidence.';
}

function metadataFor(
  file: File,
  inspected: InspectedMedia,
  response: AnalyzeResponse,
): ForensicReport['metadata'] {
  const evidence = response.evidence.metadata;
  const camera = evidence?.camera ?? null;
  const software = evidence?.software ?? null;
  const flags = evidence?.flags ?? [];

  const exifParts: string[] = [];
  if (camera) exifParts.push(`Camera: ${camera}`);
  if (software) exifParts.push(`Software: ${software}`);
  if (flags.length > 0) exifParts.push(flags.join('; '));
  if (exifParts.length === 0) {
    exifParts.push(
      evidence?.hasExif
        ? 'EXIF tags present but no camera make/model was reported.'
        : 'No camera hardware EXIF tags found in this file.',
    );
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    mimeType: file.type || `${inspected.modality}/*`,
    sha256: inspected.sha256,
    width: inspected.width,
    height: inspected.height,
    durationSeconds: inspected.durationSeconds,
    sampleRate: inspected.sampleRate,
    channels: inspected.channels,
    lastModified: new Date(file.lastModified).toISOString(),
    // The detection engine does not verify C2PA manifests, so never claim they exist.
    c2paStatus: 'missing',
    exifSummary: exifParts.join(' · '),
  };
}

function buildReport({
  file,
  inspected,
  response,
  startedAt,
}: {
  file: File;
  inspected: InspectedMedia;
  response: AnalyzeResponse;
  startedAt: number;
}): ForensicReport {
  const verdict = verdictFromApi(response.verdict);
  const syntheticProbability = syntheticProbabilityFrom(response);
  const confidenceInterval = `±${Math.max(2, Math.round((100 - clamp(response.confidence)) / 2))}%`;

  const frames = response.evidence.frames ?? [];
  const timelineCurve =
    frames.length > 0 ? frames.map((frame) => toPercent(frame.score)) : undefined;

  const processingTimeMs =
    typeof response.latencyMs === 'number'
      ? response.latencyMs
      : Math.round(performance.now() - startedAt);

  return {
    id: `scan_${Date.now()}_${inspected.sha256.slice(0, 6)}`,
    isSample: false,
    title: file.name,
    modality: inspected.modality as MediaModality,
    verdict,
    syntheticProbability,
    confidenceInterval,
    referenceMatchScore: toPercent(response.identity.similarity),
    referenceCountUsed: response.identity.referenceCount,
    summary: summaryFor(response, verdict),
    recommendation: recommendationFor(verdict),
    analyzedAt: new Date().toISOString(),
    processingTimeMs,
    mediaUrl: inspected.objectUrl,
    waveformPeaks: inspected.waveformPeaks,
    timelineCurve,
    anomalyRegions: undefined,
    timelineMarkers: undefined,
    signals: buildSignals(response),
    metadata: metadataFor(file, inspected, response),
  };
}

export async function analyzeUploadedFile(
  file: File,
  onProgress: (update: ScanProgressUpdate) => void,
  _referenceCount = 0,
): Promise<ForensicReport> {
  const started = performance.now();

  onProgress({
    stepIndex: 0,
    percent: 15,
    label: 'Ingesting media & computing SHA-256 fingerprint',
    logLine: `Reading ${file.name} (${(file.size / 1024).toFixed(1)} KB)...`,
  });

  const inspected = await inspectMediaFile(file);

  onProgress({
    stepIndex: 1,
    percent: 40,
    label: `Sending ${inspected.modality} to the detection engine`,
    logLine: `SHA-256: ${inspected.sha256.slice(0, 16)}... | Modality: ${inspected.modality.toUpperCase()}`,
  });

  const response = await analyzeMediaFile(file, inspected.modality);

  onProgress({
    stepIndex: 2,
    percent: 78,
    label: 'Fusing identity, forensic and model evidence',
    logLine: `Engine verdict: ${response.verdict} (${Math.round(response.confidence)}% confidence)`,
  });

  const report = buildReport({ file, inspected, response, startedAt: started });

  onProgress({
    stepIndex: 3,
    percent: 100,
    label: 'Calibrating confidence score & explainable evidence',
    logLine: 'Forensic report assembled.',
  });

  return report;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function exportReportAsJson(report: ForensicReport): void {
  const exportable = {
    ...report,
    mediaUrl: report.mediaUrl?.startsWith('blob:') ? '[local-session-file]' : report.mediaUrl,
  };
  const blob = new Blob([JSON.stringify(exportable, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shanakht-report-${report.id}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatReportSummary(report: ForensicReport): string {
  const label =
    report.verdict === 'synthetic'
      ? 'LIKELY AI-GENERATED / MANIPULATED'
      : report.verdict === 'authentic'
        ? 'LIKELY AUTHENTIC'
        : 'INCONCLUSIVE / MIXED SIGNALS';
  return [
    `Shanakht (Human or AI?) forensic summary`,
    `File: ${report.metadata.fileName} (${report.modality.toUpperCase()})`,
    `Verdict: ${label}`,
    `Synthetic Probability: ${report.syntheticProbability}% (${report.confidenceInterval})`,
    `SHA-256: ${report.metadata.sha256}`,
    `Summary: ${report.summary}`,
  ].join('\n');
}
