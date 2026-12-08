import React from 'react';

interface ViewfinderProps {
  children: React.ReactNode;
  className?: string;
  size?: number;
  inset?: number;
  tone?: 'default' | 'accent';
}

/** Signature detail: thin corner marks that frame a piece of media under inspection */
export function Viewfinder({ children, className = '', size = 12, inset = -6, tone = 'default' }: ViewfinderProps) {
  return (
    <div
      className={`vf ${className}`}
      data-tone={tone}
      style={{ '--vf-size': `${size}px`, '--vf-inset': `${inset}px` } as React.CSSProperties}
    >
      {children}
      <span className="vf-c vf-tl" />
      <span className="vf-c vf-tr" />
      <span className="vf-c vf-bl" />
      <span className="vf-c vf-br" />
    </div>
  );
}
