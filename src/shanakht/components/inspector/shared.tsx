import React from 'react';
import { TimelineMarker } from '../../types/forensics';

export function InspectorHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="min-h-14 px-5 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-line">
      <h3 className="text-[15px] font-medium">{title}</h3>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

export function severityDot(severity: 'high' | 'medium' | 'low') {
  return severity === 'high' ? 'bg-bad' : severity === 'medium' ? 'bg-warn' : 'bg-fg-3';
}

export function scoreFill(score: number) {
  if (score >= 65) return 'bg-bad';
  if (score > 32) return 'bg-warn';
  return 'bg-fg/25';
}

export function formatSeconds(s: number) {
  return `${s.toFixed(1)} s`;
}

export function MarkerList({
  markers,
  active,
  onSelect,
  emptyText,
}: {
  markers: TimelineMarker[];
  active: TimelineMarker | null;
  onSelect: (m: TimelineMarker) => void;
  emptyText: string;
}) {
  if (markers.length === 0) {
    return (
      <p className="flex items-center gap-2 text-[13px] text-fg-2">
        <span className="w-1.5 h-1.5 rounded-full bg-ok" />
        {emptyText}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col">
        {markers.map((m) => {
          const isActive = active?.id === m.id;
          return (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onSelect(m)}
                aria-pressed={isActive}
                className={`w-full h-9 px-2 -mx-2 flex items-center gap-3 rounded-lg text-left transition-colors cursor-pointer ${
                  isActive ? 'bg-fg/[0.07]' : 'hover:bg-fg/5'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${severityDot(m.severity)}`} />
                <span className="w-24 font-mono text-[12px] text-fg-2 tabular-nums shrink-0">
                  {m.timeSeconds.toFixed(1)}–{(m.endSeconds ?? m.timeSeconds + 1).toFixed(1)} s
                </span>
                <span className="text-[14px] text-fg truncate">{m.label}</span>
                <span className="ml-auto font-mono text-[12px] text-fg-3 tabular-nums">{m.anomalyScore}%</span>
              </button>
            </li>
          );
        })}
      </ul>
      {active && <p className="text-[13px] leading-[1.5] text-fg-2">{active.description}</p>}
    </div>
  );
}
