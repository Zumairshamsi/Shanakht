import { useState } from 'react';
import { AnomalyRegion, ForensicReport } from '../../types/forensics';
import { Viewfinder } from '../Viewfinder';
import { InspectorHeader, severityDot } from './shared';

export function ImageInspector({ report }: { report: ForensicReport }) {
  const regions = report.anomalyRegions ?? [];
  const [view, setView] = useState<'original' | 'noise'>('original');
  const [showRegions, setShowRegions] = useState(true);
  const [selected, setSelected] = useState<AnomalyRegion | null>(regions[0] ?? null);

  return (
    <section className="panel overflow-hidden">
      <InspectorHeader title="Image">
        {regions.length > 0 && (
          <button type="button" className="btn btn-sm btn-ghost" aria-pressed={showRegions} onClick={() => setShowRegions((v) => !v)}>
            Regions
          </button>
        )}
        <div className="segmented" role="group" aria-label="Image view">
          <button type="button" aria-pressed={view === 'original'} onClick={() => setView('original')}>
            Original
          </button>
          <button type="button" aria-pressed={view === 'noise'} onClick={() => setView('noise')}>
            Noise view
          </button>
        </div>
      </InspectorHeader>

      <div className="bg-canvas px-6 py-8 flex justify-center">
        {report.mediaUrl ? (
          <Viewfinder className="w-full max-w-[560px]">
            <div className="relative rounded-lg overflow-hidden">
              <img
                src={report.mediaUrl}
                alt={report.metadata.fileName}
                className={`block w-full h-auto max-h-[420px] object-contain transition-[filter] duration-300 ${
                  view === 'noise' ? 'grayscale contrast-[2.2] brightness-[0.85] invert' : ''
                }`}
              />
              {showRegions &&
                regions.map((region, i) => {
                  const isSelected = selected?.id === region.id;
                  const tone = region.severity === 'high' ? 'border-bad bg-bad/10' : 'border-warn bg-warn/10';
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => setSelected(region)}
                      aria-label={region.label}
                      style={{
                        left: `${region.xPercent}%`,
                        top: `${region.yPercent}%`,
                        width: `${region.widthPercent}%`,
                        height: `${region.heightPercent}%`,
                      }}
                      className={`absolute rounded-md border cursor-pointer transition-shadow ${tone} ${
                        isSelected ? 'shadow-[0_0_0_1px_var(--fg)]' : ''
                      }`}
                    >
                      <span className="absolute -top-6 left-0 h-5 px-1.5 inline-flex items-center rounded bg-canvas/90 border border-line font-mono text-[11px] text-fg whitespace-nowrap">
                        {i + 1}
                      </span>
                    </button>
                  );
                })}
            </div>
          </Viewfinder>
        ) : (
          <p className="py-12 text-[13px] text-fg-3 text-center max-w-[320px]">
            The preview is not kept between sessions. Upload the file again to inspect its pixels
          </p>
        )}
      </div>

      <div className="px-5 py-4 border-t border-line">
        {regions.length > 0 && selected ? (
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${severityDot(selected.severity)}`} />
              <div className="flex flex-col gap-1">
                <p className="text-[14px] text-fg">{selected.label}</p>
                <p className="text-[13px] leading-[1.5] text-fg-2">{selected.description}</p>
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0" role="group" aria-label="Regions">
              {regions.map((r, i) => (
                <button key={r.id} type="button" className="kbd" aria-pressed={selected.id === r.id} onClick={() => setSelected(r)}>
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-[13px] text-fg-2">
            <span className="w-1.5 h-1.5 rounded-full bg-ok" />
            No manipulated regions found in this image
          </p>
        )}
      </div>
    </section>
  );
}
