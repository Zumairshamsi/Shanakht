import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ForensicReport, TimelineMarker } from '../../types/forensics';
import { Viewfinder } from '../Viewfinder';
import { InspectorHeader, MarkerList, formatSeconds, scoreFill } from './shared';

export function VideoInspector({ report }: { report: ForensicReport }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const duration = report.metadata.durationSeconds ?? 14;
  const markers = report.timelineMarkers ?? [];
  const curve = report.timelineCurve ?? [];
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [active, setActive] = useState<TimelineMarker | null>(markers[0] ?? null);

  // Sample cases have no video file, so playback advances a simulated clock
  useEffect(() => {
    if (report.mediaUrl || !isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((t) => {
        const next = t + 0.2;
        if (next >= duration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [isPlaying, report.mediaUrl, duration]);

  const seekTo = (s: number, marker?: TimelineMarker) => {
    setCurrentTime(s);
    if (marker) setActive(marker);
    if (videoRef.current) videoRef.current.currentTime = s;
  };

  const progress = Math.min(100, (currentTime / Math.max(1, duration)) * 100);

  return (
    <section className="panel overflow-hidden">
      <InspectorHeader title="Video">
        <span className="font-mono text-[12px] text-fg-3 tabular-nums">
          {formatSeconds(currentTime)} / {formatSeconds(duration)}
        </span>
      </InspectorHeader>

      <div className="bg-canvas px-6 py-8">
        {report.mediaUrl ? (
          <Viewfinder>
            <video
              ref={videoRef}
              src={report.mediaUrl}
              controls
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="block w-full max-h-[360px] rounded-lg bg-black"
            />
          </Viewfinder>
        ) : (
          <div className="flex flex-col gap-4">
            <Viewfinder>
              <div className="relative aspect-video rounded-lg bg-surface border border-line flex flex-col items-center justify-center gap-3">
                <svg width="96" height="112" viewBox="0 0 96 112" fill="none" aria-hidden="true" className="text-fg-3">
                  <ellipse cx="48" cy="56" rx="40" ry="50" stroke="currentColor" strokeDasharray="3 4" />
                  <circle cx="33" cy="48" r="3" fill="currentColor" />
                  <circle cx="63" cy="48" r="3" fill="currentColor" />
                  <path d="M36 78 Q48 86 60 78" stroke="currentColor" />
                </svg>
                <p className="font-mono text-[12px] text-fg-3 tabular-nums">
                  Landmark tracking · {report.metadata.width ?? 1280} × {report.metadata.height ?? 720} · {formatSeconds(currentTime)}
                </p>
              </div>
            </Viewfinder>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setIsPlaying((p) => !p)} className="btn btn-sm btn-secondary">
                {isPlaying ? <Pause size={16} strokeWidth={1.5} /> : <Play size={16} strokeWidth={1.5} />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={currentTime}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                className="flex-1 cursor-pointer"
                aria-label="Seek"
              />
            </div>
          </div>
        )}
      </div>

      <div className="px-5 py-5 border-t border-line flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between text-[12px] text-fg-3">
            <span>Anomaly score over time</span>
            <span>Select a bar to jump there</span>
          </div>
          <div className="relative h-20 flex items-end gap-1">
            {curve.map((val, i) => {
              const t = (i / Math.max(1, curve.length - 1)) * duration;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => seekTo(Number(t.toFixed(1)))}
                  style={{ height: `${Math.max(8, val)}%` }}
                  title={`${t.toFixed(1)} s · ${val}%`}
                  aria-label={`Jump to ${t.toFixed(1)} seconds, score ${val}%`}
                  className={`flex-1 rounded-sm cursor-pointer hover:opacity-80 transition-opacity ${scoreFill(val)}`}
                />
              );
            })}
            <span className="absolute inset-y-0 w-px bg-fg pointer-events-none" style={{ left: `${progress}%` }} />
          </div>
          <div className="flex justify-between font-mono text-[11px] text-fg-3 tabular-nums">
            <span>0.0 s</span>
            <span>{formatSeconds(duration)}</span>
          </div>
        </div>

        <MarkerList markers={markers} active={active} onSelect={(m) => seekTo(m.timeSeconds, m)} emptyText="No temporal anomalies found in this video" />
      </div>
    </section>
  );
}
