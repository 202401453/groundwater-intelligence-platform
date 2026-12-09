import { useMemo, useState } from 'react';
import { BarChart3, GitCompare, Plus, RotateCcw, X } from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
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
  HYDRO_MULTI_PALETTE,
} from '../components/charts/chartTheme';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { FieldWrapper, SELECT_CLASS } from '../components/common/FormControls';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorState, LoadingState } from '../components/common/States';
import { DataTable, SortDirection, TableColumn } from '../components/tables/DataTable';
import { MonsoonHydroCycleStrip } from '../components/visuals/HydroVisuals';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDatasetMetadata } from '../hooks/useDatasetMetadata';
import { groundwaterService } from '../services/groundwaterService';
import { DistrictComparisonRow } from '../types/groundwater';
import { formatNumber } from '../utils/formatters';

const DEFAULT_DISTRICTS = [
  'GJ-AHMEDABAD',
  'AS-BONGAIGAON',
  'CH-CHANDIGARH',
  'PY-PUDUCHERRY',
];

const DISTRICT_PRESETS: Array<{ label: string; ids: string[] }> = [
  {
    label: '5-State Capitals & Hubs',
    ids: ['GJ-AHMEDABAD', 'TG-HANAMKONDA', 'AS-BONGAIGAON', 'CH-CHANDIGARH', 'PY-PUDUCHERRY'],
  },
  {
    label: 'Gujarat & Assam Basins',
    ids: ['GJ-AMRELI', 'GJ-ANAND', 'AS-BAKSA', 'AS-BARPETA'],
  },
  {
    label: 'Coastal vs Deccan',
    ids: ['PY-KARAIKAL', 'PY-PUDUCHERRY', 'TG-ADILABAD', 'TG-BHADRADRI'],
  },
];

export function HistoricalAnalysisPage() {
  const { states, years } = useDatasetMetadata();
  const allDistricts = useMemo(
    () => states.flatMap((s) => s.districts),
    [states]
  );

  const [selectedDistrictIds, setSelectedDistrictIds] =
    useState<string[]>(DEFAULT_DISTRICTS);
  const [districtToAdd, setDistrictToAdd] = useState<string>('TG-ADILABAD');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [startYear, setStartYear] = useState<number>(2023);
  const [endYear, setEndYear] = useState<number>(2025);
  const [showMinMaxBand, setShowMinMaxBand] = useState<boolean>(true);

  const [tableSortKey, setTableSortKey] = useState<string>('avgLevelMbgl');
  const [tableSortDir, setTableSortDir] = useState<SortDirection>('desc');

  const { data, loading, error, refetch } = useAsyncData(
    () =>
      groundwaterService.getHistoricalAnalysis({
        selectedDistrictIds,
        stateFilter,
        startYear,
        endYear,
      }),
    [selectedDistrictIds, stateFilter, startYear, endYear]
  );

  const handleAddDistrict = () => {
    if (!districtToAdd || selectedDistrictIds.includes(districtToAdd)) return;
    if (selectedDistrictIds.length >= 5) return;
    setSelectedDistrictIds((prev) => [...prev, districtToAdd]);
  };

  const handleRemoveDistrict = (id: string) => {
    if (selectedDistrictIds.length <= 1) return;
    setSelectedDistrictIds((prev) => prev.filter((item) => item !== id));
  };

  const handleStartYearChange = (yr: number) => {
    setStartYear(yr);
    if (yr > endYear) setEndYear(yr);
  };

  const handleEndYearChange = (yr: number) => {
    setEndYear(yr);
    if (yr < startYear) setStartYear(yr);
  };

  const handleReset = () => {
    setSelectedDistrictIds(DEFAULT_DISTRICTS);
    setStateFilter('ALL');
    setStartYear(2023);
    setEndYear(2025);
    setShowMinMaxBand(true);
  };

  const availableToAdd = useMemo(
    () => allDistricts.filter((d) => !selectedDistrictIds.includes(d.id)),
    [allDistricts, selectedDistrictIds]
  );

  const sortedDistrictRows = useMemo(() => {
    if (!data) return [];
    const copy = [...data.districtComparison];
    copy.sort((a, b) => {
      let cmp = 0;
      switch (tableSortKey) {
        case 'districtName':
          cmp = a.districtName.localeCompare(b.districtName);
          break;
        case 'stateName':
          cmp = a.stateName.localeCompare(b.stateName);
          break;
        case 'avgLevelMbgl':
          cmp = a.avgLevelMbgl - b.avgLevelMbgl;
          break;
        case 'preMonsoonMbgl':
          cmp = a.preMonsoonMbgl - b.preMonsoonMbgl;
          break;
        case 'postMonsoonMbgl':
          cmp = a.postMonsoonMbgl - b.postMonsoonMbgl;
          break;
        case 'netRechargeMeters':
          cmp = a.netRechargeMeters - b.netRechargeMeters;
          break;
        case 'fiveYearChangeMbgl':
          cmp = a.fiveYearChangeMbgl - b.fiveYearChangeMbgl;
          break;
        default:
          cmp = 0;
      }
      return tableSortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [data, tableSortKey, tableSortDir]);

  const districtColumns: TableColumn<DistrictComparisonRow>[] = [
    {
      key: 'districtName',
      header: 'District',
      sortable: true,
      render: (r) => (
        <span className="font-semibold text-[#152836]">{r.districtName}</span>
      ),
    },
    {
      key: 'stateName',
      header: 'State',
      sortable: true,
      render: (r) => r.stateName,
    },
    {
      key: 'avgLevelMbgl',
      header: 'Period Avg (m bgl)',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span className="tabular-nums font-mono font-semibold text-[#1A5C92]">
          {formatNumber(r.avgLevelMbgl)}
        </span>
      ),
    },
    {
      key: 'preMonsoonMbgl',
      header: 'Pre-Monsoon',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span className="tabular-nums font-mono text-[#AC562A]">
          {formatNumber(r.preMonsoonMbgl)}
        </span>
      ),
    },
    {
      key: 'postMonsoonMbgl',
      header: 'Post-Monsoon',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span className="tabular-nums font-mono text-[#17898D]">
          {formatNumber(r.postMonsoonMbgl)}
        </span>
      ),
    },
    {
      key: 'netRechargeMeters',
      header: 'Monsoon Recharge',
      sortable: true,
      align: 'right',
      render: (r) => (
        <Badge variant={r.netRechargeMeters >= 1.5 ? 'Safe' : 'Moderate'}>
          +{formatNumber(r.netRechargeMeters)} m
        </Badge>
      ),
    },
    {
      key: 'fiveYearChangeMbgl',
      header: 'Period Drift',
      sortable: true,
      align: 'right',
      render: (r) => {
        const isDeclining = r.fiveYearChangeMbgl > 0.4;
        const isRecovering = r.fiveYearChangeMbgl < -0.3;
        return (
          <span
            className={`tabular-nums font-mono text-xs font-semibold ${
              isDeclining
                ? 'text-[#B84032]'
                : isRecovering
                  ? 'text-[#1F8363]'
                  : 'text-[#465E6E]'
            }`}
          >
            {r.fiveYearChangeMbgl > 0 ? '+' : ''}
            {formatNumber(r.fiveYearChangeMbgl)} m
          </span>
        );
      },
    },
  ];

  const handleSortTable = (key: string) => {
    if (tableSortKey === key) {
      setTableSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setTableSortKey(key);
      setTableSortDir('desc');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        theme="lavender"
        artwork="monsoon"
        icon={<BarChart3 className="h-5 w-5" />}
        badge={<Badge variant="lavender">Multi-Year Hydrographs</Badge>}
        title="Historical Groundwater Analysis"
        description="Analyze multi-year aquifer trajectories, monthly groundwater dynamics, monsoon recharge shifts, and district benchmarks (2023–2025 real CSV data)."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset Analysis
          </Button>
        }
      />

      {/* Lavender + Aqua Controls */}
      <Card tone="lavender-aqua" padding="sm" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <FieldWrapper label="Regional State Scope" htmlFor="hist-state">
            <select
              id="hist-state"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="ALL">All States ({states.length || 5} States)</option>
              {states.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="Start Year" htmlFor="hist-start-yr">
            <select
              id="hist-start-yr"
              value={startYear}
              onChange={(e) => handleStartYearChange(Number(e.target.value))}
              className={SELECT_CLASS}
            >
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="End Year" htmlFor="hist-end-yr">
            <select
              id="hist-end-yr"
              value={endYear}
              onChange={(e) => handleEndYearChange(Number(e.target.value))}
              className={SELECT_CLASS}
            >
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper
            label="Add District to Comparison (Max 5)"
            htmlFor="hist-add-dist"
          >
            <div className="flex gap-1.5">
              <select
                id="hist-add-dist"
                value={
                  availableToAdd.some((d) => d.id === districtToAdd)
                    ? districtToAdd
                    : (availableToAdd[0]?.id ?? '')
                }
                onChange={(e) => setDistrictToAdd(e.target.value)}
                disabled={
                  selectedDistrictIds.length >= 5 || availableToAdd.length === 0
                }
                className={SELECT_CLASS}
              >
                {availableToAdd.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.stateId})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="primary"
                accent="lavender"
                size="md"
                onClick={handleAddDistrict}
                disabled={
                  selectedDistrictIds.length >= 5 || availableToAdd.length === 0
                }
                aria-label="Add selected district"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </FieldWrapper>
        </div>

        {/* Selected Comparison Districts & Presets */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-3 border-t border-[#D9E0F2]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[#564495] inline-flex items-center gap-1 mr-1">
              <GitCompare className="h-3.5 w-3.5" />
              Comparing Districts:
            </span>
            {selectedDistrictIds.map((id, idx) => {
              const dist = allDistricts.find((d) => d.id === id);
              if (!dist) return null;
              const color =
                HYDRO_MULTI_PALETTE[idx % HYDRO_MULTI_PALETTE.length];
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#CED9E8] bg-white px-2.5 py-1 text-xs font-medium text-[#152836] shadow-2xs"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span>
                    {dist.name}, {dist.stateId}
                  </span>
                  {selectedDistrictIds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDistrict(id)}
                      className="text-[#7C8E9B] hover:text-[#B84032] cursor-pointer"
                      aria-label={`Remove ${dist.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#536B7A] font-medium">
              Presets:
            </span>
            {DISTRICT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSelectedDistrictIds(preset.ids)}
                className="rounded-full border border-[#C6D5EE] bg-gradient-to-r from-[#F2EFFC] to-[#EAF6FA] px-3 py-1 text-[11px] font-semibold text-[#4D3D88] shadow-2xs hover:-translate-y-0.5 hover:border-[#9AB5DF] hover:shadow-xs cursor-pointer transition-all duration-150"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {error && <ErrorState message={error} onRetry={refetch} />}
      {loading && !data && <LoadingState />}

      {data && (
        <>
          <MonsoonHydroCycleStrip />

          {/* Multi-District Comparison Chart */}
          <ChartCard
            title="Multi-District Historical Trend Comparison"
            subtitle="Pre-Monsoon and Post-Monsoon seasonal depth progression across selected districts"
            unitBadge="m bgl"
            tone="lavender"
            accentDotColor={CHART_COLORS.lavender}
            tooltip="Each line tracks a district's seasonal average depth to water level (Pre = May dry peak, Post = Nov recharge recovery)."
            heightClass="h-80"
            empty={data.multiDistrictSeries.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data.multiDistrictSeries}
                margin={{ top: 10, right: 20, left: 4, bottom: 8 }}
              >
                <CartesianGrid
                  stroke={CHART_COLORS.grid}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="period"
                  {...CHART_AXIS_PROPS}
                  interval="preserveStartEnd"
                />
                <YAxis {...CHART_AXIS_PROPS} unit=" m" width={48} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(value, name) => [
                    `${Number(value).toFixed(2)} m bgl`,
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                {data.selectedDistrictNames.map((distName, idx) => (
                  <Line
                    key={distName}
                    type="monotone"
                    dataKey={distName}
                    stroke={
                      HYDRO_MULTI_PALETTE[idx % HYDRO_MULTI_PALETTE.length]
                    }
                    strokeWidth={2.4}
                    dot={{ r: 2.5 }}
                    activeDot={{ r: 5 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Year-wise (Warm Cream) & Monthly Variation (Ocean & Aqua) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard
              title="Year-wise Groundwater Level Analysis"
              subtitle={`Annual mean depth and observed range (${startYear}–${endYear})`}
              unitBadge="m bgl"
              tone="cream"
              accentDotColor={CHART_COLORS.peach}
              headerRight={
                <label className="inline-flex items-center gap-1.5 text-xs text-[#6B5033] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showMinMaxBand}
                    onChange={(e) => setShowMinMaxBand(e.target.checked)}
                    className="rounded border-[#D8C5A3] accent-[#5A489B]"
                  />
                  Show Min/Max Bounds
                </label>
              }
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={data.yearlyTrends}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="histEnvFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F4DFC1" stopOpacity={0.65} />
                      <stop offset="95%" stopColor="#E6F4F9" stopOpacity={0.2} />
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
                  {showMinMaxBand && (
                    <Area
                      type="monotone"
                      dataKey="maxLevelMbgl"
                      name="Deepest Observed"
                      fill="url(#histEnvFill)"
                      stroke={CHART_COLORS.peach}
                      strokeWidth={1.4}
                      strokeDasharray="3 3"
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="avgLevelMbgl"
                    name="Annual Mean"
                    stroke={CHART_COLORS.lavender}
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: CHART_COLORS.lavender }}
                  />
                  {showMinMaxBand && (
                    <Line
                      type="monotone"
                      dataKey="minLevelMbgl"
                      name="Shallowest Observed"
                      stroke={CHART_COLORS.mint}
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                      dot={false}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Monthly Groundwater Variation"
              subtitle="Annual 12-month hydrograph showing dry-season drawdown & monsoon recovery"
              unitBadge="m bgl"
              tone="ocean"
              accentDotColor={CHART_COLORS.sky}
              tooltip="Shows the typical intra-annual cycle: water levels deepen through May before monsoon recharge restores aquifers through October–November."
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={data.monthlyVariation}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="monthlyHydroFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1A5C92" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#17898D" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke={CHART_COLORS.grid}
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="monthName" {...CHART_AXIS_PROPS} />
                  <YAxis
                    {...CHART_AXIS_PROPS}
                    domain={['dataMin - 0.8', 'dataMax + 0.8']}
                    unit=" m"
                    width={48}
                  />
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
                    name="Mean Monthly Depth (m bgl)"
                    stroke={CHART_COLORS.ocean}
                    fill="url(#monthlyHydroFill)"
                    strokeWidth={2.6}
                    dot={{ r: 3.5, fill: CHART_COLORS.ocean }}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Pre/Post Monsoon (Mint) & State Benchmark (Aqua) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard
              title="Pre-Monsoon vs Post-Monsoon Year-wise Analysis"
              subtitle="Annual monsoon recharge response across selected years"
              unitBadge="m bgl"
              tone="mint"
              accentDotColor={CHART_COLORS.mint}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.prePostYearly}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke={CHART_COLORS.grid}
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="label" {...CHART_AXIS_PROPS} />
                  <YAxis {...CHART_AXIS_PROPS} unit=" m" width={46} />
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
                    name="Pre-Monsoon (May)"
                    fill="#D48647"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="postMonsoonMbgl"
                    name="Post-Monsoon (Nov)"
                    fill="#21906B"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="State-wise Historical Depth Benchmark"
              subtitle={`Mean groundwater depth across all states (${startYear}–${endYear})`}
              unitBadge="m bgl"
              tone="aqua"
              accentDotColor={CHART_COLORS.aqua}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.stateRankings}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="histStateGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#1A5C92" />
                      <stop offset="50%" stopColor="#17898D" />
                      <stop offset="100%" stopColor="#6654A8" />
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
                    width={98}
                    {...CHART_AXIS_PROPS}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(value) => [
                      `${Number(value).toFixed(2)} m bgl`,
                      'Period Mean',
                    ]}
                  />
                  <Bar
                    dataKey="avgLevelMbgl"
                    name="Period Mean"
                    fill="url(#histStateGrad)"
                    radius={[0, 6, 6, 0]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* District-wise Comparative Summary Table */}
          <Card tone="white" padding="sm" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#152836]">
                  District-wise Historical Comparison Table
                </h2>
                <p className="text-xs text-[#536B7A]">
                  Positive monsoon recharge indicates water-table rise from Pre-Monsoon to Post-Monsoon; positive period drift indicates long-term deepening.
                </p>
              </div>
              <span className="rounded-full bg-[#EFEBFB] border border-[#D7CEF0] px-2.5 py-0.5 text-xs font-semibold text-[#564495] tabular-nums">
                {sortedDistrictRows.length} districts shown
              </span>
            </div>

            <DataTable
              data={sortedDistrictRows}
              columns={districtColumns}
              keyExtractor={(row) => row.districtId}
              sortKey={tableSortKey}
              sortDirection={tableSortDir}
              onSort={handleSortTable}
              headerBgClass="bg-gradient-to-r from-[#EFEBFB] via-[#EAF5FC] to-[#E6F7F0]"
              rowHoverClass="hover:bg-[#F6F7FD]"
              borderClass="border-[#D5DDF0]"
            />
          </Card>
        </>
      )}
    </div>
  );
}
