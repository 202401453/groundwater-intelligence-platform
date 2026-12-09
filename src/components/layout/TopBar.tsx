import { CloudRain, FileDown, Menu, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Badge } from '../common/Badge';
import { Breadcrumbs } from '../common/Breadcrumbs';
import { InfoTooltip } from '../common/InfoTooltip';

const ROUTE_META: Record<string, { title: string; tag: string }> = {
  '/': { title: 'Overview Dashboard', tag: 'Aquifer Telemetry' },
  '/explorer': { title: 'Groundwater Data Explorer', tag: 'Record Query' },
  '/historical': { title: 'Historical Analysis', tag: 'Hydrograph Trends' },
  '/map': { title: 'Groundwater Map', tag: 'Spatial Atlas' },
  '/predictions': { title: 'ML Predictions', tag: 'Forecast Studio' },
  '/reports': { title: 'Reports & Downloads', tag: 'Publication Center' },
};

export function TopBar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const location = useLocation();
  const current = ROUTE_META[location.pathname] ?? ROUTE_META['/'];

  const breadcrumbs =
    location.pathname === '/'
      ? [{ label: 'Platform' }, { label: 'Overview Dashboard' }]
      : [{ label: 'Platform', to: '/' }, { label: current.title }];

  return (
    <header className="sticky top-0 z-30 bg-white/84 backdrop-blur-md border-b border-[#CFE0E8]">
      {/* Subtle earthy-to-aquatic geological strata hairline */}
      <div className="h-1 w-full bg-gradient-to-r from-[#175A8C] via-[#1B8E99] via-[#218663] to-[#B58952]" />

      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-[#465E6E] hover:bg-[#EAF4F9] hover:text-[#152836] cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex items-center gap-2.5">
            <Breadcrumbs items={breadcrumbs} />
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#E8F4FA] via-[#E9F7F3] to-[#F1EEFB] border border-[#CFE2EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#1A5C92]">
              <Sparkles className="h-3 w-3 text-[#17898D]" />
              {current.tag}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-[#F5FAF6] border border-[#CCE4D4] px-2.5 py-1 text-[11px] font-medium text-[#2A684C]">
            <CloudRain className="h-3.5 w-3.5 text-[#1F8363]" />
            2023–2025 · 5 States
          </span>

          <div className="flex items-center gap-1.5">
            <Badge variant="mint">
              <span className="sm:hidden">CSV Dataset</span>
              <span className="hidden sm:inline">2.98M Observation Dataset</span>
            </Badge>
            <InfoTooltip
              title="Groundwater Dataset Coverage"
              content="Powered by pre-aggregated monthly & station telemetry from groundwater_best_5states_3yrs.csv covering Assam, Chandigarh, Gujarat, Puducherry, and Telangana (2023–2025)."
            />
          </div>

          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-xl bg-gradient-to-r from-[#165486] via-[#187D8C] to-[#1E9586] text-xs font-semibold text-white shadow-[0_2px_8px_rgba(23,90,140,0.22)] hover:-translate-y-0.5 hover:shadow-[0_4px_14px_rgba(23,90,140,0.3)] transition-all duration-150"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Export Center</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
