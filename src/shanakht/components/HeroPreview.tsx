import { Viewfinder } from './Viewfinder';
import { SAMPLE_CASES } from '../data/sampleCases';
import { referencePortrait } from '../data/portraits';

const suspect = SAMPLE_CASES[0].report;

const REFERENCES = [
  { name: 'reference_front.jpg', meta: '1024 × 1024', src: referencePortrait('front') },
  { name: 'reference_daylight.jpg', meta: '1200 × 1200', src: referencePortrait('daylight') },
];

const CHECKED = [
  { name: 'executive_headshot_v4.png', score: 91, active: true },
  { name: 'urgent_wire_voicemail.wav', score: 94 },
  { name: 'field_interview_cam_a.mp4', score: 14 },
];

const SIGNALS = [
  { label: 'Diffusion upsampling grid', value: 94 },
  { label: 'Corneal reflections', value: 88 },
  { label: 'EXIF and C2PA credentials', value: 85 },
  { label: 'Match with references', value: 31, neutral: true },
];

function toneFor(score: number) {
  if (score >= 65) return 'bg-bad';
  if (score > 32) return 'bg-warn';
  return 'bg-ok';
}

/** Product window that rises out of the hero: a real report comparing a suspect portrait with two references */
export function HeroPreview() {
  return (
    <div className="w-full rounded-[14px] bg-surface border border-line shadow-[var(--shadow-window)] overflow-hidden text-left">
      <div className="relative h-11 px-4 flex items-center border-b border-line">
        <div className="flex gap-2" aria-hidden="true">
          <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
          <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
          <span className="w-3 h-3 rounded-full bg-[#28c840]" />
        </div>
        <p className="absolute inset-x-0 text-center text-[13px] text-fg-2 pointer-events-none">Shanakht</p>
      </div>

      <div className="grid md:grid-cols-[208px_minmax(0,1fr)_280px] min-h-[540px]">
        <aside className="hidden md:flex flex-col gap-6 p-3 border-r border-line">
          <div>
            <p className="px-2 pb-2 text-[12px] text-fg-3">References</p>
            {REFERENCES.map((ref) => (
              <div key={ref.name} className="h-12 px-2 flex items-center gap-3 rounded-lg">
                <img src={ref.src} alt="" className="w-8 h-8 rounded-md object-cover" />
                <div className="min-w-0">
                  <p className="text-[13px] text-fg truncate">{ref.name}</p>
                  <p className="font-mono text-[11px] text-fg-3 tabular-nums">{ref.meta}</p>
                </div>
              </div>
            ))}
          </div>
          <div>
            <p className="px-2 pb-2 text-[12px] text-fg-3">Checked</p>
            {CHECKED.map((item) => (
              <div
                key={item.name}
                className={`h-8 px-2 flex items-center gap-2 rounded-lg ${
                  item.active ? 'bg-fg/[0.07] shadow-[inset_0_0_0_1px_var(--line)]' : ''
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${toneFor(item.score)}`} />
                <span className={`text-[13px] truncate ${item.active ? 'text-fg' : 'text-fg-2'}`}>{item.name}</span>
                <span className="ml-auto font-mono text-[11px] text-fg-3 tabular-nums">{item.score}%</span>
              </div>
            ))}
          </div>
        </aside>

        <div className="p-5 md:p-6 flex flex-col gap-4 md:border-r border-line">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[15px] text-fg truncate">{suspect.metadata.fileName}</p>
            <p className="font-mono text-[12px] text-fg-3 tabular-nums shrink-0">PNG · 1024 × 1024</p>
          </div>
          <Viewfinder className="mx-2 mt-2">
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-canvas">
              <img src={suspect.mediaUrl} alt="Suspect portrait under inspection" className="w-full h-full object-cover" />
              <div className="absolute left-[39%] top-[36%] w-[22%] h-[14%] rounded-md border border-bad bg-bad/10" />
              <span className="absolute left-[39%] top-[calc(50%+6px)] px-1.5 h-5 inline-flex items-center rounded bg-canvas/90 border border-line font-mono text-[11px] text-fg">
                Catchlight asymmetry
              </span>
            </div>
          </Viewfinder>
        </div>

        <div className="p-5 md:p-6 flex flex-col gap-6 border-t md:border-t-0 border-line">
          <div>
            <p className="text-[13px] text-fg-2">AI likelihood</p>
            <p className="mt-2 font-display text-[72px] leading-[0.9] tabular-nums text-accent-ink">
              91<span className="text-[36px] text-fg-3">%</span>
            </p>
            <p className="mt-3 flex items-center gap-2 text-[15px] text-fg"><span className="w-1.5 h-1.5 rounded-full bg-bad" />Likely AI-generated</p>
            <p className="mt-1 font-mono text-[12px] text-fg-3 tabular-nums">±2.8% · 2 references</p>
          </div>
          <div className="flex flex-col gap-4">
            {SIGNALS.map((s) => (
              <div key={s.label} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] text-fg-2">{s.label}</span>
                  <span className="font-mono text-[12px] text-fg tabular-nums">{s.value}%</span>
                </div>
                <div className="h-1 rounded-full bg-fg/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${s.neutral ? 'bg-fg-3' : toneFor(s.value)}`}
                    style={{ width: `${s.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
