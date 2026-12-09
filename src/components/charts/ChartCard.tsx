import React from 'react';
import { Card, CardTone } from '../common/Card';
import { InfoTooltip } from '../common/InfoTooltip';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  unitBadge?: string;
  tooltip?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  heightClass?: string;
  empty?: boolean;
  emptyMessage?: string;
  footerNote?: string;
  tone?: CardTone;
  accentDotColor?: string;
}

const BADGE_TONE_CLASSES: Record<CardTone, string> = {
  white: 'bg-[#EEF5F9] border-[#CFE1EC] text-[#175A8C]',
  ocean: 'bg-[#E3F2FC] border-[#C2DFF2] text-[#175A8C]',
  aqua: 'bg-[#E0F7F6] border-[#BCE5E3] text-[#14797D]',
  mint: 'bg-[#E3F7ED] border-[#BEE5D2] text-[#1B7556]',
  lavender: 'bg-[#EFEBFB] border-[#D5CEF0] text-[#564495]',
  sage: 'bg-[#E8F4EB] border-[#C5DFCA] text-[#29694D]',
  peach: 'bg-[#FCEEE4] border-[#F0D1BC] text-[#A85328]',
  cream: 'bg-[#FAF3E4] border-[#E5D7BF] text-[#705333]',
  sand: 'bg-[#F5EBD7] border-[#DFCCA8] text-[#755430]',
  'ocean-mint': 'bg-[#E5F6F5] border-[#C1E4E1] text-[#166E6D]',
  'lavender-aqua': 'bg-[#EDF3FC] border-[#CBD8F0] text-[#3B5998]',
  'cream-sage': 'bg-[#F1F6EA] border-[#D2DFC6] text-[#3B6644]',
  'sand-aqua': 'bg-[#EFF5EC] border-[#CFE0D4] text-[#28635A]',
};

export function ChartCard({
  title,
  subtitle,
  unitBadge,
  tooltip,
  headerRight,
  children,
  heightClass = 'h-72',
  empty = false,
  emptyMessage = 'No observations available for this chart under the active filters.',
  footerNote,
  tone = 'white',
  accentDotColor = '#17898D',
}: ChartCardProps) {
  return (
    <Card tone={tone} hoverable className="flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-white"
              style={{ backgroundColor: accentDotColor }}
            />
            <h3 className="text-sm font-semibold text-[#152836] truncate">
              {title}
            </h3>
            {tooltip && <InfoTooltip title={title} content={tooltip} />}
            {unitBadge && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${BADGE_TONE_CLASSES[tone]}`}
              >
                {unitBadge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-[#5E7483] mt-0.5">{subtitle}</p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      {empty ? (
        <div
          className={`${heightClass} flex items-center justify-center rounded-xl border border-dashed border-[#C8DCE7] bg-white/75 px-4 text-center`}
        >
          <p className="text-xs text-[#617684] max-w-xs">{emptyMessage}</p>
        </div>
      ) : (
        <div className={`${heightClass} w-full min-w-0`}>{children}</div>
      )}

      {footerNote && (
        <p className="mt-2.5 pt-2 border-t border-[#E4EFF4] text-[11px] text-[#5E7483]">
          {footerNote}
        </p>
      )}
    </Card>
  );
}
