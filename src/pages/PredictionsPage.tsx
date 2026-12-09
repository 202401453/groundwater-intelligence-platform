import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  Activity,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Play,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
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
import { InfoTooltip } from '../components/common/InfoTooltip';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorState, LoadingState } from '../components/common/States';
import { ToastContainer } from '../components/common/ToastContainer';
import { BoreholeComparisonVisual } from '../components/visuals/HydroVisuals';
import { useDatasetMetadata } from '../hooks/useDatasetMetadata';
import { useToast } from '../hooks/useToast';
import { groundwaterService } from '../services/groundwaterService';
import { predictionService } from '../services/predictionService';
import {
  MLModelId,
  PredictionRequest,
  PredictionResult,
} from '../types/groundwater';
import { formatNumber } from '../utils/formatters';

const HORIZON_OPTIONS: Array<{ value: 3 | 6 | 12 | 24; label: string }> = [
  { value: 3, label: '3 Months (Short-Term)' },
  { value: 6, label: '6 Months (Seasonal)' },
  { value: 12, label: '12 Months (Annual Cycle)' },
  { value: 24, label: '24 Months (Multi-Year)' },
];

const DEFAULT_PREDICTION_REQUEST: PredictionRequest = {
  stateId: 'GJ',
  districtId: 'GJ-AHMEDABAD',
  stationId: '',
  horizonMonths: 12,
  modelId: 'xgboost',
};

const MODEL_CARD_STYLES: Record<
  MLModelId,
  { selected: string; unselected: string; badge: 'sky' | 'mint' | 'lavender' }
> = {
  linear_regression: {
    selected:
      'border-[#2B84C2] bg-gradient-to-br from-[#E3F2FC] to-[#F5FAFE] shadow-xs',
    unselected:
      'border-[#D2E3F0] bg-white/90 hover:bg-[#F3F9FD]',
    badge: 'sky',
  },
  random_forest: {
    selected:
      'border-[#1F8363] bg-gradient-to-br from-[#E2F7EE] to-[#F3FCF8] shadow-xs',
    unselected:
      'border-[#CCE6D8] bg-white/90 hover:bg-[#F2FBF7]',
    badge: 'mint',
  },
  xgboost: {
    selected:
      'border-[#6654A8] bg-gradient-to-br from-[#EFEBFB] via-[#F9F3EC] to-white shadow-xs',
    unselected:
      'border-[#DBD3F0] bg-white/90 hover:bg-[#F7F5FD]',
    badge: 'lavender',
  },
};

export function PredictionsPage() {
  const { toasts, showToast, dismissToast } = useToast();
  const { states, stations } = useDatasetMetadata();
  const models = useMemo(() => predictionService.getAvailableModels(), []);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
  } = useForm<PredictionRequest>({
    defaultValues: DEFAULT_PREDICTION_REQUEST,
  });

  const watchedStateId = useWatch({ control, name: 'stateId' });
  const watchedDistrictId = useWatch({ control, name: 'districtId' });
  const watchedStationId = useWatch({ control, name: 'stationId' });
  const watchedHorizon = useWatch({ control, name: 'horizonMonths' });
  const watchedModelId = useWatch({ control, name: 'modelId' });

  const districtOptions = useMemo(
    () => groundwaterService.getDistrictsByState(watchedStateId),
    [watchedStateId, states]
  );

  const stationOptions = useMemo(
    () =>
      stations.filter(
        (st) =>
          st.stateId === watchedStateId && st.districtId === watchedDistrictId
      ),
    [stations, watchedStateId, watchedDistrictId]
  );

  const selectedModelMeta = useMemo(
    () => models.find((m) => m.id === watchedModelId) ?? models[2],
    [models, watchedModelId]
  );

  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const activeModelMeta = prediction?.model ?? selectedModelMeta;

  const runForecast = async (req: PredictionRequest, notify = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await predictionService.generatePrediction(req);
      setPrediction(res);
      if (notify) {
        showToast(
          'Prediction Generated',
          `${res.model.shortName} ${res.horizonMonths}-month forecast ready for ${res.station.name}.`
        );
      }
    } catch (err) {
      const apiMsg =
        typeof err === 'object' &&
        err !== null &&
        'message' in err &&
        typeof (err as { message?: unknown }).message === 'string'
          ? (err as { message: string }).message
          : null;
      setError(
        err instanceof Error
          ? err.message
          : apiMsg || 'Prediction request failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (stations.length === 0) return;
    const currentId = getValues('stationId');
    if (currentId && stations.some((s) => s.id === currentId)) return;

    const firstState = states.find((s) => s.id === 'GJ') ?? states[0];
    const firstDist = firstState?.districts[0];
    const firstStation =
      stations.find(
        (s) => s.stateId === firstState?.id && s.districtId === firstDist?.id
      ) ?? stations[0];

    if (!firstStation) return;
    const initReq: PredictionRequest = {
      stateId: firstStation.stateId,
      districtId: firstStation.districtId,
      stationId: firstStation.id,
      horizonMonths: 12,
      modelId: getValues('modelId') || 'xgboost',
    };
    setValue('stateId', initReq.stateId);
    setValue('districtId', initReq.districtId);
    setValue('stationId', initReq.stationId);
    void runForecast(initReq, false);
  }, [stations, states]);

  const handleStateChange = (newStateId: string) => {
    const newDistricts = groundwaterService.getDistrictsByState(newStateId);
    const firstDist = newDistricts[0]?.id ?? '';
    const firstStation =
      stations.find(
        (s) => s.stateId === newStateId && s.districtId === firstDist
      )?.id ?? '';
    setValue('stateId', newStateId);
    setValue('districtId', firstDist);
    setValue('stationId', firstStation);
  };

  const handleDistrictChange = (newDistrictId: string) => {
    const firstStation =
      stations.find(
        (s) => s.stateId === watchedStateId && s.districtId === newDistrictId
      )?.id ?? '';
    setValue('districtId', newDistrictId);
    setValue('stationId', firstStation);
  };

  const onSubmit = (values: PredictionRequest) => {
    void runForecast(
      {
        ...values,
        horizonMonths: Number(values.horizonMonths) as 3 | 6 | 12 | 24,
      },
      true
    );
  };

  const forecastBoundaryLabel = useMemo(() => {
    if (!prediction) return undefined;
    const lastHist = [...prediction.series]
      .reverse()
      .find((pt) => pt.phase === 'historical');
    return lastHist?.dateLabel;
  }, [prediction]);

  const forecastOnlyRows = useMemo(() => {
    if (!prediction) return [];
    return prediction.series.filter((pt) => pt.phase === 'forecast');
  }, [prediction]);

  return (
    <div className="space-y-5">
      <PageHeader
        theme="predictions"
        artwork="strata"
        icon={<BrainCircuit className="h-5 w-5" />}
        badge={<Badge variant="lavender">Predictive Intelligence</Badge>}
        title="Groundwater ML Prediction System"
        description="Configure location, forecast horizon, and regression architecture to project future groundwater levels."
      />

      {/* Demonstration vs Live FastAPI Inference Banner */}
      {!prediction || prediction.isDemonstration ? (
        <div className="rounded-2xl border border-[#EBCEAE] bg-gradient-to-r from-[#FDF4E7] via-[#FBF1F5] to-[#EEF6FA] px-4 py-3 flex items-start gap-2.5 text-xs text-[#6E451B] card-soft-shadow">
          <FlaskConical className="h-4 w-4 shrink-0 mt-0.5 text-[#B55D30]" />
          <div>
            <strong className="font-semibold">Demonstration Inference Mode:</strong>{' '}
            Forecasts and validation metrics below are deterministic mock outputs generated in the isolated frontend service layer (<code>predictionService.ts</code>). Connecting a FastAPI ML inference endpoint will replace these demonstration values seamlessly.
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#BFE6D7] bg-gradient-to-r from-[#ECFBF4] via-[#EFF9FC] to-[#F3F1FC] px-4 py-3 flex items-start gap-2.5 text-xs text-[#195944] card-soft-shadow">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#1F8363]" />
          <div>
            <strong className="font-semibold">Live FastAPI ML Inference Active:</strong>{' '}
            Forecast trajectory and validation metrics below are served live from your FastAPI backend via{' '}
            <code>predictionService.ts</code> using trained Colab model artifacts.
          </div>
        </div>
      )}

      {/* Multi-Color Prediction Studio */}
      <Card tone="lavender-aqua">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <FieldWrapper label="State" htmlFor="pred-state">
              <select
                id="pred-state"
                className={SELECT_CLASS}
                value={watchedStateId}
                {...register('stateId', {
                  onChange: (e) => handleStateChange(e.target.value),
                })}
              >
                {states.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            <FieldWrapper label="District" htmlFor="pred-district">
              <select
                id="pred-district"
                className={SELECT_CLASS}
                value={watchedDistrictId}
                {...register('districtId', {
                  onChange: (e) => handleDistrictChange(e.target.value),
                })}
              >
                {districtOptions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            <FieldWrapper label="Monitoring Station" htmlFor="pred-station">
              <select
                id="pred-station"
                className={SELECT_CLASS}
                value={watchedStationId}
                {...register('stationId')}
              >
                {stationOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            <FieldWrapper label="Prediction Duration" htmlFor="pred-horizon">
              <select
                id="pred-horizon"
                className={SELECT_CLASS}
                value={watchedHorizon}
                {...register('horizonMonths', { valueAsNumber: true })}
              >
                {HORIZON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            <FieldWrapper label="ML Model" htmlFor="pred-model">
              <select
                id="pred-model"
                className={SELECT_CLASS}
                value={watchedModelId}
                {...register('modelId')}
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.shortName}
                  </option>
                ))}
              </select>
            </FieldWrapper>
          </div>

          {/* Distinct Multi-Color Model Selector Cards + Generate CTA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-3 border-t border-[#D3DDF0] items-center">
            <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {models.map((model) => {
                const isSelected = watchedModelId === model.id;
                const cardStyle = MODEL_CARD_STYLES[model.id];
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => setValue('modelId', model.id as MLModelId)}
                    className={`text-left rounded-xl border p-3 transition-all duration-150 cursor-pointer ${
                      isSelected ? cardStyle.selected : cardStyle.unselected
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#152836]">
                        {model.shortName}
                      </span>
                      {isSelected ? (
                        <CheckCircle2 className="h-4 w-4 text-[#1A5C92] shrink-0" />
                      ) : (
                        <Badge variant={cardStyle.badge}>Select</Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-[#4D6372] mt-1 line-clamp-2">
                      {model.algorithmFamily}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-3 flex justify-end">
              <Button
                type="submit"
                variant="primary"
                accent="lavender"
                size="md"
                loading={loading}
                leftIcon={<Play className="h-3.5 w-3.5" />}
                className="w-full lg:w-auto"
              >
                Generate Prediction
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => void runForecast(getValues(), false)}
        />
      )}
      {loading && !prediction && (
        <LoadingState label="Running groundwater ML forecast..." />
      )}

      {prediction && (
        <>
          {/* Results Header, Interpretation & Borehole Column Visual */}
          <Card tone="sand-aqua" className="relative overflow-hidden space-y-3">
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-right opacity-22"
              style={{ backgroundImage: "url('/images/monsoon-hydrology-hero.jpg')" }}
              aria-hidden="true"
            />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-8 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#142836]">
                    Forecast Results — {prediction.station.name}
                  </h2>
                  <Badge variant={prediction.isDemonstration ? 'demo' : 'mint'}>
                    {prediction.isDemonstration ? 'Demo ML Output' : 'Live FastAPI ML Output'}
                  </Badge>
                  <Badge variant={prediction.metrics.projectedStatus}>
                    Projected: {prediction.metrics.projectedStatus}
                  </Badge>
                </div>
                <p className="text-xs text-[#455D6C]">
                  {prediction.station.districtName}, {prediction.station.stateName} · Aquifer:{' '}
                  {prediction.station.aquiferType} · Horizon:{' '}
                  {prediction.horizonMonths} Months · Model: {prediction.model.name}
                </p>
                <p className="text-xs sm:text-sm text-[#142836] bg-white/90 border border-[#D4E2E6] rounded-xl px-4 py-2.5">
                  {prediction.interpretation}
                </p>
              </div>

              <div className="lg:col-span-4">
                <BoreholeComparisonVisual
                  wellDepthMeters={prediction.station.wellDepthMeters}
                  currentLevelMbgl={prediction.station.latestLevelMbgl}
                  projectedLevelMbgl={prediction.metrics.projectedEndLevelMbgl}
                />
              </div>
            </div>
          </Card>

          {/* Diverse Multi-Color Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <MetricCard
              label="Projected Horizon End"
              value={formatNumber(prediction.metrics.projectedEndLevelMbgl)}
              unit="m bgl"
              subtext={`Net shift: ${prediction.metrics.projectedChangeMeters > 0 ? '+' : ''}${formatNumber(prediction.metrics.projectedChangeMeters)} m`}
              accent="sky"
              icon={
                prediction.metrics.projectedChangeMeters > 0 ? (
                  <TrendingUp className="h-4 w-4 text-[#B55D30]" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-[#1F8363]" />
                )
              }
            />
            <MetricCard
              label="MAE (Mean Abs. Error)"
              value={formatNumber(prediction.metrics.mae)}
              unit="m"
              tooltip="Average absolute difference between predicted and actual water levels in meters. Lower is better."
              subtext="Backtest validation error"
              accent="aqua"
              icon={<Activity className="h-4 w-4" />}
            />
            <MetricCard
              label="RMSE (Root Mean Sq.)"
              value={formatNumber(prediction.metrics.rmse)}
              unit="m"
              tooltip="Root Mean Squared Error penalizes larger prediction errors more heavily than MAE. Lower is better."
              subtext="Validation error spread"
              accent="mint"
            />
            <MetricCard
              label="R² Score"
              value={formatNumber(prediction.metrics.rSquared, 3)}
              tooltip="Coefficient of determination (0 to 1). Measures how closely the model captures groundwater variance."
              subtext="Explained variance fit"
              accent="lavender"
              icon={<BrainCircuit className="h-4 w-4" />}
            />
            <MetricCard
              label="Prediction Uncertainty"
              value={`±${formatNumber(prediction.metrics.uncertaintyMarginMeters)}`}
              unit="m (95% PI)"
              tooltip="95% Prediction Interval at the end of the forecast window, reflecting seasonal and multi-month forecast uncertainty."
              subtext="95% confidence band width"
              accent="sand"
            />
          </div>

          {/* Historical + Forecast Trend Visualization */}
          <ChartCard
            title="Historical Observations & Future Groundwater Forecast"
            subtitle="Observed water levels, model backtest fit, and multi-month forecast with 95% prediction interval"
            unitBadge="m bgl"
            tone="ocean"
            accentDotColor={CHART_COLORS.ocean}
            tooltip="Shaded area indicates the 95% prediction interval around future forecasts; dashed vertical line marks forecast start."
            heightClass="h-80"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={prediction.series}
                margin={{ top: 12, right: 20, left: 4, bottom: 6 }}
              >
                <CartesianGrid
                  stroke={CHART_COLORS.grid}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="dateLabel"
                  {...CHART_AXIS_PROPS}
                  interval="preserveStartEnd"
                />
                <YAxis
                  {...CHART_AXIS_PROPS}
                  unit=" m"
                  width={48}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(value, name) => {
                    if (Array.isArray(value)) {
                      return [
                        `${Number(value[0]).toFixed(2)} – ${Number(value[1]).toFixed(2)} m bgl`,
                        '95% Prediction Interval',
                      ];
                    }
                    return [`${Number(value).toFixed(2)} m bgl`, String(name)];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />

                {forecastBoundaryLabel && (
                  <ReferenceLine
                    x={forecastBoundaryLabel}
                    stroke="#6654A8"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Forecast Start',
                      position: 'insideTopRight',
                      fill: '#564495',
                      fontSize: 11,
                    }}
                  />
                )}

                <Area
                  type="monotone"
                  dataKey="bandRange"
                  name="95% Prediction Interval"
                  fill="#BFE8E6"
                  stroke="none"
                  fillOpacity={0.6}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="actualMbgl"
                  name="Actual Observed"
                  stroke={CHART_COLORS.ocean}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: CHART_COLORS.ocean }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="predictedMbgl"
                  name="Model Predicted"
                  stroke={CHART_COLORS.peach}
                  strokeWidth={2.4}
                  strokeDasharray="5 3"
                  dot={{ r: 2.5, fill: CHART_COLORS.peach }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Actual vs Predicted Validation + Model Info */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7">
              <ChartCard
                title="Actual vs Predicted Validation Comparison"
                subtitle="Recent holdout checkpoints comparing observed ground truth against model estimates"
                unitBadge="m bgl"
                tone="mint"
                accentDotColor={CHART_COLORS.mint}
                heightClass="h-68"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={prediction.validationPoints}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid
                      stroke={CHART_COLORS.grid}
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis dataKey="period" {...CHART_AXIS_PROPS} />
                    <YAxis {...CHART_AXIS_PROPS} unit=" m" width={44} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(val, name) => [
                        `${Number(val).toFixed(2)} m bgl`,
                        String(name),
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="actualMbgl"
                      name="Actual"
                      fill="#1A5C92"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="predictedMbgl"
                      name="Predicted"
                      fill="#259B95"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* Selected Model Technical Profile */}
            <div className="lg:col-span-5">
              <Card tone="lavender" className="h-full flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#DCD4F1]">
                    <span className="h-8 w-8 rounded-xl bg-[#E1D8F8] text-[#564495] flex items-center justify-center">
                      <Cpu className="h-4 w-4" />
                    </span>
                    <h3 className="text-sm font-semibold text-[#152836]">
                      Selected Model Specification
                    </h3>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#423275]">
                      {activeModelMeta.name}
                    </p>
                    <p className="text-xs text-[#465E6E] mt-1">
                      {activeModelMeta.description}
                    </p>
                  </div>

                  <div className="text-xs space-y-2 rounded-xl bg-white/90 border border-[#DBD3F0] p-3">
                    <div>
                      <span className="text-[#564495] font-medium">
                        Hydrogeological Suitability:{' '}
                      </span>
                      <span className="text-[#152836]">
                        {activeModelMeta.strengths}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#564495] font-medium">
                        Training Window:{' '}
                      </span>
                      <span className="text-[#152836] font-medium">
                        {activeModelMeta.trainingWindow}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#465E6E] mb-1.5 inline-flex items-center gap-1">
                      Input Features
                      <InfoTooltip
                        title="Predictor Variables"
                        content="Exogenous hydrological and lagged groundwater features used by the FastAPI ML inference pipeline."
                      />
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeModelMeta.featuresUsed.map((feat, idx) => (
                        <Badge
                          key={feat}
                          variant={
                            (['sky', 'mint', 'lavender', 'aqua', 'cream'] as const)[
                              idx % 5
                            ]
                          }
                        >
                          {feat}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Forecast Monthly Schedule Table */}
          <Card tone="cream" padding="sm" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#152836]">
                Monthly Forecast Schedule ({prediction.horizonMonths} Months)
              </h3>
              <span className="text-xs text-[#705333]">
                Includes 95% lower and upper prediction interval bounds
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#DCE5ED] bg-white">
              <table className="min-w-full divide-y divide-[#DCE5ED] text-xs sm:text-[13px] text-left">
                <thead className="bg-gradient-to-r from-[#EFEBFB] via-[#E8F5FC] to-[#FAF3E4]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold text-[#2E4658]">
                      Forecast Month
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-[#2E4658] text-right">
                      Predicted Level (m bgl)
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-[#2E4658] text-right">
                      Lower Bound (95% PI)
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-[#2E4658] text-right">
                      Upper Bound (95% PI)
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-[#2E4658] text-right">
                      Uncertainty (±)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F6] bg-white">
                  {forecastOnlyRows.map((row) => {
                    const spread =
                      row.upperBoundMbgl !== undefined &&
                      row.predictedMbgl !== undefined
                        ? row.upperBoundMbgl - row.predictedMbgl
                        : 0;
                    return (
                      <tr key={row.isoDate} className="hover:bg-[#F5FAFD]">
                        <td className="px-3.5 py-2 font-medium text-[#152836]">
                          {row.dateLabel}
                        </td>
                        <td className="px-3.5 py-2 text-right font-mono font-semibold text-[#1A5C92] tabular-nums">
                          {formatNumber(row.predictedMbgl ?? 0)}
                        </td>
                        <td className="px-3.5 py-2 text-right font-mono text-[#1F8363] tabular-nums">
                          {formatNumber(row.lowerBoundMbgl ?? 0)}
                        </td>
                        <td className="px-3.5 py-2 text-right font-mono text-[#C4683B] tabular-nums">
                          {formatNumber(row.upperBoundMbgl ?? 0)}
                        </td>
                        <td className="px-3.5 py-2 text-right font-mono text-[#564495] tabular-nums">
                          ±{formatNumber(spread)} m
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
