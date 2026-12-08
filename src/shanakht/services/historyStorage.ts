import { ForensicReport, HistoryEntry } from '../types/forensics';

const HISTORY_KEY = 'shanakht_history_v1';
const MAX_HISTORY_ITEMS = 30;

export function getScanHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as HistoryEntry[];
  } catch {
    return [];
  }
}

export function saveReportToHistory(report: ForensicReport): HistoryEntry[] {
  const existing = getScanHistory();
  // Avoid duplicating blob URLs that expire across reloads
  const sanitizedReport: ForensicReport = {
    ...report,
    mediaUrl: report.mediaUrl?.startsWith('blob:') ? undefined : report.mediaUrl,
  };

  const entry: HistoryEntry = {
    id: report.id,
    caseId: report.caseId,
    isSample: report.isSample,
    title: report.title,
    fileName: report.metadata.fileName,
    modality: report.modality,
    verdict: report.verdict,
    syntheticProbability: report.syntheticProbability,
    sha256: report.metadata.sha256,
    analyzedAt: report.analyzedAt,
    report: sanitizedReport,
  };

  const filtered = existing.filter((item) => item.id !== entry.id);
  const updated = [entry, ...filtered].slice(0, MAX_HISTORY_ITEMS);

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota errors
  }

  window.dispatchEvent(new CustomEvent('shanakht-history-updated'));
  return updated;
}

export function getHistoryEntryById(id: string): HistoryEntry | undefined {
  return getScanHistory().find((item) => item.id === id);
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const updated = getScanHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('shanakht-history-updated'));
  return updated;
}

export function clearScanHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('shanakht-history-updated'));
}
