import React from 'react';
import { HeroWaveLayer } from '../visuals/HydroVisuals';

export type PageArtworkKey = 'aquifer' | 'monsoon' | 'strata' | 'watershed';

interface PageHeaderProps {
  title: string;
  description: string;
  theme?:
    | 'ocean'
    | 'mint'
    | 'lavender'
    | 'sage'
    | 'cream'
    | 'dashboard'
    | 'explorer'
    | 'historical'
    | 'map'
    | 'predictions'
    | 'reports';
  artwork?: PageArtworkKey;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

const ARTWORK_URL: Record<PageArtworkKey, string> = {
  aquifer: '/images/aquifer-strata-bg.jpg',
  monsoon: '/images/monsoon-hydrology-hero.jpg',
  strata: '/images/subsurface-aquifer-layers.jpg',
  watershed: '/images/watershed-aquifer-basin.jpg',
};

const BANNER_GRADIENTS: Record<string, string> = {
  ocean: 'from-[#E3F3FC] via-[#E8F8F4] to-[#F7EFE0] border-[#C1DCE8]',
  dashboard: 'from-[#E3F3FC] via-[#E8F8F4] to-[#F7EFE0] border-[#C1DCE8]',
  mint: 'from-[#E2F7EE] via-[#E9F6FC] to-[#FAF3E6] border-[#BFE2D4]',
  explorer: 'from-[#E2F7EE] via-[#E9F6FC] to-[#FAF3E6] border-[#BFE2D4]',
  lavender: 'from-[#EFEBFB] via-[#E9F5FC] to-[#EBF9F2] border-[#D3CCEE]',
  historical: 'from-[#EFEBFB] via-[#E9F5FC] to-[#EBF9F2] border-[#D3CCEE]',
  sage: 'from-[#E7F4EC] via-[#F9F4E7] to-[#E8F6F6] border-[#C7DEC9]',
  map: 'from-[#E7F4EC] via-[#F9F4E7] to-[#E8F6F6] border-[#C7DEC9]',
  predictions: 'from-[#FCEEE4] via-[#F3EFFC] to-[#E8F6F9] border-[#ECD0BF]',
  cream: 'from-[#FAF3E6] via-[#EAF5FA] to-[#EDF8F2] border-[#E2D5BE]',
  reports: 'from-[#FAF3E6] via-[#EAF5FA] to-[#EDF8F2] border-[#E2D5BE]',
};

const ICON_GRADIENTS: Record<string, string> = {
  ocean: 'from-[#175A8C] via-[#1B8E99] to-[#218663]',
  dashboard: 'from-[#175A8C] via-[#1B8E99] to-[#218663]',
  mint: 'from-[#197859] via-[#1B8E99] to-[#28A48F]',
  explorer: 'from-[#197859] via-[#1B8E99] to-[#28A48F]',
  lavender: 'from-[#564596] via-[#3B6EB5] to-[#1B8E99]',
  historical: 'from-[#564596] via-[#3B6EB5] to-[#1B8E99]',
  sage: 'from-[#2A6C4F] via-[#1D8783] to-[#175A8C]',
  map: 'from-[#2A6C4F] via-[#1D8783] to-[#175A8C]',
  predictions: 'from-[#B35B30] via-[#6D5BB2] to-[#1B8E99]',
  cream: 'from-[#1D5A88] via-[#1B8E99] to-[#8F6940]',
  reports: 'from-[#1D5A88] via-[#1B8E99] to-[#8F6940]',
};

export function PageHeader({
  title,
  description,
  theme = 'ocean',
  artwork,
  icon,
  badge,
  actions,
}: PageHeaderProps) {
  const waveVariant =
    theme === 'explorer' || theme === 'mint'
      ? 'mint'
      : theme === 'historical' || theme === 'lavender'
        ? 'lavender'
        : theme === 'map' || theme === 'sage'
          ? 'sage'
          : theme === 'reports' || theme === 'cream'
            ? 'cream'
            : 'ocean';

  const resolvedArtwork: PageArtworkKey =
    artwork ??
    (theme === 'historical' || theme === 'lavender'
      ? 'monsoon'
      : theme === 'explorer' || theme === 'mint' || theme === 'predictions'
        ? 'strata'
        : theme === 'map' || theme === 'sage' || theme === 'reports' || theme === 'cream'
          ? 'watershed'
          : 'aquifer');

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br px-5 py-5 sm:py-5.5 card-soft-shadow ${
        BANNER_GRADIENTS[theme] ?? BANNER_GRADIENTS.ocean
      }`}
    >
      {/* Bespoke light hydrogeological illustration blended naturally on the right */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-right-bottom opacity-45"
        style={{ backgroundImage: `url('${ARTWORK_URL[resolvedArtwork]}')` }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/88 via-white/62 to-transparent"
        aria-hidden="true"
      />
      <HeroWaveLayer variant={waveVariant} />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          {icon && (
            <div
              className={`h-11 w-11 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(23,90,140,0.22)] ring-1 ring-inset ring-white/25 ${
                ICON_GRADIENTS[theme] ?? ICON_GRADIENTS.ocean
              }`}
            >
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-[22px] font-bold text-[#142836] tracking-tight font-display">
                {title}
              </h1>
              {badge}
            </div>
            <p className="text-xs sm:text-sm text-[#3E5869] mt-1 leading-relaxed max-w-2xl">
              {description}
            </p>
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </section>
  );
}
