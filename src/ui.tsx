import React from 'react';

export const C = {
  bg: '#F4F6F8',
  surface: '#FFFFFF',
  ink: '#0F1D2E',
  muted: '#4A5A6A',
  line: '#DCE3EA',
  accent: '#0B6E6E',
  accentDark: '#075E5E',
  accentSoft: '#E3F0EF',
  warn: '#B54708',
  warnSoft: '#FDF1E3',
  good: '#067647',
  dark: '#0C1B2A',
  darkLine: '#22394E',
  darkMuted: '#A9BCC6',
};

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox='0 0 40 40' role='img' aria-label='ReproDossier logo'>
      <rect x='2' y='6' width='24' height='30' rx='4' fill='#0B6E6E' opacity='0.3' />
      <rect x='10' y='3' width='27' height='31' rx='5' fill='#0C1B2A' stroke='#0B6E6E' strokeWidth='2' />
      <path d='M17 12.5l4.2 4.2L30 8.6' fill='none' stroke='#5EEAD4' strokeWidth='3' strokeLinecap='round' strokeLinejoin='round' />
      <line x1='17' y1='22' x2='30' y2='22' stroke='#5EEAD4' strokeWidth='2.4' strokeLinecap='round' opacity='0.75' />
      <line x1='17' y1='27.5' x2='26' y2='27.5' stroke='#5EEAD4' strokeWidth='2.4' strokeLinecap='round' opacity='0.45' />
    </svg>
  );
}

type IconProps = { size?: number; style?: React.CSSProperties };

function SvgIcon({ size = 18, style, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={2}
      strokeLinecap='round'
      strokeLinejoin='round'
      style={style}
      aria-hidden='true'
      focusable='false'
    >
      {children}
    </svg>
  );
}

export const IconCheck = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M20 6L9 17l-5-5' />
  </SvgIcon>
);
export const IconDoc = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z' />
    <path d='M14 3v5h5' />
    <path d='M9 13h6M9 17h4' />
  </SvgIcon>
);
export const IconShield = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z' />
    <path d='M9 12l2 2 4-4' />
  </SvgIcon>
);
export const IconFlask = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M10 3h4M10 3v6l-5.5 9A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3L14 9V3' />
    <path d='M7.5 15h9' />
  </SvgIcon>
);
export const IconLayers = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M12 3l9 5-9 5-9-5z' />
    <path d='M3 13l9 5 9-5' />
  </SvgIcon>
);
export const IconPlay = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M6 4l14 8-14 8z' />
  </SvgIcon>
);
export const IconArrow = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M5 12h14M13 6l6 6-6 6' />
  </SvgIcon>
);
export const IconAlert = (p: IconProps) => (
  <SvgIcon {...p}>
    <path d='M12 3L2 21h20L12 3z' />
    <path d='M12 10v5' />
    <path d='M12 17.6v.4' />
  </SvgIcon>
);

export function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: C.surface,
        border: `1px solid ${C.line}`,
        borderRadius: 16,
        padding: 20,
        boxShadow: '0 1px 2px rgba(15,29,46,0.04)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}
