import React from 'react';

export type CardTone =
  | 'white'
  | 'ocean'
  | 'aqua'
  | 'mint'
  | 'lavender'
  | 'sage'
  | 'peach'
  | 'cream'
  | 'sand'
  | 'ocean-mint'
  | 'lavender-aqua'
  | 'cream-sage'
  | 'sand-aqua';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md';
  tone?: CardTone;
  hoverable?: boolean;
}

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-4 sm:p-5',
};

const TONE_MAP: Record<CardTone, string> = {
  white: 'bg-white/95 border-[#D6E4EC]',
  ocean: 'bg-gradient-to-br from-[#E7F4FC] via-[#F5FAFE] to-[#FFFFFF] border-[#C4DFF0]',
  aqua: 'bg-gradient-to-br from-[#E4F7F6] via-[#F4FCFC] to-[#FFFFFF] border-[#BEE4E3]',
  mint: 'bg-gradient-to-br from-[#E5F7EE] via-[#F4FCF8] to-[#FFFFFF] border-[#BFE6D2]',
  lavender: 'bg-gradient-to-br from-[#EFEBFB] via-[#F8F6FE] to-[#FFFFFF] border-[#D5CCEE]',
  sage: 'bg-gradient-to-br from-[#E9F4EB] via-[#F6FBF7] to-[#FFFFFF] border-[#C6DFCB]',
  peach: 'bg-gradient-to-br from-[#FCF0E5] via-[#FFF9F4] to-[#FFFFFF] border-[#F0D3BF]',
  cream: 'bg-gradient-to-br from-[#F9F2E4] via-[#FEFCF6] to-[#FFFFFF] border-[#E5D6BB]',
  sand: 'bg-gradient-to-br from-[#F6ECD8] via-[#FCF8EF] to-[#FFFFFF] border-[#E0CEAE]',
  'ocean-mint':
    'bg-gradient-to-br from-[#E6F4FC] via-[#ECF9F4] to-[#FFFFFF] border-[#C4E2E4]',
  'lavender-aqua':
    'bg-gradient-to-br from-[#EFEBFB] via-[#EAF7F8] to-[#FFFFFF] border-[#CFD8EE]',
  'cream-sage':
    'bg-gradient-to-br from-[#F8F1E1] via-[#EEF7F0] to-[#FFFFFF] border-[#D5DEC7]',
  'sand-aqua':
    'bg-gradient-to-br from-[#F6EDDB] via-[#EAF7F8] to-[#FFFFFF] border-[#D6DEC9]',
};

export function Card({
  children,
  className = '',
  padding = 'md',
  tone = 'white',
  hoverable = false,
}: CardProps) {
  return (
    <section
      className={`rounded-2xl border backdrop-blur-md card-soft-shadow ${TONE_MAP[tone]} ${PADDING_MAP[padding]} ${
        hoverable ? 'card-hover-lift' : ''
      } ${className}`}
    >
      {children}
    </section>
  );
}
