import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ForensicReport, TimelineMarker } from '../../types/forensics';
import { InspectorHeader, MarkerList, formatSeconds } from './shared';

export function AudioInspector({ report }: { report: ForensicReport }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const duration = report.metadata.durationSeconds ?? 12;
  const peaks = report.waveformPeaks ?? Array.from({ length: 64 }, () => 0.45);
  const markers = report.timelineMarkers ?? [];
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [active, setActive] = useState<TimelineMarker | null>(markers[0] ?? null);

  useEffect(() => {
    if (report.mediaUrl || !isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((t) => {
        const next = t + 0.15;
        if (next >= duration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [isPlaying, report.mediaUrl, duration]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) audioRef.current.pause();
      else void audioRef.current.play();
      return;
    }
    setIsPlaying((p) => !p);
  };

  const seekTo = (s: number, marker?: TimelineMarker) => {
    setCurrentTime(s);
    if (marker) setActive(marker);
    if (audioRef.current) audioRef.current.currentTime = s;
  };

  const progress = Math.min(100, (currentTime / Math.max(1, duration)) * 100);

  return (
    <section className="panel overflow-hidden">
      <InspectorHeader title="Audio">
        <span className="font-mono text-[12px] text-fg-3 tabular-nums">
          {formatSeconds(currentTime)} / {formatSeconds(duration)}
          {report.metadata.sampleRate ? ` · ${(report.metadata.sampleRate / 1000).toFixed(1)} kHz` : ''}
        </span>
      </InspectorHeader>

      {report.mediaUrl && (
        <audio
          ref={audioRef}
          src={report.mediaUrl}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

      <div className="bg-canvas px-6 py-8 flex flex-col gap-5">
        <div className="relative h-32 flex items-center gap-[3px]">
          {peaks.map((peak, i) => {
            const t = (i / Math.max(1, peaks.length - 1)) * duration;
            const flagged = markers.some((m) => t >= m.timeSeconds && t <= (m.endSeconds ?? m.timeSeconds + 1.5));
            const played = (i / peaks.length) * 100 <= progress;
            const tone = flagged ? (played ? 'bg-bad' : 'bg-bad/45') : played ? 'bg-fg' : 'bg-fg/20';
            return (
              <button
                key={i}
                type="button"
                onClick={() => seekTo(Number(t.toFixed(1)))}
                style={{ height: `${Math.max(8, Math.round(peak * 100))}%` }}
                aria-label={`Jump to ${t.toFixed(1)} seconds`}
                className={`flex-1 rounded-full cursor-pointer transition-colors ${tone}`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={togglePlay} className="btn btn-sm btn-secondary">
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
          <span className="hidden sm:flex items-center gap-2 text-[12px] text-fg-3">
            <span className="w-1.5 h-1.5 rounded-full bg-bad" />
            Flagged segment
          </span>
        </div>
      </div>

      <div className="px-5 py-5 border-t border-line">
        <MarkerList markers={markers} active={active} onSelect={(m) => seekTo(m.timeSeconds, m)} emptyText="No synthetic voice artifacts found in this recording" />
      </div>
    </section>
  );
}
