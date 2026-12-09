export type MediaModality = 'image' | 'video' | 'audio';

export type VerdictType = 'authentic' | 'synthetic' | 'inconclusive';

export type SignalStatus = 'flagged' | 'warning' | 'passed';

export interface EvidenceSignal {
  id: string;
  category: string;
  title: string;
  status: SignalStatus;
  /** Displayed metric for this signal, 0-100 (status carries the direction). */
  score: number;
  metricLabel: string;
  technicalDetail: string;
  plainExplanation: string;
}

export interface AnomalyRegion {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  severity: 'high' | 'medium' | 'low';
  description: string;
}

export interface TimelineMarker {
  id: string;
  timeSeconds: number;
  endSeconds?: number;
  label: string;
  severity: 'high' | 'medium' | 'low';
  anomalyScore: number; // 0-100
  description: string;
}

export interface MediaMetadata {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
  sampleRate?: number;
  channels?: number;
  lastModified?: string;
  c2paStatus: 'missing' | 'invalid' | 'verified' | 'stripped';
  exifSummary: string;
}

export interface ForensicReport {
  id: string;
  caseId?: string;
  isSample: boolean;
  title: string;
  modality: MediaModality;
  verdict: VerdictType;
  syntheticProbability: number; // 0-100
  confidenceInterval: string; // e.g., "±3.2%"
  referenceMatchScore?: number; // 0-100 consistency with uploaded reference images
  referenceCountUsed: number;
  summary: string;
  recommendation: string;
  analyzedAt: string;
  processingTimeMs: number;
  mediaUrl?: string;
  waveformPeaks?: number[];
  timelineCurve?: number[]; // 0-100 synthetic anomaly curve over time
  anomalyRegions?: AnomalyRegion[];
  timelineMarkers?: TimelineMarker[];
  signals: EvidenceSignal[];
  metadata: MediaMetadata;
}

export interface ReferenceImage {
  id: string;
  name: string;
  dataUrl: string;
  width?: number;
  height?: number;
  sizeBytes: number;
  sha256: string;
  addedAt: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
  organization: string;
  bio: string;
  strictThreshold: boolean;
  emailAlerts: boolean;
  createdAt: string;
}

export interface SampleCase {
  id: string;
  title: string;
  subtitle: string;
  scenarioTag: string;
  modality: MediaModality;
  verdict: VerdictType;
  syntheticProbability: number;
  thumbnailType: 'portrait-ai' | 'street-real' | 'video-lipsync' | 'video-real' | 'audio-clone' | 'audio-real';
  description: string;
  keyArtifact: string;
  report: ForensicReport;
}

export interface HistoryEntry {
  id: string;
  caseId?: string;
  isSample: boolean;
  title: string;
  fileName: string;
  modality: MediaModality;
  verdict: VerdictType;
  syntheticProbability: number;
  sha256: string;
  analyzedAt: string;
  report: ForensicReport;
}
