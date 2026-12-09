import { CloudRain, Droplets, Sun, Waves } from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

/**
 * Full-page ambient hydrogeological background:
 * combines the pale watershed topographic texture with vector water-level
 * contour isolines and subtle scientific survey ticks.
 */
export function TopographicContourBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Seamless light topographic watershed & river network texture */}
      <div className="absolute inset-0 hydro-topo-texture opacity-[0.26] mix-blend-multiply" />

      {/* Crisp scientific isolines & subsurface strata vector overlay */}
      <svg
        className="absolute inset-0 w-full h-full opacity-55"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Upper river & watershed isolines */}
        <path
          d="M-60 155 C 210 95, 430 250, 740 185 C 1050 120, 1240 225, 1510 150"
          stroke="#7DC5DD"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />
        <path
          d="M-60 190 C 230 130, 455 285, 765 220 C 1075 155, 1265 260, 1510 185"
          stroke="#8AD5BF"
          strokeWidth="1.1"
          strokeOpacity="0.45"
        />

        {/* Lower geological bedding & aquifer contour waves */}
        <path
          d="M-60 695 C 270 615, 535 765, 860 675 C 1150 595, 1310 680, 1510 630"
          stroke="#D7BE94"
          strokeWidth="1.3"
          strokeOpacity="0.52"
        />
        <path
          d="M-60 735 C 295 655, 560 805, 885 715 C 1175 635, 1335 720, 1510 670"
          stroke="#75C8C5"
          strokeWidth="1.2"
          strokeOpacity="0.48"
        />
        <path
          d="M-60 775 C 320 695, 585 845, 910 755 C 1200 675, 1360 760, 1510 710"
          stroke="#95C5DF"
          strokeWidth="1.1"
          strokeOpacity="0.42"
        />

        {/* Faint hydrological station survey rings */}
        <circle
          cx="1275"
          cy="145"
          r="180"
          stroke="#89CDD4"
          strokeWidth="1"
          strokeDasharray="6 6"
          strokeOpacity="0.38"
        />
        <circle
          cx="1275"
          cy="145"
          r="118"
          stroke="#D4BE98"
          strokeWidth="1"
          strokeOpacity="0.42"
        />
        <circle
          cx="175"
          cy="760"
          r="140"
          stroke="#8FD4BE"
          strokeWidth="1"
          strokeDasharray="4 6"
          strokeOpacity="0.38"
        />
      </svg>
    </div>
  );
}

/**
 * Flowing multi-layered geological & water waves for section headers.
 */
export function HeroWaveLayer({
  variant = 'ocean',
}: {
  variant?: 'ocean' | 'mint' | 'lavender' | 'sage' | 'cream';
}) {
  const colors =
    variant === 'mint'
      ? { strata: '#EADCC2', mid: '#B9E6D6', front: '#B7E2EE' }
      : variant === 'lavender'
        ? { strata: '#E8DEC7', mid: '#C1E4ED', front: '#D5CEF2' }
        : variant === 'sage'
          ? { strata: '#EAE0C6', mid: '#C2E2CA', front: '#BCE3E1' }
          : variant === 'cream'
            ? { strata: '#E8D9BC', mid: '#C1E1EC', front: '#C6E7D6' }
            : { strata: '#EDE0C8', mid: '#BBE5DE', front: '#BAE0F3' };

  return (
    <svg
      className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-24 opacity-65"
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0,66 C230,22 440,104 690,56 C920,14 1070,84 1200,50 L1200,120 L0,120 Z"
        fill={colors.strata}
        fillOpacity="0.42"
      />
      <path
        d="M0,84 C270,42 500,112 770,72 C990,40 1110,96 1200,74 L1200,120 L0,120 Z"
        fill={colors.mid}
        fillOpacity="0.48"
      />
      <path
        d="M0,98 C310,72 570,118 890,88 C1045,74 1135,104 1200,92 L1200,120 L0,120 Z"
        fill={colors.front}
        fillOpacity="0.46"
      />
    </svg>
  );
}

/**
 * Interactive-style Subsurface Aquifer Cross-Section & Borehole Monitor
 * visualizing real-time filtered depth metrics (m bgl) across geological strata.
 */
export function AquiferCrossSectionCard({
  avgDepthMbgl,
  shallowestMbgl,
  deepestMbgl,
}: {
  avgDepthMbgl: number;
  shallowestMbgl: number;
  deepestMbgl: number;
}) {
  const clampedRatio = Math.min(1, Math.max(0.15, (avgDepthMbgl - 3) / 25));
  const waterTableY = 82 + clampedRatio * 34;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#C3DCE6] bg-gradient-to-br from-[#FFFFFF] via-[#F2FAF8] to-[#F9F2E4] p-4 card-soft-shadow">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B8E99]">
            Geological Profile &amp; Water Table
          </span>
          <h2 className="text-sm font-semibold text-[#142836]">
            Subsurface Aquifer Cross-Section
          </h2>
        </div>
        <span className="rounded-full bg-gradient-to-r from-[#E1F3FB] via-[#E3F7F0] to-[#F7EFE0] border border-[#BEDCE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#175A8C] tabular-nums">
          Mean {avgDepthMbgl.toFixed(2)} m bgl
        </span>
      </div>

      <div className="rounded-xl overflow-hidden border border-[#CFDCE3] bg-white">
        <svg
          viewBox="0 0 420 176"
          className="w-full h-40 block"
          role="img"
          aria-label="Groundwater aquifer cross-section showing rainfall recharge, soil zone, water table depth, and deep aquifer layers"
        >
          <defs>
            <linearGradient id="skyLayer" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E5F4FC" />
              <stop offset="60%" stopColor="#E9F8F4" />
              <stop offset="100%" stopColor="#FAF4E6" />
            </linearGradient>
            <linearGradient id="vadoseLayer" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5E9D1" />
              <stop offset="100%" stopColor="#EBD6B3" />
            </linearGradient>
            <linearGradient id="aquiferWater" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#56B9DF" stopOpacity="0.84" />
              <stop offset="55%" stopColor="#2FB0AA" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#3DA885" stopOpacity="0.84" />
            </linearGradient>
            <linearGradient id="bedrockLayer" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#DED1BE" />
              <stop offset="50%" stopColor="#D4DCE6" />
              <stop offset="100%" stopColor="#E3D7C5" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="420" height="58" fill="url(#skyLayer)" />

          {/* Rain Cloud & Percolation Rainfall */}
          <path
            d="M52 24 C45 24 40 19 42 13 C44 8 50 7 54 10 C57 5 66 5 70 10 C76 9 82 14 81 20 C81 23 78 24 74 24 Z"
            fill="#FFFFFF"
            stroke="#AED6EA"
            strokeWidth="1.2"
          />
          <g stroke="#298AB8" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.7">
            <line x1="48" y1="29" x2="45" y2="39" />
            <line x1="58" y1="31" x2="55" y2="41" />
            <line x1="68" y1="28" x2="65" y2="38" />
            <line x1="76" y1="32" x2="73" y2="42" />
          </g>

          {/* Catchment Hills & River Valley */}
          <path
            d="M0 58 Q90 36 185 52 T345 46 L420 54 L420 58 Z"
            fill="#C7E7D5"
            fillOpacity="0.85"
          />
          <rect x="0" y="54" width="420" height="7" fill="#6BB692" />
          <path
            d="M115 54 Q145 50 175 56 Q200 60 225 54 L225 61 L115 61 Z"
            fill="#3BA7C4"
          />

          {/* Unsaturated Alluvial & Sandy Soil Zone */}
          <rect
            x="0"
            y="61"
            width="420"
            height={waterTableY - 61}
            fill="url(#vadoseLayer)"
          />
          {/* Subtle sedimentary sand grain stipple */}
          <g fill="#A88454" fillOpacity="0.28">
            <circle cx="42" cy="69" r="1" />
            <circle cx="88" cy="74" r="1.2" />
            <circle cx="145" cy="68" r="1" />
            <circle cx="192" cy="75" r="1.1" />
            <circle cx="355" cy="71" r="1.2" />
          </g>

          {/* Saturated Aquifer Zone */}
          <path
            d={`M0 ${waterTableY} Q70 ${waterTableY - 5} 140 ${waterTableY} T280 ${waterTableY} T420 ${waterTableY} L420 144 L0 144 Z`}
            fill="url(#aquiferWater)"
          />
          <path
            d={`M0 ${waterTableY + 12} Q80 ${waterTableY + 7} 160 ${waterTableY + 12} T320 ${waterTableY + 12} T420 ${waterTableY + 10}`}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.48"
            strokeWidth="1.4"
          />

          {/* Confining Earthy Bedrock Strata */}
          <path
            d="M0 144 Q110 137 220 145 T420 141 L420 176 L0 176 Z"
            fill="url(#bedrockLayer)"
          />

          {/* Monitoring Piezometer Borehole */}
          <rect x="308" y="39" width="16" height="17" rx="2" fill="#175A8C" />
          <rect x="312" y="56" width="8" height="76" fill="#FFFFFF" stroke="#175A8C" strokeWidth="1.5" />
          <rect
            x="313.5"
            y={waterTableY}
            width="5"
            height={Math.max(4, 130 - waterTableY)}
            fill="#1B8E99"
          />

          {/* Depth Measurement Bracket (m bgl) */}
          <line
            x1="285"
            y1="57"
            x2="285"
            y2={waterTableY}
            stroke="#175A8C"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <circle cx="285" cy="57" r="2.5" fill="#175A8C" />
          <circle cx="285" cy={waterTableY} r="3" fill="#1B8E99" />

          <text x="16" y="49" fontSize="9.5" fontWeight="600" fill="#255D47">
            Rainfall &amp; River Recharge
          </text>
          <text x="16" y="74" fontSize="9" fontWeight="600" fill="#7B5A2D">
            Unsaturated Soil &amp; Sand Strata
          </text>
          <text
            x="16"
            y={Math.min(134, waterTableY + 18)}
            fontSize="9.5"
            fontWeight="700"
            fill="#0D4347"
          >
            Aquifer Water Table ({avgDepthMbgl.toFixed(1)} m bgl)
          </text>
          <text x="16" y="164" fontSize="9" fontWeight="600" fill="#5D4B37">
            Deep Confining Bedrock Layer
          </text>
          <rect x="200" y="63" width="78" height="17" rx="4" fill="#FFFFFF" fillOpacity="0.92" />
          <text x="239" y="74.5" textAnchor="middle" fontSize="9" fontWeight="600" fill="#175A8C">
            DTWL (m bgl)
          </text>
        </svg>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#455D6C]">
        <span>
          Shallowest: <strong className="text-[#218663]">{shallowestMbgl.toFixed(1)} m</strong>
        </span>
        <span className="text-[#8F6940] font-medium">
          Alluvial · Basalt · Hard Rock
        </span>
        <span>
          Deepest: <strong className="text-[#A85328]">{deepestMbgl.toFixed(1)} m</strong>
        </span>
      </div>
    </div>
  );
}

/**
 * Compact Hydrogeological Depth Classification Scale bar showing where
 * an observed mean depth (m bgl) sits across aquifer stress thresholds.
 */
export function DepthClassificationStrip({
  averageLevelMbgl,
}: {
  averageLevelMbgl: number;
}) {
  const markerPct = Math.min(96, Math.max(4, (averageLevelMbgl / 30) * 100));

  return (
    <div className="rounded-2xl border border-[#CBE1E6] bg-gradient-to-r from-[#EFF9F4] via-[#F2F9FC] to-[#FAF3E6] px-4 py-3 card-soft-shadow">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
        <span className="font-semibold text-[#142836] inline-flex items-center gap-1.5">
          <Droplets className="h-3.5 w-3.5 text-[#1B8E99]" />
          Aquifer Depth Classification Scale
        </span>
        <span className="text-[#455D6C]">
          Active Network Mean:{' '}
          <strong className="font-mono text-[#175A8C]">
            {formatNumber(averageLevelMbgl)} m bgl
          </strong>
        </span>
      </div>

      <div className="relative h-3 rounded-full overflow-hidden flex border border-white/80 shadow-inner">
        <div className="w-[26.6%] bg-[#7BC8A4]" title="Safe: < 8 m bgl" />
        <div className="w-[23.4%] bg-[#68C2BE]" title="Moderate: 8 – 14.9 m bgl" />
        <div className="w-[23.3%] bg-[#E0B16B]" title="Semi-Critical: 15 – 21.9 m bgl" />
        <div className="w-[26.7%] bg-[#D68576]" title="Critical: >= 22 m bgl" />
        <div
          className="absolute top-0 bottom-0 w-1 bg-[#142836] ring-2 ring-white rounded-full"
          style={{ left: `calc(${markerPct}% - 2px)` }}
          title={`Current average: ${averageLevelMbgl.toFixed(2)} m bgl`}
        />
      </div>

      <div className="mt-1.5 grid grid-cols-4 text-[10.5px] font-medium text-[#455D6C]">
        <span className="text-[#1F6A4A]">Safe (&lt;8 m)</span>
        <span className="text-[#166D69] text-center">Moderate (8–15 m)</span>
        <span className="text-[#8B5D16] text-center">Semi-Critical (15–22 m)</span>
        <span className="text-[#96382B] text-right">Critical (&ge;22 m)</span>
      </div>
    </div>
  );
}

/**
 * 4-Season Monsoon Hydrological Cycle Strip for Historical Analysis.
 */
export function MonsoonHydroCycleStrip() {
  const stages = [
    {
      season: 'Winter (Feb)',
      role: 'Post-monsoon baseflow stability',
      bg: 'from-[#E5F4FC] to-[#F4FAFE] border-[#C3E0F2]',
      text: 'text-[#175A8C]',
      icon: Waves,
    },
    {
      season: 'Pre-Monsoon (May)',
      role: 'Peak summer abstraction drawdown',
      bg: 'from-[#FAF1E0] to-[#FEF9EF] border-[#E7D4B2]',
      text: 'text-[#8C5E28]',
      icon: Sun,
    },
    {
      season: 'Monsoon (Aug)',
      role: 'Rainfall percolation & river recharge',
      bg: 'from-[#E2F7F6] to-[#F3FCFB] border-[#BCE4E2]',
      text: 'text-[#157874]',
      icon: CloudRain,
    },
    {
      season: 'Post-Monsoon (Nov)',
      role: 'Shallowest seasonal aquifer recovery',
      bg: 'from-[#E4F6EC] to-[#F4FBF7] border-[#BFE3CE]',
      text: 'text-[#217B5A]',
      icon: Droplets,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {stages.map((st) => {
        const Icon = st.icon;
        return (
          <div
            key={st.season}
            className={`rounded-2xl border bg-gradient-to-br px-3.5 py-2.5 flex items-center gap-3 card-soft-shadow ${st.bg}`}
          >
            <span
              className={`h-8 w-8 rounded-xl bg-white/90 border border-white flex items-center justify-center shrink-0 ${st.text}`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className={`text-xs font-bold ${st.text}`}>{st.season}</p>
              <p className="text-[11px] text-[#455D6C] truncate">{st.role}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Vertical Borehole / Piezometer Forecast Gauge comparing observed vs predicted depth.
 */
export function BoreholeComparisonVisual({
  wellDepthMeters,
  currentLevelMbgl,
  projectedLevelMbgl,
}: {
  wellDepthMeters: number;
  currentLevelMbgl: number;
  projectedLevelMbgl: number;
}) {
  const maxDepth = Math.max(wellDepthMeters, currentLevelMbgl + 5, projectedLevelMbgl + 5, 40);
  const currentPct = Math.min(92, Math.max(10, (currentLevelMbgl / maxDepth) * 100));
  const projectedPct = Math.min(92, Math.max(10, (projectedLevelMbgl / maxDepth) * 100));

  return (
    <div className="rounded-xl border border-[#DCE5EB] bg-gradient-to-br from-[#F7F3EA] via-[#F2FAF7] to-[#EEF6FC] p-3 flex items-center gap-3.5">
      <div className="relative w-12 h-24 rounded-lg border-2 border-[#175A8C] bg-[#F5E9D1] overflow-hidden shrink-0">
        {/* Current water column */}
        <div
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#175A8C] via-[#1B8E99] to-[#5CC3CE] opacity-80"
          style={{ top: `${currentPct}%` }}
        />
        {/* Projected horizon water line */}
        <div
          className="absolute inset-x-0 h-0.5 bg-[#B55D30] shadow-xs"
          style={{ top: `${projectedPct}%` }}
          title={`Projected: ${projectedLevelMbgl.toFixed(2)} m bgl`}
        />
      </div>

      <div className="text-xs space-y-1.5 min-w-0">
        <p className="font-semibold text-[#142836]">
          Borehole Column ({wellDepthMeters} m)
        </p>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#1B8E99] shrink-0" />
          <span className="text-[#455D6C]">
            Observed:{' '}
            <strong className="font-mono text-[#175A8C]">
              {currentLevelMbgl.toFixed(2)} m bgl
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 bg-[#B55D30] shrink-0" />
          <span className="text-[#455D6C]">
            Projected:{' '}
            <strong className="font-mono text-[#A85328]">
              {projectedLevelMbgl.toFixed(2)} m bgl
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact decorative wave ribbon used inside the Sidebar bottom panel.
 */
export function SidebarWaveAccent({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`w-full h-10 pointer-events-none ${className}`}
      viewBox="0 0 260 44"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0,22 C50,8 115,34 175,16 C215,4 240,20 260,14 L260,44 L0,44 Z"
        fill="#E8D8BC"
        fillOpacity="0.65"
      />
      <path
        d="M0,30 C60,14 125,40 190,22 C220,14 245,26 260,22 L260,44 L0,44 Z"
        fill="#B6E5EA"
        fillOpacity="0.65"
      />
      <path
        d="M0,36 C75,24 140,44 205,30 C230,24 248,34 260,30 L260,44 L0,44 Z"
        fill="#BFEAD6"
        fillOpacity="0.7"
      />
    </svg>
  );
}
