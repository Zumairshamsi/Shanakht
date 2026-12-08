import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

const STAGES = [
  {
    title: 'Add your reference images',
    summary:
      'In the workspace, upload one or more authentic photos of yourself or the person you want to protect. Shanakht reads their resolution and SHA-256 fingerprint locally to set an identity baseline.',
    details: [
      'References stay separate from suspect media, so baseline and test files never mix',
      'Add, remove or swap references at any time before a check',
    ],
  },
  {
    title: 'Upload the suspect file separately',
    summary:
      'Submit the image, video or audio recording you received or found online. Shanakht reads its container headers, dimensions, duration or decoded waveform in your browser.',
    details: [
      'PNG, JPG, WEBP, MP4, WEBM, MOV, WAV, MP3, M4A and OGG',
      'A SHA-256 hash is computed for tamper-evident reports',
    ],
  },
  {
    title: 'Two kinds of inspection',
    summary:
      'Every file is checked for synthetic artifacts on its own. When references are loaded, it is also checked for identity consistency with them.',
    details: [
      'Images: upsampling patterns, sensor noise, lighting and reflections, EXIF and C2PA credentials',
      'Video: facial landmark drift between frames, lip-sync offset, compression residuals',
      'Audio: vocoder phase artifacts, pitch and breathing cadence, room noise floor',
    ],
  },
  {
    title: 'A calibrated verdict with evidence',
    summary:
      'Instead of a bare fake or real label, Shanakht gives an AI likelihood with a confidence interval, anomaly regions or timeline moments, and a table of every detector score.',
    details: [],
    scale: true,
  },
];

const BANDS = [
  { range: '0–32%', label: 'Likely authentic', width: 33, tone: 'bg-ok' },
  { range: '33–64%', label: 'Inconclusive', width: 32, tone: 'bg-warn' },
  { range: '65–100%', label: 'Likely AI-generated', width: 35, tone: 'bg-bad' },
];

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-[1216px] px-6 md:px-16 py-20 md:py-28">
      <header className="flex flex-col gap-4 max-w-[640px]">
        <h1 className="font-display text-[52px] md:text-[72px] leading-[1.0] tracking-[-0.01em] text-accent-ink">
          How Shanakht works
        </h1>
        <p className="text-[17px] md:text-[20px] leading-[1.4] text-fg-2">
          From your reference images to a verdict you can explain
        </p>
      </header>

      <ol className="mt-16 md:mt-20">
        {STAGES.map((stage, i) => (
          <li
            key={stage.title}
            className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,560px)] gap-4 md:gap-16 py-10 border-t border-line"
          >
            <div className="flex flex-col gap-2">
              <span className="font-mono text-[13px] text-fg-3 tabular-nums">0{i + 1}</span>
              <h2 className="font-display text-[28px] leading-[1.1]">{stage.title}</h2>
            </div>
            <div className="flex flex-col gap-4">
              <p className="text-[15px] leading-[1.6] text-fg-2">{stage.summary}</p>
              {stage.details.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {stage.details.map((d) => (
                    <li key={d} className="flex items-start gap-3 text-[14px] leading-[1.5] text-fg-2">
                      <Check size={16} strokeWidth={1.5} className="mt-0.5 text-fg-3 shrink-0" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              )}
              {stage.scale && (
                <div className="mt-2">
                  <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
                    {BANDS.map((b) => (
                      <span key={b.range} className={`${b.tone}`} style={{ width: `${b.width}%` }} />
                    ))}
                  </div>
                  <div className="mt-3 flex gap-0.5">
                    {BANDS.map((b) => (
                      <div key={b.range} style={{ width: `${b.width}%` }} className="flex flex-col gap-1 pr-2">
                        <span className="font-mono text-[12px] text-fg tabular-nums">{b.range}</span>
                        <span className="text-[13px] text-fg-2">{b.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      <section className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,560px)] gap-4 md:gap-16 py-10 border-t border-line">
        <h2 className="font-display text-[28px] leading-[1.1]">Reading the scores</h2>
        <p className="text-[15px] leading-[1.6] text-fg-2">
          Heavy recompression on social platforms and low-light capture add noise that lowers confidence. Scores are evidence to weigh alongside the source, not legal proof. In this preview, hashing and metadata or waveform extraction run in your browser, while detector inference is simulated.
        </p>
      </section>

      <div className="pt-10 border-t border-line flex flex-wrap gap-3">
        <Link to="/login?mode=register" className="btn btn-lg btn-primary">
          Create account
        </Link>
        <Link to="/login" className="btn btn-lg btn-secondary">
          Sign in
        </Link>
      </div>
    </div>
  );
}
