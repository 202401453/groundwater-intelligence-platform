import React from 'react';
import { InfoTooltip } from './InfoTooltip';

export type MetricCardTone =
  | 'navy'
  | 'teal'
  | 'sky'
  | 'aqua'
  | 'mint'
  | 'seafoam'
  | 'lavender'
  | 'periwinkle'
  | 'sage'
  | 'peach'
  | 'apricot'
  | 'cream'
  | 'sand'
  | 'amber'
  | 'rust';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  tooltip?: string;
  accent?: MetricCardTone;
  icon?: React.ReactNode;
}

const TONE_STYLES: Record<
  MetricCardTone,
  { card: string; iconBox: string; valueColor: string; bar: string }
> = {
  navy: {
    card: 'bg-gradient-to-br from-[#E8F2FA] via-[#F6FAFD] to-white border-[#C5DBE9]',
    iconBox: 'bg-[#D3E6F6] text-[#175A8C]',
    valueColor: 'text-[#134168]',
    bar: 'bg-[#175A8C]',
  },
  sky: {
    card: 'bg-gradient-to-br from-[#E4F3FC] via-[#F4FAFE] to-white border-[#BFE0F4]',
    iconBox: 'bg-[#CCE9FA] text-[#1A659E]',
    valueColor: 'text-[#134C7A]',
    bar: 'bg-[#2884C2]',
  },
  aqua: {
    card: 'bg-gradient-to-br from-[#E0F7F7] via-[#F3FCFC] to-white border-[#B9E5E5]',
    iconBox: 'bg-[#C4EEEE] text-[#157D82]',
    valueColor: 'text-[#0E5D61]',
    bar: 'bg-[#1B8E99]',
  },
  teal: {
    card: 'bg-gradient-to-br from-[#E2F5F2] via-[#F3FCFA] to-white border-[#BCE3DC]',
    iconBox: 'bg-[#C8ECE6] text-[#157874]',
    valueColor: 'text-[#105955]',
    bar: 'bg-[#157874]',
  },
  mint: {
    card: 'bg-gradient-to-br from-[#E2F7EC] via-[#F3FCF8] to-white border-[#BAE5CF]',
    iconBox: 'bg-[#C5EED9] text-[#1B7556]',
    valueColor: 'text-[#12563F]',
    bar: 'bg-[#218663]',
  },
  seafoam: {
    card: 'bg-gradient-to-br from-[#E4F7F1] via-[#F4FCFA] to-white border-[#BDE5D9]',
    iconBox: 'bg-[#C8EFE2] text-[#1A7A68]',
    valueColor: 'text-[#145E50]',
    bar: 'bg-[#25A097]',
  },
  lavender: {
    card: 'bg-gradient-to-br from-[#EFEBFB] via-[#F9F7FE] to-white border-[#D6CDF0]',
    iconBox: 'bg-[#E1D8F8] text-[#564495]',
    valueColor: 'text-[#423275]',
    bar: 'bg-[#6D5BB2]',
  },
  periwinkle: {
    card: 'bg-gradient-to-br from-[#ECF1FC] via-[#F7F9FE] to-white border-[#CBD8F2]',
    iconBox: 'bg-[#D7E3FA] text-[#3B5CA3]',
    valueColor: 'text-[#2B457D]',
    bar: 'bg-[#4E74C4]',
  },
  sage: {
    card: 'bg-gradient-to-br from-[#E7F4EA] via-[#F6FBF7] to-white border-[#C4DFC9]',
    iconBox: 'bg-[#CFEAD5] text-[#2B6B4D]',
    valueColor: 'text-[#1F503B]',
    bar: 'bg-[#3B7C5C]',
  },
  peach: {
    card: 'bg-gradient-to-br from-[#FCEEE5] via-[#FFF9F4] to-white border-[#F1D2BE]',
    iconBox: 'bg-[#F7D9C5] text-[#A85328]',
    valueColor: 'text-[#87401D]',
    bar: 'bg-[#C66B3D]',
  },
  apricot: {
    card: 'bg-gradient-to-br from-[#FEF3E6] via-[#FFF9F2] to-white border-[#F1DAB9]',
    iconBox: 'bg-[#FAE3C4] text-[#9E5F1A]',
    valueColor: 'text-[#7A4710]',
    bar: 'bg-[#CC832D]',
  },
  cream: {
    card: 'bg-gradient-to-br from-[#FAF2E2] via-[#FEFBF4] to-white border-[#E5D6B9]',
    iconBox: 'bg-[#EFE0C3] text-[#7D5B34]',
    valueColor: 'text-[#5A4021]',
    bar: 'bg-[#A98456]',
  },
  sand: {
    card: 'bg-gradient-to-br from-[#F5EBD7] via-[#FCF7EE] to-white border-[#DFCCA8]',
    iconBox: 'bg-[#EAD8B6] text-[#755430]',
    valueColor: 'text-[#553B1E]',
    bar: 'bg-[#8F6940]',
  },
  amber: {
    card: 'bg-gradient-to-br from-[#FDF4E5] via-[#FFF9F0] to-white border-[#F0D7AF]',
    iconBox: 'bg-[#FAE5BE] text-[#965C10]',
    valueColor: 'text-[#764609]',
    bar: 'bg-[#C48229]',
  },
  rust: {
    card: 'bg-gradient-to-br from-[#FCEEE9] via-[#FFF8F6] to-white border-[#ECC8C0]',
    iconBox: 'bg-[#F7D9D1] text-[#9E382B]',
    valueColor: 'text-[#7D2A20]',
    bar: 'bg-[#BD4A3A]',
  },
};

export function MetricCard({
  label,
  value,
  unit,
  subtext,
  tooltip,
  accent = 'sky',
  icon,
}: MetricCardProps) {
  const style = TONE_STYLES[accent];

  return (
    <div
      className={`relative rounded-2xl border px-4 py-3.5 flex flex-col justify-between card-soft-shadow card-hover-lift ${style.card}`}
    >
      <div
        className={`absolute top-0 inset-x-3 h-1 rounded-b-full ${style.bar} opacity-80`}
      />

      <div className="flex items-start justify-between gap-2 pt-0.5">
        <span className="text-xs font-medium text-[#455D6C] flex items-center gap-1.5 leading-snug">
          {label}
          {tooltip && <InfoTooltip title={label} content={tooltip} />}
        </span>
        {icon && (
          <span
            className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${style.iconBox}`}
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline gap-1.5">
        <span
          className={`text-xl sm:text-[22px] font-bold font-display tabular-nums tracking-tight leading-none ${style.valueColor}`}
        >
          {value}
        </span>
        {unit && (
          <span className="text-xs font-medium text-[#697F8D]">{unit}</span>
        )}
      </div>

      {subtext && (
        <p className="mt-2 text-xs text-[#607685] truncate" title={subtext}>
          {subtext}
        </p>
      )}
    </div>
  );
}
