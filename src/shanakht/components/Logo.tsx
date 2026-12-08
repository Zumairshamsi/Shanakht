/** Flat mark: viewfinder corners around a point of focus, drawn in the current text color */
export function ShanakhtMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M1.75 6V2.75a1 1 0 0 1 1-1H6M12 1.75h3.25a1 1 0 0 1 1 1V6M16.25 12v3.25a1 1 0 0 1-1 1H12M6 16.25H2.75a1 1 0 0 1-1-1V12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="9" cy="9" r="2.25" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const lg = size === 'lg';
  return (
    <span className={`inline-flex items-center text-accent-ink ${lg ? 'gap-2.5' : 'gap-2'}`}>
      <ShanakhtMark size={lg ? 22 : 18} />
      <span className={`font-display leading-none ${lg ? 'text-[32px]' : 'text-[24px]'}`}>Shanakht</span>
    </span>
  );
}
