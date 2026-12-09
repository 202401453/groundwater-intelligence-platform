import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownUp,
  ArrowRight,
  Calendar,
  Database,
  Droplets,
  FileSpreadsheet,
  Layers,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from '../components/charts/ChartCard';
import {
  CHART_AXIS_PROPS,
  CHART_COLORS,
  CHART_TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { FieldWrapper, SELECT_CLASS } from '../components/common/FormControls';
import { MetricCard } from '../components/common/MetricCard';
import { ErrorState, LoadingState } from '../components/common/States';
import {
  AquiferCrossSectionCard,
  DepthClassificationStrip,
  HeroWaveLayer,
} from '../components/visuals/HydroVisuals';
import { SEASONS } from '../data/mockLocations';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDatasetMetadata } from '../hooks/useDatasetMetadata';
import { dashboardService } from '../services/dashboardService';
import { groundwaterService } from '../services/groundwaterService';
import { DashboardFilters, SeasonType } from '../types/groundwater';
import {
  formatDateDisplay,
  formatNumber,
  getConditionColor,
} from '../utils/formatters';

const DEFAULT_FILTERS: DashboardFilters = {
  stateId: 'ALL',
  districtId: 'ALL',
  year: 'All',
  season: 'All',
};

export function DashboardPage() {
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);
  const { states, years, datasetInfo } = useDatasetMetadata();

  const availableDistricts = useMemo(
    () => groundwaterService.getDistrictsByState(filters.stateId),
    [filters.stateId, states]
  );

  const { data, loading, error, refetch } = useAsyncData(
    () => dashboardService.getOverview(filters),
    [filters.stateId, filters.districtId, filters.year, filters.season]
  );

  const handleStateChange = (stateId: string) => {
    setFilters((prev) => ({
      ...prev,
      stateId,
      districtId: 'ALL',
    }));
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const hasActiveFilter =
    filters.stateId !== 'ALL' ||
    filters.districtId !== 'ALL' ||
    filters.year !== 'All' ||
    filters.season !== 'All';

  return (
    <div className="space-y-5">
      {/* Multi-Color Hero with Geological Aquifer Illustration + Subsurface Diagram */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <section className="xl:col-span-7 relative overflow-hidden rounded-2xl border border-[#C1DCE8] bg-gradient-to-br from-[#E4F3FC] via-[#EAF7F2] to-[#F7EFE0] p-5 sm:p-6 flex flex-col justify-between card-soft-shadow">
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-right-bottom opacity-45"
            style={{ backgroundImage: "url('/images/aquifer-strata-bg.jpg')" }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#E9F5FC]/92 via-[#EDF8F4]/72 to-transparent"
            aria-hidden="true"
          />
          <HeroWaveLayer variant="ocean" />

          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-10 w-10 rounded-2xl bg-gradient-to-br from-[#175A8C] via-[#1B8E99] to-[#218663] text-white flex items-center justify-center shadow-sm">
                <Droplets className="h-5 w-5" />
              </span>
              <Badge variant="sky">Aquifer Telemetry</Badge>
              <Badge variant="mint">Monsoon Recharge</Badge>
              <Badge variant="sand">Geological Strata</Badge>
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#142836] tracking-tight font-display">
                Groundwater Overview Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-[#355162] mt-1.5 leading-relaxed max-w-xl">
                Explore regional piezometer and dug-well telemetry across {states.length || 5} Indian states (Assam, Chandigarh, Gujarat, Puducherry, and Telangana) for 2023–2025.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-5 pt-4 border-t border-white/70 flex flex-wrap items-center gap-2">
            <Link
              to="/explorer"
              className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-xl bg-gradient-to-r from-[#175A8C] via-[#1B8E99] to-[#21906B] text-white text-xs font-semibold shadow-[0_3px_10px_rgba(23,90,140,0.24)] ring-1 ring-inset ring-white/25 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(23,90,140,0.3)] transition-all duration-200"
            >
              Explore Dataset
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-xl bg-gradient-to-r from-[#DFF5F0] to-[#E5F4FC] border border-[#9CD2CF] text-xs font-semibold text-[#125E61] shadow-[0_2px_6px_rgba(27,142,153,0.12)] hover:-translate-y-0.5 hover:border-[#78BFC2] transition-all duration-200"
            >
              <MapPin className="h-3.5 w-3.5" />
              India Station Map
            </Link>
            <Link
              to="/predictions"
              className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-xl bg-gradient-to-r from-[#564596] to-[#3B6EB5] text-white text-xs font-semibold shadow-[0_3px_10px_rgba(86,69,150,0.22)] ring-1 ring-inset ring-white/20 hover:-translate-y-0.5 transition-all duration-200"
            >
              ML Forecast
            </Link>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-xl bg-white/92 backdrop-blur-xs border border-[#D8C6A5] text-xs font-semibold text-[#6E502E] shadow-2xs hover:bg-[#FAF3E4] hover:-translate-y-0.5 transition-all duration-200"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Reports
            </Link>
          </div>
        </section>

        <div className="xl:col-span-5">
          <AquiferCrossSectionCard
            avgDepthMbgl={data?.kpis.averageLevelMbgl ?? 13.8}
            shallowestMbgl={data?.kpis.shallowestLevelMbgl ?? 3.4}
            deepestMbgl={data?.kpis.deepestLevelMbgl ?? 31.2}
          />
        </div>
      </div>

      {/* Warm Cream-to-Sage Filter Toolbar */}
      <Card tone="cream-sage" padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-[#D7ECDF] to-[#DCECF7] text-[#1A5C92] flex items-center justify-center">
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-semibold text-[#152836]">
              Scope &amp; Seasonal Filters
            </span>
            <Badge variant="mint">
              {datasetInfo
                ? `${datasetInfo.totalRawRows.toLocaleString('en-IN')} CSV Rows`
                : '5-State Dataset'}
            </Badge>
          </div>
          {hasActiveFilter && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset Filters
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <FieldWrapper label="State" htmlFor="dash-state">
            <select
              id="dash-state"
              value={filters.stateId}
              onChange={(e) => handleStateChange(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="ALL">All States ({states.length || 5})</option>
              {states.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="District" htmlFor="dash-district">
            <select
              id="dash-district"
              value={filters.districtId}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, districtId: e.target.value }))
              }
              className={SELECT_CLASS}
            >
              <option value="ALL">
                {filters.stateId === 'ALL'
                  ? `All Districts (${availableDistricts.length || 98})`
                  : `All in ${states.find((s) => s.id === filters.stateId)?.name ?? 'State'}`}
              </option>
              {availableDistricts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="Observation Year" htmlFor="dash-year">
            <select
              id="dash-year"
              value={String(filters.year)}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  year: e.target.value === 'All' ? 'All' : Number(e.target.value),
                }))
              }
              className={SELECT_CLASS}
            >
              <option value="All">All Years (2023–2025)</option>
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="Season" htmlFor="dash-season">
            <select
              id="dash-season"
              value={filters.season}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  season: e.target.value as SeasonType | 'All',
                }))
              }
              className={SELECT_CLASS}
            >
              <option value="All">All Seasons</option>
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </FieldWrapper>
        </div>
      </Card>

      {error && <ErrorState message={error} onRetry={refetch} />}
      {loading && !data && <LoadingState />}

      {data && (
        <>
          {/* Multi-Color Pastel KPI Mosaic */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <MetricCard
              label="Monitoring Stations"
              value={data.kpis.totalStations}
              unit="wells"
              subtext="Active piezometers & dug wells"
              accent="sky"
              icon={<MapPin className="h-4 w-4" />}
            />
            <MetricCard
              label="Available Records"
              value={data.kpis.totalRecords.toLocaleString('en-IN')}
              unit="obs"
              subtext="Raw telemetry & manual rows"
              accent="aqua"
              icon={<Database className="h-4 w-4" />}
            />
            <MetricCard
              label="Geographic Coverage"
              value={`${data.kpis.statesCovered} / ${data.kpis.districtsCovered}`}
              unit="States / Dist."
              subtext="Selected states & districts"
              accent="lavender"
              icon={<Layers className="h-4 w-4" />}
            />
            <MetricCard
              label="Avg. Groundwater Level"
              value={formatNumber(data.kpis.averageLevelMbgl)}
              unit="m bgl"
              tooltip="Depth to Water Level in meters below ground level (m bgl). Lower values mean water sits closer to the surface."
              subtext="Mean across selected scope"
              accent="mint"
              icon={<Activity className="h-4 w-4" />}
            />
            <MetricCard
              label="Latest Observation"
              value={formatDateDisplay(data.kpis.latestObservationDate)}
              subtext="Most recent monitoring cycle"
              accent="sand"
              icon={<Calendar className="h-4 w-4" />}
            />
            <MetricCard
              label="Shallowest / Deepest"
              value={`${formatNumber(data.kpis.shallowestLevelMbgl, 1)} / ${formatNumber(data.kpis.deepestLevelMbgl, 1)}`}
              unit="m bgl"
              tooltip="Shallowest = highest water table (minimum m bgl). Deepest = lowest water table (maximum m bgl)."
              subtext={`Min: ${data.kpis.shallowestLocation} · Max: ${data.kpis.deepestLocation}`}
              accent="peach"
              icon={<ArrowDownUp className="h-4 w-4" />}
            />
          </div>

          <DepthClassificationStrip averageLevelMbgl={data.kpis.averageLevelMbgl} />

          {/* Primary Asymmetric Chart Row (7 + 5) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7">
              <ChartCard
                title="Groundwater Level Trends Over Time"
                subtitle="Mean depth to water table with observed shallowest and deepest envelope"
                unitBadge="m bgl"
                tone="ocean"
                accentDotColor={CHART_COLORS.ocean}
                tooltip="Tracks average depth below ground level over time. An upward line indicates water table deepening (decline)."
                empty={data.trendsOverTime.length === 0}
                footerNote="Note: Smaller m bgl indicates a shallower, healthier water table."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={data.trendsOverTime}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="oceanTrendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2B84C2" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#26A69A" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke={CHART_COLORS.grid}
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis dataKey="period" {...CHART_AXIS_PROPS} />
                    <YAxis {...CHART_AXIS_PROPS} unit=" m" width={46} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value, name) => [
                        `${Number(value).toFixed(2)} m bgl`,
                        String(name),
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="avgLevelMbgl"
                      name="Average Depth"
                      stroke={CHART_COLORS.ocean}
                      fill="url(#oceanTrendFill)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: CHART_COLORS.ocean }}
                      activeDot={{ r: 5.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="minLevelMbgl"
                      name="Shallowest (Min)"
                      stroke={CHART_COLORS.mint}
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="maxLevelMbgl"
                      name="Deepest (Max)"
                      stroke={CHART_COLORS.peach}
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            <div className="lg:col-span-5">
              <ChartCard
                title="State-wise Groundwater Comparison"
                subtitle="Average depth across monitored states"
                unitBadge="m bgl"
                tone="mint"
                accentDotColor={CHART_COLORS.turquoise}
                empty={data.stateComparison.length === 0}
                footerNote="Arid and intensively irrigated alluvial states show deeper average tables."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.stateComparison}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="turquoiseMintBar" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#17898D" />
                        <stop offset="100%" stopColor="#2EB38E" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke={CHART_COLORS.grid}
                      strokeDasharray="3 3"
                      horizontal={false}
                    />
                    <XAxis type="number" {...CHART_AXIS_PROPS} unit=" m" />
                    <YAxis
                      type="category"
                      dataKey="stateName"
                      width={96}
                      {...CHART_AXIS_PROPS}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => [
                        `${Number(value).toFixed(2)} m bgl`,
                        'Mean Depth',
                      ]}
                    />
                    <Bar
                      dataKey="avgLevelMbgl"
                      name="Mean Depth"
                      fill="url(#turquoiseMintBar)"
                      radius={[0, 6, 6, 0]}
                      barSize={18}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </div>

          {/* Secondary Multi-Color Visualization Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <ChartCard
              title="Seasonal Groundwater Variation"
              subtitle="Mean depth vs shallowest aquifer bound across seasons"
              unitBadge="m bgl"
              tone="lavender-aqua"
              accentDotColor={CHART_COLORS.lavender}
              empty={data.seasonalVariation.every((s) => s.avgLevelMbgl === 0)}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={data.seasonalVariation}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke={CHART_COLORS.grid}
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="season" {...CHART_AXIS_PROPS} />
                  <YAxis
                    {...CHART_AXIS_PROPS}
                    unit=" m"
                    width={46}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(value, name) => [
                      `${Number(value).toFixed(2)} m bgl`,
                      String(name),
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="avgLevelMbgl"
                    name="Avg. Depth (m bgl)"
                    fill={CHART_COLORS.lavender}
                    radius={[5, 5, 0, 0]}
                    barSize={28}
                  />
                  <Line
                    type="monotone"
                    dataKey="minLevelMbgl"
                    name="Shallowest (m bgl)"
                    stroke={CHART_COLORS.aqua}
                    strokeWidth={2.4}
                    dot={{ r: 3.5, fill: CHART_COLORS.aqua }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Pre-Monsoon vs Post-Monsoon"
              subtitle="Comparison illustrating monsoon groundwater recharge"
              unitBadge="m bgl"
              tone="cream"
              accentDotColor={CHART_COLORS.peach}
              tooltip="Pre-Monsoon (May) reflects peak dry-season drawdown; Post-Monsoon (Nov) captures aquifer recovery after monsoon rainfall."
              empty={data.prePostComparison.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.prePostComparison}
                  margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke={CHART_COLORS.grid}
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    {...CHART_AXIS_PROPS}
                    interval={0}
                    angle={data.prePostComparison.length > 5 ? -20 : 0}
                    textAnchor={
                      data.prePostComparison.length > 5 ? 'end' : 'middle'
                    }
                    height={data.prePostComparison.length > 5 ? 48 : 30}
                  />
                  <YAxis {...CHART_AXIS_PROPS} unit=" m" width={42} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(value, name) => [
                      `${Number(value).toFixed(2)} m bgl`,
                      String(name),
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="preMonsoonMbgl"
                    name="Pre-Monsoon"
                    fill="#D48647"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="postMonsoonMbgl"
                    name="Post-Monsoon"
                    fill="#1F9491"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Groundwater Depth Distribution"
              subtitle="Observation frequency across depth brackets"
              unitBadge="records"
              tone="sage"
              accentDotColor={CHART_COLORS.mint}
              empty={data.kpis.totalRecords === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.depthDistribution}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke={CHART_COLORS.grid}
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="rangeLabel" {...CHART_AXIS_PROPS} />
                  <YAxis {...CHART_AXIS_PROPS} width={40} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(value, _name, item) => [
                      `${value} observations (${item?.payload?.percentage ?? 0}%)`,
                      'Frequency',
                    ]}
                  />
                  <Bar
                    dataKey="count"
                    name="Observations"
                    radius={[5, 5, 0, 0]}
                    barSize={28}
                  >
                    {data.depthDistribution.map((bucket) => (
                      <Cell
                        key={bucket.rangeLabel}
                        fill={getConditionColor(bucket.conditionHint)}
                        fillOpacity={0.9}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
