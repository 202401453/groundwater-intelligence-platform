import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';
import { ToastContainer } from '../components/common/ToastContainer';
import { useDatasetMetadata } from '../hooks/useDatasetMetadata';
import { useToast } from '../hooks/useToast';
import { groundwaterService } from '../services/groundwaterService';
import { predictionService } from '../services/predictionService';
import { REPORT_TYPES, reportService } from '../services/reportService';
import { GeneratedReportData, ReportRequest } from '../types/groundwater';
import {
  exportRecordsToCsv,
  exportRecordsToExcel,
  exportReportToPdf,
} from '../utils/exportUtils';
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatNumber,
} from '../utils/formatters';

const DEFAULT_REPORT_REQUEST: ReportRequest = {
  stateId: 'ALL',
  districtId: 'ALL',
  stationId: 'ALL',
  startDate: '2023-01-01',
  endDate: '2025-12-31',
  reportType: 'historical_analysis',
  modelId: 'xgboost',
};

export function ReportsPage() {
  const { toasts, showToast, dismissToast } = useToast();
  const { states, stations } = useDatasetMetadata();
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const mlModels = useMemo(() => predictionService.getAvailableModels(), []);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ReportRequest>({
    defaultValues: DEFAULT_REPORT_REQUEST,
  });

  const watchedStateId = useWatch({ control, name: 'stateId' });
  const watchedDistrictId = useWatch({ control, name: 'districtId' });
  const watchedStationId = useWatch({ control, name: 'stationId' });
  const watchedReportType = useWatch({ control, name: 'reportType' });

  const districtOptions = useMemo(
    () => groundwaterService.getDistrictsByState(watchedStateId),
    [watchedStateId, states]
  );

  const stationOptions = useMemo(
    () =>
      stations.filter((st) => {
        if (watchedStateId !== 'ALL' && st.stateId !== watchedStateId) {
          return false;
        }
        if (
          watchedDistrictId !== 'ALL' &&
          st.districtId !== watchedDistrictId
        ) {
          return false;
        }
        return true;
      }),
    [stations, watchedStateId, watchedDistrictId]
  );

  const [report, setReport] = useState<GeneratedReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [pdfGenerating, setPdfGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const buildPreview = async (req: ReportRequest, notify = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = await reportService.generateReportPreview(req);
      setReport(data);
      if (notify) {
        showToast(
          'Report Preview Updated',
          `${data.title} generated for ${data.scopeLabel}.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to compile report preview.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void buildPreview(DEFAULT_REPORT_REQUEST, false);
  }, []);

  const onSubmit = (values: ReportRequest) => {
    void buildPreview(values, true);
  };

  const handleDownloadPdf = async () => {
    if (!report) return;
    setPdfGenerating(true);
    try {
      await exportReportToPdf(report, chartContainerRef.current);
      showToast(
        'PDF Report Downloaded',
        `Saved ${report.reportId.toLowerCase()}.pdf with summary statistics and chart snapshot.`
      );
    } catch {
      showToast(
        'PDF Generation Error',
        'Could not create PDF file. Please try again.',
        'error'
      );
    } finally {
      setPdfGenerating(false);
    }
  };

  const handleDownloadCsv = () => {
    if (!report || report.tableRows.length === 0) return;
    exportRecordsToCsv(
      report.tableRows,
      `${report.reportId.toLowerCase()}-data.csv`
    );
    showToast(
      'CSV Export Complete',
      `Exported ${report.tableRows.length} observation records.`
    );
  };

  const handleDownloadExcel = () => {
    if (!report || report.tableRows.length === 0) return;
    exportRecordsToExcel(
      report.tableRows,
      report.summary,
      `${report.reportId.toLowerCase()}-workbook.xlsx`
    );
    showToast(
      'Excel Workbook Downloaded',
      `Exported ${report.tableRows.length} rows and statistical summary.`
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        theme="cream"
        artwork="watershed"
        icon={<FileSpreadsheet className="h-5 w-5" />}
        badge={<Badge variant="cream">Publication Center</Badge>}
        title="Reports & Downloads"
        description="Assemble structured groundwater briefings, preview statistical charts, and export PDF, CSV, or Excel packages."
        actions={
          report && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={report.tableRows.length === 0}
                onClick={handleDownloadCsv}
                leftIcon={<Download className="h-3.5 w-3.5 text-[#1A5C92]" />}
              >
                CSV
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={report.tableRows.length === 0}
                onClick={handleDownloadExcel}
                leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
              >
                Excel
              </Button>
              <Button
                variant="primary"
                accent="cream"
                size="sm"
                loading={pdfGenerating}
                onClick={() => void handleDownloadPdf()}
                leftIcon={<FileText className="h-3.5 w-3.5" />}
              >
                Download PDF
              </Button>
            </>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Earthy Sand & Aqua Report Builder */}
        <Card tone="sand-aqua" className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#D9E3CE]">
            <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#EDE1CB] to-[#D4ECD9] text-[#285E45] flex items-center justify-center">
              <Printer className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#152836]">
                Report Configuration
              </h2>
              <p className="text-[11px] text-[#5D6D5E]">
                Customize scope, period, and briefing layout
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
            <FieldWrapper label="Report Type" htmlFor="rep-type">
              <select
                id="rep-type"
                className={SELECT_CLASS}
                {...register('reportType')}
              >
                {REPORT_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            {watchedReportType === 'ml_prediction' && (
              <FieldWrapper label="ML Forecasting Model" htmlFor="rep-model">
                <select
                  id="rep-model"
                  className={SELECT_CLASS}
                  {...register('modelId')}
                >
                  {mlModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.shortName}
                    </option>
                  ))}
                </select>
              </FieldWrapper>
            )}

            <FieldWrapper label="State" htmlFor="rep-state">
              <select
                id="rep-state"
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

            <FieldWrapper label="District" htmlFor="rep-district">
              <select
                id="rep-district"
                className={SELECT_CLASS}
                value={watchedDistrictId}
                {...register('districtId', {
                  onChange: () => setValue('stationId', 'ALL'),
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

            <FieldWrapper label="Monitoring Station" htmlFor="rep-station">
              <select
                id="rep-station"
                className={SELECT_CLASS}
                value={watchedStationId}
                {...register('stationId')}
              >
                <option value="ALL">
                  All Matching Stations ({stationOptions.length})
                </option>
                {stationOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              <FieldWrapper
                label="Starting Date"
                htmlFor="rep-start"
                error={errors.startDate?.message}
              >
                <input
                  id="rep-start"
                  type="date"
                  min="2023-01-01"
                  max="2025-12-31"
                  className={INPUT_CLASS}
                  {...register('startDate', {
                    required: 'Start date is required.',
                  })}
                />
              </FieldWrapper>

              <FieldWrapper
                label="Ending Date"
                htmlFor="rep-end"
                error={errors.endDate?.message}
              >
                <input
                  id="rep-end"
                  type="date"
                  min="2023-01-01"
                  max="2025-12-31"
                  className={INPUT_CLASS}
                  {...register('endDate', {
                    required: 'End date is required.',
                    validate: (val) => {
                      const s = getValues('startDate');
                      return !s || val >= s
                        ? true
                        : 'End date must follow start date.';
                    },
                  })}
                />
              </FieldWrapper>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                accent="cream"
                size="md"
                loading={loading}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                className="w-full"
              >
                Generate Report Preview
              </Button>
            </div>
          </form>

          <div className="rounded-xl bg-gradient-to-br from-[#F7F0E2] via-[#EDF7F3] to-[#F2EFFB] border border-[#DCE2DE] p-3.5 text-xs text-[#465E6E] space-y-1.5">
            <p className="font-semibold text-[#152836]">
              Export Formats Included
            </p>
            <p>
              <strong className="text-[#1A5C92]">PDF:</strong> Formatted briefing with statistics, chart snapshot, findings, and record extract.
            </p>
            <p>
              <strong className="text-[#1F8363]">CSV / Excel:</strong> Full tabular observations and summary sheet for downstream analysis.
            </p>
          </div>
        </Card>

        {/* Right: Multi-Color Report Document Preview */}
        <div className="lg:col-span-8 space-y-4">
          {error && (
            <ErrorState
              message={error}
              onRetry={() => void buildPreview(getValues(), false)}
            />
          )}

          {loading && !report && (
            <LoadingState label="Compiling groundwater analytical report..." />
          )}

          {report && (
            <Card padding="none" className="overflow-hidden border-[#D5E3EC]">
              {/* Multi-Tone Document Header */}
              <div className="bg-gradient-to-r from-[#1A5C92] via-[#17898D] to-[#5A489B] text-white px-5 py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#D2ECF5] block">
                    HydroStrata Analytical Briefing
                  </span>
                  <h2 className="text-base sm:text-lg font-bold font-display">
                    {report.title}
                  </h2>
                  <p className="text-xs text-[#E7F4F9] mt-0.5">
                    {report.subtitle}
                  </p>
                </div>
                <div className="text-left sm:text-right text-xs text-[#E2EEF7] shrink-0">
                  <p className="font-mono font-semibold text-white">
                    {report.reportId}
                  </p>
                  <p className="mt-0.5">
                    {formatDateTimeDisplay(report.generatedAt)}
                  </p>
                </div>
              </div>

              <div className="p-5 space-y-5 bg-white">
                {/* Data Source Banner */}
                <div className="rounded-xl border border-[#C6E5D4] bg-gradient-to-r from-[#ECFBF4] to-[#F1F9FD] px-3.5 py-2.5 text-xs text-[#195944]">
                  {report.isMockData ? (
                    <>
                      <strong>ML Demonstration Preview:</strong> Analytical metrics come from the real 5-state CSV dataset; ML forecast trajectories fall back to deterministic simulation when FastAPI is offline.
                    </>
                  ) : (
                    <>
                      <strong>Dataset Analytical Briefing:</strong> Statistics and monthly aggregates are compiled directly from <code>groundwater_best_5states_3yrs.csv</code> (2023–2025).
                    </>
                  )}
                </div>

                {/* Selected Scope Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#D4E4ED] bg-gradient-to-r from-[#F3F9FD] via-[#F4FBF7] to-[#F8F5FD] p-3.5 text-xs">
                  <div>
                    <span className="text-[#5B707E] block">Selected Scope</span>
                    <span className="font-semibold text-[#152836]">
                      {report.scopeLabel}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5B707E] block">
                      Observation Window
                    </span>
                    <span className="font-semibold text-[#152836] tabular-nums">
                      {formatDateDisplay(report.filters.startDate)} –{' '}
                      {formatDateDisplay(report.filters.endDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5B707E] block">
                      Network Coverage
                    </span>
                    <span className="font-semibold text-[#1A5C92] tabular-nums">
                      {report.stationCount} stations · {report.summary.count}{' '}
                      records
                    </span>
                  </div>
                </div>

                {/* Multi-Color Statistical Summary Grid */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#536B7A] mb-2.5">
                    Statistical Summary (Depth to Water Level)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                    <div className="rounded-xl border border-[#C6DFF1] p-2.5 bg-gradient-to-br from-[#E7F4FC] to-white">
                      <span className="text-[11px] text-[#1A5C92] block font-medium">
                        Mean
                      </span>
                      <span className="text-sm font-bold font-mono text-[#134C7A] tabular-nums">
                        {formatNumber(report.summary.mean)} m
                      </span>
                    </div>
                    <div className="rounded-xl border border-[#E6DAC2] p-2.5 bg-gradient-to-br from-[#FAF3E4] to-white">
                      <span className="text-[11px] text-[#705333] block font-medium">
                        Median
                      </span>
                      <span className="text-sm font-bold font-mono text-[#553D23] tabular-nums">
                        {formatNumber(report.summary.median)} m
                      </span>
                    </div>
                    <div className="rounded-xl border border-[#BFE6D2] p-2.5 bg-gradient-to-br from-[#E5F7EE] to-white">
                      <span className="text-[11px] text-[#187053] block font-medium">
                        Minimum
                      </span>
                      <span className="text-sm font-bold font-mono text-[#12563F] tabular-nums">
                        {formatNumber(report.summary.min)} m
                      </span>
                    </div>
                    <div className="rounded-xl border border-[#F0CEBA] p-2.5 bg-gradient-to-br from-[#FCEEE5] to-white">
                      <span className="text-[11px] text-[#AC562A] block font-medium">
                        Maximum
                      </span>
                      <span className="text-sm font-bold font-mono text-[#87401D] tabular-nums">
                        {formatNumber(report.summary.max)} m
                      </span>
                    </div>
                    <div className="rounded-xl border border-[#D7CEF0] p-2.5 bg-gradient-to-br from-[#EFEBFB] to-white">
                      <span className="text-[11px] text-[#564495] block font-medium">
                        Std. Dev.
                      </span>
                      <span className="text-sm font-bold font-mono text-[#423275] tabular-nums">
                        {formatNumber(report.summary.stdDev)} m
                      </span>
                    </div>
                    <div className="rounded-xl border border-[#BDE5E4] p-2.5 bg-gradient-to-br from-[#E3F7F6] to-white">
                      <span className="text-[11px] text-[#137C80] block font-medium">
                        Monsoon Shift
                      </span>
                      <span className="text-sm font-bold font-mono text-[#0F5D61] tabular-nums">
                        {report.rechargeDeltaMeters !== null
                          ? `${report.rechargeDeltaMeters >= 0 ? '+' : ''}${formatNumber(report.rechargeDeltaMeters)} m`
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Embedded Analytical Chart (Captured into PDF) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#536B7A]">
                      Analytical Visualization
                    </h3>
                    <span className="rounded-full bg-[#E8F4FA] px-2.5 py-0.5 text-[11px] font-medium text-[#1A5C92]">
                      Included in PDF export
                    </span>
                  </div>

                  {report.trendSeries.length === 0 ? (
                    <EmptyState
                      title="No data available for selected report period"
                      description="Broaden your date window or location scope to populate charts and tables."
                    />
                  ) : (
                    <div
                      ref={chartContainerRef}
                      className="h-64 w-full rounded-xl border border-[#D4E4ED] bg-gradient-to-b from-[#FAFDFE] to-white p-3"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        {report.reportType === 'seasonal_analysis' ? (
                          <ComposedChart data={report.trendSeries}>
                            <CartesianGrid
                              stroke={CHART_COLORS.grid}
                              strokeDasharray="3 3"
                              vertical={false}
                            />
                            <XAxis dataKey="label" {...CHART_AXIS_PROPS} />
                            <YAxis
                              yAxisId="left"
                              {...CHART_AXIS_PROPS}
                              unit=" m"
                              width={44}
                            />
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              {...CHART_AXIS_PROPS}
                              width={52}
                            />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar
                              yAxisId="left"
                              dataKey="value"
                              name="Avg Depth (m bgl)"
                              fill={CHART_COLORS.lavender}
                              radius={[4, 4, 0, 0]}
                              barSize={30}
                            />
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="secondary"
                              name="Raw Readings"
                              stroke={CHART_COLORS.aqua}
                              strokeWidth={2.4}
                            />
                          </ComposedChart>
                        ) : report.reportType === 'location_wise' ? (
                          <BarChart data={report.trendSeries}>
                            <CartesianGrid
                              stroke={CHART_COLORS.grid}
                              strokeDasharray="3 3"
                              vertical={false}
                            />
                            <XAxis dataKey="label" {...CHART_AXIS_PROPS} />
                            <YAxis
                              {...CHART_AXIS_PROPS}
                              unit=" m"
                              width={44}
                            />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Bar
                              dataKey="value"
                              name="Mean Depth (m bgl)"
                              fill={CHART_COLORS.turquoise}
                              radius={[4, 4, 0, 0]}
                              barSize={26}
                            />
                          </BarChart>
                        ) : report.reportType === 'ml_prediction' ? (
                          <LineChart data={report.trendSeries}>
                            <CartesianGrid
                              stroke={CHART_COLORS.grid}
                              strokeDasharray="3 3"
                              vertical={false}
                            />
                            <XAxis dataKey="label" {...CHART_AXIS_PROPS} />
                            <YAxis
                              {...CHART_AXIS_PROPS}
                              unit=" m"
                              width={46}
                            />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Line
                              type="monotone"
                              dataKey="value"
                              name="Water Level (m bgl)"
                              stroke={CHART_COLORS.ocean}
                              strokeWidth={2.3}
                              dot={{ r: 2.5 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="secondary"
                              name="ML Forecast / Fit"
                              stroke={CHART_COLORS.peach}
                              strokeWidth={2.2}
                              strokeDasharray="4 3"
                              dot={false}
                            />
                          </LineChart>
                        ) : (
                          <AreaChart data={report.trendSeries}>
                            <defs>
                              <linearGradient id="reportMultiFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#1A5C92" stopOpacity={0.25} />
                                <stop offset="55%" stopColor="#17898D" stopOpacity={0.12} />
                                <stop offset="95%" stopColor="#17898D" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid
                              stroke={CHART_COLORS.grid}
                              strokeDasharray="3 3"
                              vertical={false}
                            />
                            <XAxis dataKey="label" {...CHART_AXIS_PROPS} />
                            <YAxis
                              {...CHART_AXIS_PROPS}
                              unit=" m"
                              width={46}
                            />
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Area
                              type="monotone"
                              dataKey="value"
                              name="Water Level (m bgl)"
                              stroke={CHART_COLORS.ocean}
                              fill="url(#reportMultiFill)"
                              strokeWidth={2.3}
                              dot={{ r: 2.5, fill: CHART_COLORS.ocean }}
                            />
                          </AreaChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Key Findings */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#536B7A] mb-2">
                    Key Findings
                  </h3>
                  <ul className="space-y-2 text-xs sm:text-[13px] text-[#152836] bg-gradient-to-br from-[#F4FAF6] via-[#FAF6EE] to-[#F5F3FC] border border-[#D4E4DE] rounded-xl p-4">
                    {report.keyFindings.map((item, idx) => {
                      const dotColors = [
                        'bg-[#1A5C92]',
                        'bg-[#17898D]',
                        'bg-[#1F8363]',
                        'bg-[#6654A8]',
                      ];
                      return (
                        <li key={item} className="flex items-start gap-2.5">
                          <span
                            className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${
                              dotColors[idx % dotColors.length]
                            }`}
                          />
                          <span>{item}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* ML Performance Add-on for ML Prediction Report */}
                {report.predictionResult && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#536B7A] mb-2">
                      ML Model Performance Summary ({report.predictionResult.model.shortName})
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                      <div className="rounded-xl border border-[#BCE6E4] bg-[#E8F8F7] p-2.5">
                        <span className="text-[#14797D] block">MAE</span>
                        <strong className="font-mono text-[#0F5D61]">
                          {formatNumber(report.predictionResult.metrics.mae)} m
                        </strong>
                      </div>
                      <div className="rounded-xl border border-[#BEE5D2] bg-[#E8F8F0] p-2.5">
                        <span className="text-[#187053] block">RMSE</span>
                        <strong className="font-mono text-[#12563F]">
                          {formatNumber(report.predictionResult.metrics.rmse)} m
                        </strong>
                      </div>
                      <div className="rounded-xl border border-[#D5CEF0] bg-[#EFEBFB] p-2.5">
                        <span className="text-[#564495] block">R² Score</span>
                        <strong className="font-mono text-[#423275]">
                          {formatNumber(
                            report.predictionResult.metrics.rSquared,
                            3
                          )}
                        </strong>
                      </div>
                      <div className="rounded-xl border border-[#C6DFF1] bg-[#E7F4FC] p-2.5">
                        <span className="text-[#1A5C92] block">
                          12-Mo Projection
                        </span>
                        <strong className="font-mono text-[#134C7A]">
                          {formatNumber(
                            report.predictionResult.metrics.projectedEndLevelMbgl
                          )}{' '}
                          m bgl
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Record Preview Extract */}
                {report.tableRows.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#536B7A]">
                        Observation Extract Preview
                      </h3>
                      <span className="text-[11px] text-[#5B707E] tabular-nums">
                        Showing first {Math.min(8, report.tableRows.length)} of{' '}
                        {report.tableRows.length} rows
                      </span>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-[#CFE1EC]">
                      <table className="min-w-full divide-y divide-[#DCE8EF] text-xs text-left">
                        <thead className="bg-gradient-to-r from-[#FAF3E4] via-[#E9F7F0] to-[#EAF4FC]">
                          <tr>
                            <th className="px-3 py-2 font-semibold text-[#2E4658]">
                              Date
                            </th>
                            <th className="px-3 py-2 font-semibold text-[#2E4658]">
                              Station
                            </th>
                            <th className="px-3 py-2 font-semibold text-[#2E4658]">
                              District
                            </th>
                            <th className="px-3 py-2 font-semibold text-[#2E4658]">
                              Season
                            </th>
                            <th className="px-3 py-2 font-semibold text-[#2E4658] text-right">
                              Depth (m bgl)
                            </th>
                            <th className="px-3 py-2 font-semibold text-[#2E4658]">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFF3F6] bg-white">
                          {report.tableRows.slice(0, 8).map((row) => (
                            <tr key={row.id} className="hover:bg-[#F4FAFD]">
                              <td className="px-3 py-2 tabular-nums">
                                {formatDateDisplay(row.observationDate)}
                              </td>
                              <td className="px-3 py-2 font-medium">
                                {row.stationName}
                              </td>
                              <td className="px-3 py-2">{row.districtName}</td>
                              <td className="px-3 py-2">{row.season}</td>
                              <td className="px-3 py-2 text-right font-mono font-semibold text-[#1A5C92] tabular-nums">
                                {formatNumber(row.waterLevelMbgl)}
                              </td>
                              <td className="px-3 py-2">
                                <Badge variant={row.status}>{row.status}</Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
