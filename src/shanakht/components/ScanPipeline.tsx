import { Check, Loader2 } from 'lucide-react';
import { ScanProgressUpdate } from '../services/forensicAnalyzer';

const STEPS = [
  'Hashing and reading the container',
  'Extracting features for this media type',
  'Scoring with detector ensemble',
  'Writing evidence and verdict',
];

export function ScanPipeline({ fileName, progress, logs }: { fileName: string; progress: ScanProgressUpdate; logs: string[] }) {
  return (
    <div className="panel max-w-[720px] mx-auto p-6 md:p-8 flex flex-col gap-6" aria-live="polite">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex flex-col gap-1">
          <p className="text-[13px] text-fg-2">Checking</p>
          <h2 className="text-[17px] font-medium text-fg truncate">{fileName}</h2>
        </div>
        <span className="font-mono text-[24px] leading-none text-fg tabular-nums">{progress.percent}%</span>
      </div>

      <div className="h-1 rounded-full bg-fg/10 overflow-hidden">
        <div
          className="h-full w-full origin-left bg-accent-ink transition-transform duration-300 ease-[var(--ease)]"
          style={{ transform: `scaleX(${progress.percent / 100})` }}
        />
      </div>

      <ol className="flex flex-col">
        {STEPS.map((step, i) => {
          const done = i < progress.stepIndex;
          const active = i === progress.stepIndex;
          return (
            <li key={step} className="h-10 flex items-center gap-3 text-[14px]">
              <span className="w-4 flex justify-center shrink-0">
                {done ? (
                  <Check size={16} strokeWidth={1.5} className="text-fg-2" />
                ) : active ? (
                  <Loader2 size={16} strokeWidth={1.5} className="text-accent-ink animate-spin" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-fg-3" />
                )}
              </span>
              <span className={done ? 'text-fg-2' : active ? 'text-fg' : 'text-fg-3'}>{step}</span>
            </li>
          );
        })}
      </ol>

      <div className="rounded-[10px] bg-canvas border border-line p-4 flex flex-col gap-1.5 font-mono text-[12px] leading-[1.5] text-fg-2">
        {logs.map((line, i) => (
          <p key={i} className="flex gap-2 break-all">
            <span className="text-fg-3 select-none">›</span>
            <span>{line}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
