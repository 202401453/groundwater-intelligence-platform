import {
  BarChart3,
  BrainCircuit,
  Database,
  Droplets,
  FileSpreadsheet,
  LayoutDashboard,
  MapPin,
  Waves,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { SidebarWaveAccent } from '../visuals/HydroVisuals';

interface NavItem {
  to: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  activeBg: string;
  activeText: string;
  iconBg: string;
  iconText: string;
  dotHex: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Monitoring & Exploration',
    items: [
      {
        to: '/',
        label: 'Overview Dashboard',
        subtitle: 'Network telemetry',
        icon: LayoutDashboard,
        end: true,
        activeBg: 'bg-gradient-to-r from-[#E2F2FC] via-[#E8F7F7] to-[#FFFFFF]',
        activeText: 'text-[#154B78]',
        iconBg: 'bg-[#D0EAFA]',
        iconText: 'text-[#1A5C92]',
        dotHex: '#2378B5',
      },
      {
        to: '/explorer',
        label: 'Data Explorer',
        subtitle: 'Query & export',
        icon: Database,
        activeBg: 'bg-gradient-to-r from-[#E0F5EC] via-[#EBF9F6] to-[#FFFFFF]',
        activeText: 'text-[#165D47]',
        iconBg: 'bg-[#C9EEDF]',
        iconText: 'text-[#197458]',
        dotHex: '#21906D',
      },
      {
        to: '/historical',
        label: 'Historical Analysis',
        subtitle: 'Multi-year hydrographs',
        icon: BarChart3,
        activeBg: 'bg-gradient-to-r from-[#ECE8FB] via-[#F2F4FC] to-[#FFFFFF]',
        activeText: 'text-[#4D3D88]',
        iconBg: 'bg-[#DDD5F7]',
        iconText: 'text-[#5A489B]',
        dotHex: '#6E5BB2',
      },
    ],
  },
  {
    label: 'Spatial & Predictive',
    items: [
      {
        to: '/map',
        label: 'Groundwater Map',
        subtitle: 'India spatial view',
        icon: MapPin,
        activeBg: 'bg-gradient-to-r from-[#E3F3EA] via-[#F6F4E8] to-[#FFFFFF]',
        activeText: 'text-[#235D43]',
        iconBg: 'bg-[#CFEAD8]',
        iconText: 'text-[#2B6E4F]',
        dotHex: '#358460',
      },
      {
        to: '/predictions',
        label: 'ML Predictions',
        subtitle: 'Aquifer forecasting',
        icon: BrainCircuit,
        activeBg: 'bg-gradient-to-r from-[#FCECE1] via-[#F6F0FA] to-[#FFFFFF]',
        activeText: 'text-[#964924]',
        iconBg: 'bg-[#F8DCCB]',
        iconText: 'text-[#B2592E]',
        dotHex: '#C76D3E',
      },
    ],
  },
  {
    label: 'Reporting',
    items: [
      {
        to: '/reports',
        label: 'Reports & Downloads',
        subtitle: 'PDF, CSV & Excel',
        icon: FileSpreadsheet,
        activeBg: 'bg-gradient-to-r from-[#F7EFE0] via-[#EAF4FA] to-[#FFFFFF]',
        activeText: 'text-[#5D4428]',
        iconBg: 'bg-[#EDE0C6]',
        iconText: 'text-[#7A5934]',
        dotHex: '#A67A45',
      },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const navContent = (
    <div className="relative overflow-hidden flex h-full flex-col bg-gradient-to-b from-[#FFFFFF]/96 via-[#F2FAF7]/96 to-[#F7F1E5]/96 backdrop-blur-md border-r border-[#CBE0E8]">
      <div
        className="pointer-events-none absolute inset-0 hydro-topo-texture opacity-[0.14]"
        aria-hidden="true"
      />
      {/* Brand Lockup */}
      <div className="relative z-10 h-16 px-4 flex items-center justify-between border-b border-[#D8E7EE] bg-gradient-to-r from-[#E6F4FC] via-[#E9F8F3] to-[#F7EFE0] shrink-0">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 focus:outline-none group"
        >
          <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#1A5C92] via-[#1C8B8E] to-[#2B9A78] flex items-center justify-center text-white shadow-sm shrink-0 transition-transform duration-200 group-hover:scale-105">
            <Droplets className="h-4.5 w-4.5" />
          </span>
          <div className="leading-tight">
            <span className="block text-[15px] font-bold text-[#152836] tracking-tight font-display">
              HydroStrata
            </span>
            <span className="block text-[11px] font-medium text-[#17898D]">
              Aquifer Intelligence
            </span>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[#465E6E] hover:bg-white/80 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Primary Navigation"
        className="relative z-10 flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#6A808F]">
              {group.label}
            </p>
            <ul className="space-y-1.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-all duration-150 border ${
                          isActive
                            ? `${item.activeBg} ${item.activeText} border-[#D4E4ED] shadow-xs`
                            : 'border-transparent text-[#465E6E] hover:bg-white/75 hover:border-[#E2EDF3] hover:text-[#152836]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                              isActive
                                ? `${item.iconBg} ${item.iconText}`
                                : 'bg-[#EEF5F8] text-[#557082] group-hover:bg-white'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1 leading-tight">
                            <span className="block text-[13px] font-semibold truncate">
                              {item.label}
                            </span>
                            <span className="block text-[10.5px] opacity-75 truncate">
                              {item.subtitle}
                            </span>
                          </div>
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 transition-opacity ${
                              isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-60'
                            }`}
                            style={{ backgroundColor: item.dotHex }}
                          />
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Environmental Status & Wave Card */}
      <div className="relative z-10 p-3 border-t border-[#D8E7EE]">
        <div className="relative overflow-hidden rounded-xl border border-[#C9E2E8] bg-gradient-to-br from-[#FFFFFF] via-[#F2FAF8] to-[#FAF5E9] shadow-xs">
          <div className="p-3 relative z-10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#152836]">
              <span className="inline-flex items-center gap-1.5">
                <Waves className="h-3.5 w-3.5 text-[#17898D]" />
                Portal Status
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F5EE] border border-[#BEE4D4] px-2 py-0.5 text-[10.5px] font-semibold text-[#176E51]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1F8363]" />
                Live CSV Data
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-[#536B7A]">
              3,332 stations · 5 states · 2023–2025 groundwater analytics.
            </p>
          </div>
          <SidebarWaveAccent />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-68 lg:shrink-0 relative z-20">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#152836]/25 backdrop-blur-2xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
