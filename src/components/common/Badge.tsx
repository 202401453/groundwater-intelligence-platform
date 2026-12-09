import React from 'react';
import { GroundwaterCondition } from '../../types/groundwater';

type BadgeVariant =
  | GroundwaterCondition
  | 'neutral'
  | 'navy'
  | 'teal'
  | 'sky'
  | 'aqua'
  | 'mint'
  | 'lavender'
  | 'sage'
  | 'peach'
  | 'cream'
  | 'sand'
  | 'demo';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  Safe: 'bg-[#E7F5EE] text-[#1E6044] border-[#BEE2CE]',
  Moderate: 'bg-[#E6F4F3] text-[#165C59] border-[#BBE0DD]',
  'Semi-Critical': 'bg-[#FDF4E5] text-[#8E560C] border-[#F0D3A3]',
  Critical: 'bg-[#FCECE9] text-[#963327] border-[#ECC0B9]',
  neutral: 'bg-[#F2F5F7] text-[#4A5E6D] border-[#DCE3E8]',
  navy: 'bg-[#EBF2F8] text-[#1D4E78] border-[#C6D8E8]',
  teal: 'bg-[#E6F5F3] text-[#19726E] border-[#BEE2DF]',
  sky: 'bg-[#E7F3FB] text-[#195685] border-[#C5DFF2]',
  aqua: 'bg-[#E2F7F7] text-[#137C80] border-[#BDE6E6]',
  mint: 'bg-[#E4F6EE] text-[#18684F] border-[#BDE3D2]',
  lavender: 'bg-[#EFEBFB] text-[#524289] border-[#D7CEF0]',
  sage: 'bg-[#E8F3EA] text-[#286148] border-[#C4DEC9]',
  peach: 'bg-[#FCECE1] text-[#9F4E26] border-[#F2CDB4]',
  cream: 'bg-[#F5EFE3] text-[#6B5034] border-[#E3D5BD]',
  sand: 'bg-[#F2E6D1] text-[#6F4E29] border-[#DEC9A4]',
  demo: 'bg-[#F7F5EE] text-[#5B584B] border-[#E2DEC9]',
};

export function Badge({
  variant = 'neutral',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-medium border ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
