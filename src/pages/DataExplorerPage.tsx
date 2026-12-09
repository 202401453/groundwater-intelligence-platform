import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  Calendar,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import {
  FieldWrapper,
  INPUT_CLASS,
  SELECT_CLASS,
} from '../components/common/FormControls';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { Pagination } from '../components/common/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';
import { ToastContainer } from '../components/common/ToastContainer';
import { DataTable, SortDirection, TableColumn } from '../components/tables/DataTable';
import { SEASONS } from '../data/mockLocations';
import { useDatasetMetadata } from '../hooks/useDatasetMetadata';
import { useToast } from '../hooks/useToast';
import { groundwaterService } from '../services/groundwaterService';
import {
  ExplorerFilters,
  ExplorerSearchResponse,
  GroundwaterCondition,
  GroundwaterParameter,
  GroundwaterRecord,
} from '../types/groundwater';
import {
  exportRecordsToCsv,
  exportRecordsToExcel,
} from '../utils/exportUtils';
import {
  formatDateDisplay,
  formatNumber,
  PARAMETER_METADATA,
} from '../utils/formatters';
import { roundTo } from '../utils/statistics';

const DEFAULT_EXPLORER_FILTERS: ExplorerFilters = {
  stateId: 'ALL',
  districtId: 'ALL',
  stationId: 'ALL',
  startDate: '2023-01-01',
  endDate: '2025-12-31',
  season: 'All',
  status: 'All',
  parameter: 'waterLevelMbgl',
};

const CONDITIONS: GroundwaterCondition[] = [
  'Safe',
  'Moderate',
  'Semi-Critical',
  'Critical',
];

const CHIP_VARIANTS = ['sky', 'aqua', 'mint', 'lavender', 'cream', 'teal'] as const;

export function DataExplorerPage() {
  const { toasts, showToast, dismissToast } = useToast();
  const { states, stations } = useDatasetMetadata();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    getValues,
    formState: { errors },
  } = useForm<ExplorerFilters>({
    defaultValues: DEFAULT_EXPLORER_FILTERS,
    mode: 'onSubmit',
  });

  const watchedStateId = useWatch({ control, name: 'stateId' });
  const watchedDistrictId = useWatch({ control, name: 'districtId' });
  const watchedStationId = useWatch({ control, name: 'stationId' });

  const districtOptions = useMemo(
    () => groundwaterService.getDistrictsByState(watchedStateId),
    [watchedStateId, states]
  );

  const stationOptions = useMemo(() => {
    return stations.filter((st) => {
      if (watchedStateId !== 'ALL' && st.stateId !== watchedStateId) {
        return false;
      }
      if (watchedDistrictId !== 'ALL' && st.districtId !== watchedDistrictId) {
        return false;
      }
      return true;
    });
  }, [stations, watchedStateId, watchedDistrictId]);

  const [result, setResult] = useState<ExplorerSearchResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState<string>('observationDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const executeSearch = async (filters: ExplorerFilters) => {
    setLoading(true);
    setApiError(null);
    try {
      const response = await groundwaterService.searchRecords(filters);
      setResult(response);
      setCurrentPage(1);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to fetch groundwater records.';
      setApiError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void executeSearch(DEFAULT_EXPLORER_FILTERS);
  }, []);

  const onSubmit = (formValues: ExplorerFilters) => {
    void executeSearch(formValues);
  };

  const handleResetFilters = () => {
    reset(DEFAULT_EXPLORER_FILTERS);
    void executeSearch(DEFAULT_EXPLORER_FILTERS);
    showToast('Filters reset', 'Restored default exploration scope.', 'info');
  };

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection(key === 'observationDate' ? 'desc' : 'asc');
    }
    setCurrentPage(1);
  };

  const sortedRecords = useMemo(() => {
    if (!result) return [];
    const copy = [...result.records];
    copy.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'observationDate':
          cmp = a.observationDate.localeCompare(b.observationDate);
          break;
        case 'stationName':
          cmp = a.stationName.localeCompare(b.stationName);
          break;
        case 'stateName':
          cmp = a.stateName.localeCompare(b.stateName);
          break;
        case 'districtName':
          cmp = a.districtName.localeCompare(b.districtName);
          break;
        case 'season':
          cmp = a.season.localeCompare(b.season);
          break;
        case 'waterLevelMbgl':
          cmp = a.waterLevelMbgl - b.waterLevelMbgl;
          break;
        case 'minLevelMbgl':
          cmp = a.minLevelMbgl - b.minLevelMbgl;
          break;
        case 'maxLevelMbgl':
          cmp = a.maxLevelMbgl - b.maxLevelMbgl;
          break;
        case 'readingCount':
          cmp = a.readingCount - b.readingCount;
          break;
        case 'status':
          cmp = a.status.localeCompare(b.status);
          break;
        default:
          cmp = 0;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [result, sortKey, sortDirection]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  const trendSeries = useMemo(() => {
    if (!result || result.records.length === 0) return [];
    const param = result.appliedFilters.parameter;
    const byMonth = new Map<string, number[]>();

    result.records.forEach((rec) => {
      const ym = `${rec.year}-${String(rec.month).padStart(2, '0')}`;
      const arr = byMonth.get(ym) ?? [];
      arr.push(Number(rec[param] ?? rec.waterLevelMbgl));
      byMonth.set(ym, arr);
    });

    return Array.from(byMonth.entries())
      .sort(([d1], [d2]) => d1.localeCompare(d2))
      .map(([ym, values]) => ({
        dateLabel: ym,
        fullDate: `${ym}-15`,
        value: roundTo(
          values.reduce((acc, v) => acc + v, 0) / values.length,
          result.parameterMeta.precision
        ),
        sampleSize: values.length,
      }));
  }, [result]);

  const activeFilterChips = useMemo(() => {
    if (!result) return [];
    const f = result.appliedFilters;
    const chips: Array<{ label: string; value: string }> = [];

    const stateName =
      f.stateId === 'ALL'
        ? 'All States'
        : states.find((s) => s.id === f.stateId)?.name ?? f.stateId;
    chips.push({ label: 'State', value: stateName });

    if (f.districtId !== 'ALL') {
      const dist = groundwaterService
        .getDistrictsByState(f.stateId)
        .find((d) => d.id === f.districtId);
      chips.push({ label: 'District', value: dist?.name ?? f.districtId });
    }

    if (f.stationId !== 'ALL') {
      const st = stations.find((s) => s.id === f.stationId);
      chips.push({ label: 'Station', value: st?.name ?? f.stationId });
    }

    chips.push({
      label: 'Period',
      value: `${formatDateDisplay(f.startDate)} – ${formatDateDisplay(f.endDate)}`,
    });

    if (f.season !== 'All') {
      chips.push({ label: 'Season', value: f.season });
    }
    if (f.status !== 'All') {
      chips.push({ label: 'Condition', value: f.status });
    }
    chips.push({
      label: 'Parameter',
      value: PARAMETER_METADATA[f.parameter].shortLabel,
    });

    return chips;
  }, [result]);

  const handleExportCsv = () => {
    if (!result || result.records.length === 0) return;
    exportRecordsToCsv(sortedRecords, 'hydrostrata-groundwater-export.csv');
    showToast(
      'CSV Export Complete',
      `Downloaded ${sortedRecords.length} filtered records.`
    );
  };

  const handleExportExcel = () => {
    if (!result || result.records.length === 0) return;
    exportRecordsToExcel(
      sortedRecords,
      result.summary,
      'hydrostrata-groundwater-export.xlsx'
    );
    showToast(
      'Excel Workbook Downloaded',
      `Exported ${sortedRecords.length} records and summary statistics.`
    );
  };

  const columns: TableColumn<GroundwaterRecord>[] = useMemo(() => {
    const activeParam = result?.appliedFilters.parameter ?? 'waterLevelMbgl';
    return [
      {
        key: 'observationDate',
        header: 'Date',
        sortable: true,
        render: (row) => (
          <span className="tabular-nums font-medium text-[#152836]">
            {formatDateDisplay(row.observationDate)}
          </span>
        ),
      },
      {
        key: 'stationName',
        header: 'Monitoring Station',
        sortable: true,
        render: (row) => (
          <div>
            <span className="block font-medium text-[#152836]">
              {row.stationName}
            </span>
            <span className="block text-[11px] font-mono text-[#6A808F]">
              {row.stationCode}
            </span>
          </div>
        ),
      },
      {
        key: 'districtName',
        header: 'District',
        sortable: true,
        render: (row) => row.districtName,
      },
      {
        key: 'stateName',
        header: 'State',
        sortable: true,
        render: (row) => row.stateName,
      },
      {
        key: 'season',
        header: 'Season',
        sortable: true,
        render: (row) => (
          <span className="text-xs text-[#465E6E]">{row.season}</span>
        ),
      },
      {
        key: 'waterLevelMbgl',
        header: 'Mean Depth (m bgl)',
        sortable: true,
        align: 'right',
        render: (row) => (
          <span
            className={`tabular-nums font-mono ${
              activeParam === 'waterLevelMbgl'
                ? 'font-bold text-[#1A5C92]'
                : 'text-[#152836]'
            }`}
          >
            {formatNumber(row.waterLevelMbgl, 2)}
          </span>
        ),
      },
      {
        key: 'minLevelMbgl',
        header: 'Min Depth (m)',
        sortable: true,
        align: 'right',
        render: (row) => (
          <span
            className={`tabular-nums font-mono ${
              activeParam === 'minLevelMbgl'
                ? 'font-bold text-[#1F8363]'
                : 'text-[#465E6E]'
            }`}
          >
            {formatNumber(row.minLevelMbgl, 2)}
          </span>
        ),
      },
      {
        key: 'maxLevelMbgl',
        header: 'Max Depth (m)',
        sortable: true,
        align: 'right',
        render: (row) => (
          <span
            className={`tabular-nums font-mono ${
              activeParam === 'maxLevelMbgl'
                ? 'font-bold text-[#6150A1]'
                : 'text-[#465E6E]'
            }`}
          >
            {formatNumber(row.maxLevelMbgl, 2)}
          </span>
        ),
      },
      {
        key: 'readingCount',
        header: 'Raw Readings',
        sortable: true,
        align: 'right',
        render: (row) =>
          row.readingCount > 0 ? (
            <span className="tabular-nums font-mono text-xs text-[#465E6E]">
              {row.readingCount.toLocaleString('en-IN')}
            </span>
          ) : (
            <span className="inline-flex rounded-full bg-[#FAF4E8] border border-[#E5D5B8] px-2 py-0.5 text-[10.5px] font-medium text-[#7B5A2D]">
              Gap-filled
            </span>
          ),
      },
      {
        key: 'status',
        header: 'Condition',
        sortable: true,
        render: (row) => <Badge variant={row.status}>{row.status}</Badge>,
      },
    ];
  }, [result?.appliedFilters.parameter]);

  return (
    <div className="space-y-5">
      <PageHeader
        theme="mint"
        artwork="strata"
        icon={<Database className="h-5 w-5" />}
        badge={<Badge variant="mint">Multi-Parameter Query</Badge>}
        title="Groundwater Data Explorer"
        description="Retrieve station-level observations by cascading location, time window, season, and water quality metric."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={!result || result.records.length === 0}
              onClick={handleExportCsv}
              leftIcon={<Download className="h-3.5 w-3.5 text-[#1A5C92]" />}
            >
              Export CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!result || result.records.length === 0}
              onClick={handleExportExcel}
              leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
            >
              Export Excel
            </Button>
          </>
        }
      />

      {/* Multi-Colored Query Studio */}
      <Card tone="ocean-mint">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[#D2E6E6]">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#D0EAFA] to-[#CBEFE0] text-[#1A5C92] flex items-center justify-center">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#152836]">
                Query Parameters
              </h2>
              <p className="text-[11px] text-[#536B7A]">
                Combine spatial filters, time horizon, and hydrogeological attributes
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F2FC] border border-[#C2DFF2] px-2 py-0.5 font-medium text-[#1A5C92]">
              <MapPin className="h-3 w-3" /> Location
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEBFB] border border-[#D5CEF0] px-2 py-0.5 font-medium text-[#564495]">
              <Calendar className="h-3 w-3" /> Window
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F7ED] border border-[#BEE5D2] px-2 py-0.5 font-medium text-[#187053]">
              Parameters
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Location Box (Ocean Blue tint) */}
            <div className="rounded-xl border border-[#CBE2F2] bg-[#F4FAFE]/90 p-3.5 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1A5C92]">
                1. Location Selection
              </p>
              <FieldWrapper label="State" htmlFor="exp-state">
                <select
                  id="exp-state"
                  className={SELECT_CLASS}
                  value={watchedStateId}
                  {...register('stateId', {
                    onChange: () => {
                      setValue('districtId', 'ALL');
                      setValue('stationId', 'ALL');
                    },
                  })}
                >
                  <option value="ALL">All States ({states.length || 5})</option>
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </FieldWrapper>

              <FieldWrapper label="District" htmlFor="exp-district">
                <select
                  id="exp-district"
                  className={SELECT_CLASS}
                  value={watchedDistrictId}
                  {...register('districtId', {
                    onChange: () => {
                      setValue('stationId', 'ALL');
                    },
                  })}
                >
                  <option value="ALL">All Districts</option>
                  {districtOptions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </FieldWrapper>

              <FieldWrapper
                label="Monitoring Station (Optional)"
                htmlFor="exp-station"
              >
                <select
                  id="exp-station"
                  className={SELECT_CLASS}
                  value={watchedStationId}
                  {...register('stationId')}
                >
                  <option value="ALL">
                    All Stations ({stationOptions.length})
                  </option>
                  {stationOptions.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </FieldWrapper>
            </div>

            {/* Time Period Box (Earthy Sand & Warm Cream tint) */}
            <div className="rounded-xl border border-[#DFCCA8] bg-[#FAF3E6]/92 p-3.5 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7D5B34]">
                2. Time Period &amp; Season
              </p>
              <FieldWrapper
                label="Starting Date"
                htmlFor="exp-start"
                error={errors.startDate?.message}
              >
                <input
                  id="exp-start"
                  type="date"
                  min="2023-01-01"
                  max="2025-12-31"
                  className={INPUT_CLASS}
                  {...register('startDate', {
                    required: 'Starting date is required.',
                  })}
                />
              </FieldWrapper>

              <FieldWrapper
                label="Ending Date"
                htmlFor="exp-end"
                error={errors.endDate?.message}
              >
                <input
                  id="exp-end"
                  type="date"
                  min="2023-01-01"
                  max="2025-12-31"
                  className={INPUT_CLASS}
                  {...register('endDate', {
                    required: 'Ending date is required.',
                    validate: (value) => {
                      const start = getValues('startDate');
                      if (start && value < start) {
                        return 'Ending date must be on or after starting date.';
                      }
                      return true;
                    },
                  })}
                />
              </FieldWrapper>

              <FieldWrapper label="Season" htmlFor="exp-season">
                <select
                  id="exp-season"
                  className={SELECT_CLASS}
                  {...register('season')}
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

            {/* Parameter & Condition Box (Mint + Warm Cream tint) */}
            <div className="rounded-xl border border-[#C6E6D6] bg-[#F2FBF6]/90 p-3.5 flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#187053]">
                  3. Groundwater Metric &amp; Status
                </p>
                <FieldWrapper
                  label="Groundwater Parameter"
                  htmlFor="exp-param"
                  tooltip="Select which groundwater metric to summarize statistically and plot in the trend visualization."
                >
                  <select
                    id="exp-param"
                    className={SELECT_CLASS}
                    {...register('parameter')}
                  >
                    {(
                      Object.keys(PARAMETER_METADATA) as GroundwaterParameter[]
                    ).map((key) => (
                      <option key={key} value={key}>
                        {PARAMETER_METADATA[key].label}
                      </option>
                    ))}
                  </select>
                </FieldWrapper>

                <FieldWrapper
                  label="Aquifer Condition"
                  htmlFor="exp-status"
                  tooltip="Classification derived from Depth to Water Level thresholds (<8 m Safe, 8–15 m Moderate, 15–22 m Semi-Critical, >=22 m Critical)."
                >
                  <select
                    id="exp-status"
                    className={SELECT_CLASS}
                    {...register('status')}
                  >
                    <option value="All">All Conditions</option>
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </FieldWrapper>
              </div>

              <div className="rounded-lg bg-[#FAF4E8] border border-[#E7DAC0] px-2.5 py-2 text-[11px] text-[#6E532E]">
                Coverage: <strong>Jan 2023 – Dec 2025</strong> ({stations.length || 3332} stations)
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#D2E6E6]">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Clear Filters
            </Button>
            <Button
              type="submit"
              variant="primary"
              accent="sky"
              size="md"
              loading={loading}
              leftIcon={<Search className="h-3.5 w-3.5" />}
            >
              Search Records
            </Button>
          </div>
        </form>
      </Card>

      {/* Multi-Hue Active Filter Chips */}
      {result && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#CFE1EC] bg-gradient-to-r from-[#EFF7FC] via-[#F1FBF6] to-[#F6F3FC] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A5C92] mr-1">
              <Filter className="h-3.5 w-3.5" />
              Selected Filters:
            </span>
            {activeFilterChips.map((chip, idx) => (
              <Badge
                key={chip.label}
                variant={CHIP_VARIANTS[idx % CHIP_VARIANTS.length]}
              >
                <span className="opacity-75">{chip.label}:</span>
                <span className="font-semibold">{chip.value}</span>
              </Badge>
            ))}
          </div>
          <span className="rounded-full bg-white border border-[#C6DFEE] px-2.5 py-0.5 text-xs font-semibold text-[#1A5C92] tabular-nums">
            {result.totalCount.toLocaleString('en-IN')} matching records
          </span>
        </div>
      )}

      {apiError && (
        <ErrorState
          message={apiError}
          onRetry={() => void executeSearch(getValues())}
        />
      )}

      {loading && (
        <LoadingState label="Querying groundwater observation database..." />
      )}

      {!loading && !apiError && result && result.records.length === 0 && (
        <EmptyState
          title="No groundwater records match your selected filters"
          description="Available dataset observations cover 2023–2025 across Assam, Chandigarh, Gujarat, Puducherry, and Telangana (3,332 stations). Adjust your condition filter or date window to inspect records."
          actionLabel="Reset All Filters"
          onAction={handleResetFilters}
        />
      )}

      {!loading && !apiError && result && result.records.length > 0 && (
        <>
          {/* Multi-Color Statistical Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <MetricCard
              label="Record Count"
              value={result.summary.count.toLocaleString('en-IN')}
              unit="obs"
              accent="sky"
            />
            <MetricCard
              label={`Minimum (${result.parameterMeta.shortLabel})`}
              value={formatNumber(
                result.summary.min,
                result.parameterMeta.precision
              )}
              unit={result.summary.unit}
              accent="mint"
            />
            <MetricCard
              label={`Maximum (${result.parameterMeta.shortLabel})`}
              value={formatNumber(
                result.summary.max,
                result.parameterMeta.precision
              )}
              unit={result.summary.unit}
              accent="peach"
            />
            <MetricCard
              label="Average (Mean)"
              value={formatNumber(
                result.summary.mean,
                result.parameterMeta.precision
              )}
              unit={result.summary.unit}
              accent="aqua"
            />
            <MetricCard
              label="Median"
              value={formatNumber(
                result.summary.median,
                result.parameterMeta.precision
              )}
              unit={result.summary.unit}
              tooltip={result.parameterMeta.description}
              accent="sand"
            />
          </div>

          {/* Hydrogeological Parameter Reference Strip */}
          <div className="rounded-2xl border border-[#D2E2E6] bg-gradient-to-r from-[#EAF5FB] via-[#E9F7F1] to-[#F7EFE0] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#175A8C]">
              {result.parameterMeta.label} Reference Guide:
            </span>
            <span className="text-[#455D6C]">
              {result.appliedFilters.parameter === 'waterLevelMbgl'
                ? 'Safe < 8.0 m bgl · Moderate 8–15 m bgl · Semi-Critical 15–22 m bgl · Critical >= 22 m bgl'
                : result.appliedFilters.parameter === 'minLevelMbgl'
                  ? 'Shallowest depth recorded across 6-hourly/quarterly readings during the observation month.'
                  : 'Deepest drawdown depth recorded across 6-hourly/quarterly readings during the observation month.'}
            </span>
          </div>

          {/* Trend Visualization for Retrieved Records */}
          <ChartCard
            title={`${result.parameterMeta.label} Trend`}
            subtitle="Chronological mean across matching records for each observation date"
            unitBadge={result.parameterMeta.unit}
            tone="aqua"
            accentDotColor={CHART_COLORS.turquoise}
            tooltip={result.parameterMeta.description}
            heightClass="h-64"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trendSeries}
                margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="explorerTurqFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#17898D" stopOpacity={0.28} />
                    <stop offset="60%" stopColor="#2B84C2" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#2B84C2" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke={CHART_COLORS.grid}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis dataKey="dateLabel" {...CHART_AXIS_PROPS} />
                <YAxis
                  {...CHART_AXIS_PROPS}
                  width={54}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelFormatter={(label, payload) => {
                    const full = payload?.[0]?.payload?.fullDate;
                    return full ? formatDateDisplay(String(full)) : String(label);
                  }}
                  formatter={(value) => [
                    `${formatNumber(Number(value), result.parameterMeta.precision)} ${result.parameterMeta.unit}`,
                    result.parameterMeta.shortLabel,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  name={result.parameterMeta.shortLabel}
                  stroke={CHART_COLORS.aqua}
                  fill="url(#explorerTurqFill)"
                  strokeWidth={2.4}
                  dot={{ r: 2.5, fill: CHART_COLORS.ocean }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Results Table & Pagination */}
          <Card tone="white" padding="sm" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#152836]">
                Observation Records Table
              </h2>
              <span className="text-xs text-[#536B7A]">
                Click column headers to sort · Export downloads all{' '}
                {result.totalCount.toLocaleString('en-IN')} matching rows
              </span>
            </div>

            <DataTable
              data={paginatedRecords}
              columns={columns}
              keyExtractor={(row) => row.id}
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSort={handleSort}
              headerBgClass="bg-gradient-to-r from-[#E5F4FC] via-[#E6F7F0] to-[#F1EEFB]"
              rowHoverClass="hover:bg-[#F3FAFC]"
              borderClass="border-[#CBE2EC]"
            />

            <Pagination
              currentPage={currentPage}
              totalItems={sortedRecords.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </Card>
        </>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
