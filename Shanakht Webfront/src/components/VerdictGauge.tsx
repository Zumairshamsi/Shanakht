import { VerdictType } from '../types/forensics';

export function VerdictGauge({ syntheticProbability, size = 144 }: { syntheticProbability: number; verdict: VerdictType; size?: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = Math.max(0, Math.min(100, syntheticProbability));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-fg/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (value / 100) * c}
          className="stroke-accent transition-[stroke-dashoffset] duration-700 ease-[var(--ease)]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[48px] leading-none text-accent-ink tabular-nums">
          {value}
          <span className="text-[24px] text-fg-3">%</span>
        </span>
        <span className="mt-2 text-[12px] text-fg-3">AI likelihood</span>
      </div>
    </div>
  );
}
