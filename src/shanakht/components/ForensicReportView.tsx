import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { ForensicReport, SignalStatus, VerdictType } from '../types/forensics';
import { exportReportAsJson, formatBytes, formatReportSummary } from '../services/forensicAnalyzer';
import { VerdictGauge } from './VerdictGauge';
import { ImageInspector } from './inspector/ImageInspector';
import { VideoInspector } from './inspector/VideoInspector';
import { AudioInspector } from './inspector/AudioInspector';

const VERDICT: Record<VerdictType, { label: string; text: string; dot: string }> = {
  synthetic: { label: 'Likely AI-generated or manipulated', text: 'text-bad', dot: 'bg-bad' },
  inconclusive: { label: 'Inconclusive, mixed signals', text: 'text-warn', dot: 'bg-warn' },
  authentic: { label: 'Likely authentic', text: 'text-ok', dot: 'bg-ok' },
};

const STATUS: Record<SignalStatus, { label: string; text: string; dot: string; bar: string }> = {
  flagged: { label: 'Flagged', text: 'text-bad', dot: 'bg-bad', bar: 'bg-bad' },
  warning: { label: 'Warning', text: 'text-warn', dot: 'bg-warn', bar: 'bg-warn' },
  passed: { label: 'Passed', text: 'text-ok', dot: 'bg-ok', bar: 'bg-fg/30' },
};

const C2PA_LABEL: Record<string, string> = {
  verified: 'Verified',
  missing: 'Missing',
  stripped: 'Stripped',
  invalid: 'Invalid',
};

export function ForensicReportView({ report, onReset }: { report: ForensicReport; onReset: () => void }) {
  const [copied, setCopied] = useState<'hash' | 'summary' | null>(null);
  const v = VERDICT[report.verdict];
  const m = report.metadata;

  const copy = async (kind: 'hash' | 'summary') => {
    try {
      await navigator.clipboard.writeText(kind === 'hash' ? m.sha256 : formatReportSummary(report));
      setCopied(kind);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      // Clipboard can be blocked in embedded previews
    }
  };

  const rows: [string, string][] = [
    ['Size', formatBytes(m.fileSizeBytes)],
    ['Type', m.mimeType],
  ];
  if (m.width && m.height) rows.push(['Resolution', `${m.width} × ${m.height}`]);
  if (m.durationSeconds !== undefined) rows.push(['Duration', `${m.durationSeconds.toFixed(1)} s`]);
  if (m.sampleRate) rows.push(['Sample rate', `${(m.sampleRate / 1000).toFixed(1)} kHz, ${m.channels ?? 1} ch`]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-fg-3">
          <span className="text-fg-2">{report.modality.charAt(0).toUpperCase() + report.modality.slice(1)} report</span>
          <span className="mx-2">·</span>
          {report.isSample ? 'Known case' : 'Simulated detector inference'}
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => void copy('summary')} className="btn btn-sm btn-ghost">
            {copied === 'summary' ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
            {copied === 'summary' ? 'Copied' : 'Copy summary'}
          </button>
          <button type="button" onClick={() => exportReportAsJson(report)} className="btn btn-sm btn-ghost">
            <Download size={16} strokeWidth={1.5} />
            Export JSON
          </button>
          <button type="button" onClick={onReset} className="btn btn-sm btn-primary ml-2">
            Check another file
          </button>
        </div>
      </div>

      {/* Verdict */}
      <section className="panel p-6 md:p-8 grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] items-center">
        <div className="flex justify-center">
          <VerdictGauge syntheticProbability={report.syntheticProbability} verdict={report.verdict} />
        </div>
        <div className="flex flex-col gap-4 min-w-0">
          <div className="flex flex-col gap-2">
            <p className={`flex items-center gap-2 text-[14px] font-medium ${v.text}`}>
              <span className={`w-2 h-2 rounded-full ${v.dot}`} />
              {v.label}
            </p>
            <h1 className="text-[20px] font-medium leading-[1.3] text-fg break-all">{m.fileName}</h1>
            <p className="font-mono text-[12px] text-fg-3 tabular-nums">
              {report.confidenceInterval} confidence · {(report.processingTimeMs / 1000).toFixed(2)} s
              {report.referenceCountUsed > 0 &&
                ` · ${report.referenceCountUsed} reference${report.referenceCountUsed > 1 ? 's' : ''}`}
              {report.referenceMatchScore !== undefined && ` · ${report.referenceMatchScore}% identity match`}
            </p>
          </div>
          <p className="text-[15px] leading-[1.6] text-fg-2 max-w-[720px]">{report.summary}</p>
          <div className="pt-4 border-t border-line flex flex-col gap-1 max-w-[720px]">
            <p className="text-[12px] text-fg-3">Recommended action</p>
            <p className="text-[14px] leading-[1.5] text-fg">{report.recommendation}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
        {report.modality === 'image' && <ImageInspector report={report} />}
        {report.modality === 'video' && <VideoInspector report={report} />}
        {report.modality === 'audio' && <AudioInspector report={report} />}

        <section className="panel overflow-hidden">
          <div className="h-14 px-5 flex items-center border-b border-line">
            <h3 className="text-[15px] font-medium">File</h3>
          </div>
          <dl className="px-5">
            {rows.map(([k, val]) => (
              <div key={k} className="h-10 flex items-center justify-between gap-4 border-b border-line">
                <dt className="text-[13px] text-fg-2">{k}</dt>
                <dd className="font-mono text-[12px] text-fg tabular-nums truncate">{val}</dd>
              </div>
            ))}
            <div className="h-10 flex items-center justify-between gap-4">
              <dt className="text-[13px] text-fg-2">Content credentials</dt>
              <dd className={`text-[13px] ${m.c2paStatus === 'verified' ? 'text-ok' : 'text-warn'}`}>{C2PA_LABEL[m.c2paStatus]}</dd>
            </div>
          </dl>
          <div className="px-5 py-4 border-t border-line flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-fg-2">SHA-256</span>
              <button type="button" onClick={() => void copy('hash')} className="btn btn-sm btn-ghost -mr-3">
                {copied === 'hash' ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
                {copied === 'hash' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="font-mono text-[12px] leading-[1.6] text-fg-2 break-all rounded-lg bg-canvas border border-line px-3 py-2">{m.sha256}</p>
            <p className="text-[12px] leading-[1.5] text-fg-3">{m.exifSummary}</p>
          </div>
        </section>
      </div>

      {/* Detectors */}
      <section className="panel overflow-hidden">
        <div className="min-h-14 px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-line">
          <h3 className="text-[15px] font-medium">Detectors</h3>
          <p className="text-[13px] text-fg-3">
            {report.signals.length} evaluated
            {report.referenceCountUsed > 0 && `, compared with ${report.referenceCountUsed} reference${report.referenceCountUsed > 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-line text-[12px] text-fg-3">
                <th className="h-10 px-5 font-normal">Detector</th>
                <th className="h-10 px-4 font-normal w-28">Status</th>
                <th className="h-10 px-4 font-normal w-40">Score</th>
                <th className="h-10 px-5 font-normal">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {report.signals.map((sig) => {
                const s = STATUS[sig.status];
                return (
                  <tr key={sig.id} className="border-b border-line last:border-0 align-top hover:bg-fg/[0.02] transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-[14px] text-fg">{sig.title}</p>
                      <p className="mt-1 text-[12px] text-fg-3">
                        {sig.category} · <span className="font-mono">{sig.metricLabel}</span>
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-2 text-[13px] ${s.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                        {s.label}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3 pt-1.5">
                        <div className="flex-1 h-1 rounded-full bg-fg/10 overflow-hidden">
                          <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${sig.score}%` }} />
                        </div>
                        <span className="w-9 text-right font-mono text-[12px] text-fg tabular-nums">{sig.score}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-[14px] leading-[1.5] text-fg-2">{sig.plainExplanation}</p>
                      <p className="mt-1 font-mono text-[12px] leading-[1.5] text-fg-3">{sig.technicalDetail}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
