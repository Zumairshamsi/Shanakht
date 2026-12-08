const INK = '#2946d6';

/** Reference portrait drawn as a cobalt line engraving, used for sample references and previews */
export function referencePortrait(variant: 'front' | 'daylight' = 'front'): string {
  const angle = variant === 'front' ? 35 : -35;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
    <defs>
      <pattern id="a" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><line x1="0" y1="0" x2="0" y2="5" stroke="${INK}" stroke-width="1.1"/></pattern>
      <pattern id="b" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><line x1="0" y1="0" x2="0" y2="3" stroke="${INK}" stroke-width="1.2"/></pattern>
    </defs>
    <rect width="320" height="320" fill="${variant === 'front' ? '#e6eaf4' : '#eef1f8'}"/>
    <path d="M70 320 C74 236 112 206 160 206 C208 206 246 236 250 320 Z" fill="url(#a)" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="160" cy="128" rx="50" ry="60" fill="#f4f6fb" stroke="${INK}" stroke-width="2"/>
    <path d="M110 118 C110 62 210 62 210 118 C198 90 122 90 110 118 Z" fill="url(#b)" stroke="${INK}" stroke-width="2"/>
    <circle cx="142" cy="126" r="4" fill="${INK}"/>
    <circle cx="178" cy="126" r="4" fill="${INK}"/>
    <path d="M146 156 Q160 164 174 156" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
