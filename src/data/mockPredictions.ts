import {
  GroundwaterRecord,
  MLModelId,
  MLModelMetadata,
  MonitoringStation,
  PredictionRequest,
  PredictionResult,
  PredictionSeriesPoint,
  ValidationComparisonPoint,
} from '../types/groundwater';
import { classifyWaterLevel } from '../utils/formatters';
import { roundTo } from '../utils/statistics';
import { MOCK_RECORDS, MOCK_STATIONS } from './mockRecords';

export const ML_MODELS: MLModelMetadata[] = [
  {
    id: 'linear_regression',
    name: 'Ridge Regression (L2 Regularized Linear)',
    shortName: 'Ridge Regression',
    algorithmFamily: 'L2-Regularized Linear + Fourier Harmonics',
    description:
      'Models long-term secular water table drift combined with annual and semi-annual seasonal harmonics.',
    strengths:
      'Highly interpretable trend slope; stable extrapolation for alluvial aquifers with steady abstraction.',
    trainingWindow: '2023–2025 Multi-Frequency Dataset (Colab Split)',
    featuresUsed: [
      'Lagged DTWL (lag_1, lag_2, lag_3)',
      'Rolling Mean & Std (roll_mean_4)',
      'Cyclical Time (month/doy sin-cos)',
      'Monsoon Flag & Coordinates',
    ],
  },
  {
    id: 'random_forest',
    name: 'Random Forest Regressor',
    shortName: 'Random Forest',
    algorithmFamily: 'Ensemble Decision Trees (200 Estimators)',
    description:
      'Captures non-linear aquifer recharge responses to monsoon intensity and cumulative pumping stress.',
    strengths:
      'Resistant to outlier observation spikes and captures threshold recharge behavior in hard-rock basins.',
    trainingWindow: '2023–2025 Multi-Frequency Dataset (Colab Split)',
    featuresUsed: [
      'Lagged DTWL (lag_1, lag_2, lag_3)',
      'Rolling Mean & Std (roll_mean_4, roll_std_4)',
      'Latitude & Longitude',
      'Cyclical Calendar Harmonics',
      'Measurement Source & Agency',
    ],
  },
  {
    id: 'xgboost',
    name: 'XGBoost Gradient Boosting',
    shortName: 'XGBoost',
    algorithmFamily: 'Gradient Boosted Decision Trees',
    description:
      'Sequential boosting model optimized for multi-horizon hydrological forecasting with tight residual calibration.',
    strengths:
      'Lowest validation RMSE across seasonal transition periods (Pre-Monsoon drawdown to Post-Monsoon recovery).',
    trainingWindow: '2023–2025 Multi-Frequency Dataset (Colab Split)',
    featuresUsed: [
      'Lagged DTWL (lag_1, lag_2, lag_3)',
      'Rolling Mean & Std (roll_mean_4, roll_std_4)',
      'Horizon Delta (dt_hours_lag1)',
      'Cyclical Month/DOY Harmonics',
      'State & District Encoding',
    ],
  },
];

const MODEL_CALIBRATION: Record<
  MLModelId,
  {
    baseMae: number;
    baseRmse: number;
    baseR2: number;
    uncertaintyBase: number;
    trendFactor: number;
    residualScale: number;
  }
> = {
  linear_regression: {
    baseMae: 0.78,
    baseRmse: 0.99,
    baseR2: 0.84,
    uncertaintyBase: 0.92,
    trendFactor: 1.04,
    residualScale: 0.72,
  },
  random_forest: {
    baseMae: 0.54,
    baseRmse: 0.71,
    baseR2: 0.91,
    uncertaintyBase: 0.68,
    trendFactor: 0.95,
    residualScale: 0.45,
  },
  xgboost: {
    baseMae: 0.41,
    baseRmse: 0.56,
    baseR2: 0.94,
    uncertaintyBase: 0.54,
    trendFactor: 0.98,
    residualScale: 0.31,
  },
};

function formatYearMonth(year: number, month: number): {
  isoDate: string;
  label: string;
} {
  const m = String(month).padStart(2, '0');
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return {
    isoDate: `${year}-${m}-15`,
    label: `${monthNames[month - 1]} ${String(year).slice(2)}`,
  };
}

/**
 * Generates deterministic, realistic forecast & validation output for a given
 * station, model, and horizon without any randomness.
 */
export function buildDeterministicPrediction(
  request: PredictionRequest,
  resolvedStation?: MonitoringStation,
  resolvedHistory?: GroundwaterRecord[]
): PredictionResult {
  const station =
    resolvedStation ??
    MOCK_STATIONS.find((s) => s.id === request.stationId) ??
    MOCK_STATIONS[0];
  const model =
    ML_MODELS.find((m) => m.id === request.modelId) ?? ML_MODELS[2];
  const cal = MODEL_CALIBRATION[model.id];

  // Fetch station's recent historical points (2023–2025)
  const rawRecords = resolvedHistory && resolvedHistory.length > 0
    ? [...resolvedHistory].sort((a, b) =>
        a.observationDate.localeCompare(b.observationDate)
      )
    : MOCK_RECORDS.filter(
        (r) => r.stationId === station.id && r.year >= 2023
      ).sort((a, b) => a.observationDate.localeCompare(b.observationDate));
  const stationRecords = rawRecords.slice(-12);

  const stationHash = station.id
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const series: PredictionSeriesPoint[] = [];
  const validationPoints: ValidationComparisonPoint[] = [];

  // Build historical backtest points
  stationRecords.forEach((rec, idx) => {
    const residual = roundTo(
      Math.sin(idx * 1.4 + stationHash * 0.1) * cal.residualScale,
      2
    );
    const backtestPred = roundTo(Math.max(1.2, rec.waterLevelMbgl + residual), 2);
    const { label } = formatYearMonth(rec.year, rec.month);

    series.push({
      dateLabel: label,
      isoDate: rec.observationDate,
      phase: 'historical',
      actualMbgl: rec.waterLevelMbgl,
      predictedMbgl: backtestPred,
    });

    // Keep last 6 checkpoints for Actual vs Predicted inspection
    if (idx >= Math.max(0, stationRecords.length - 6)) {
      validationPoints.push({
        period: `${rec.year} ${rec.season}`,
        actualMbgl: rec.waterLevelMbgl,
        predictedMbgl: backtestPred,
        residualMeters: roundTo(rec.waterLevelMbgl - backtestPred, 2),
      });
    }
  });

  // Connect seamlessly from latest historical point (Nov 2025)
  const lastRecord = stationRecords[stationRecords.length - 1];
  const anchorLevel = lastRecord ? lastRecord.waterLevelMbgl : station.latestLevelMbgl;
  const anchorYear = lastRecord ? lastRecord.year : 2025;
  const anchorMonth = lastRecord ? lastRecord.month : 11;

  // Monthly seasonal wave anchored to Indian monsoon calendar (May deepest, Nov shallowest)
  const seasonalWaveByMonth = [
    -0.5, // Jan
    0.2,  // Feb (Winter)
    0.9,  // Mar
    1.6,  // Apr
    2.1,  // May (Pre-Monsoon peak depth)
    1.3,  // Jun
    -0.1, // Jul
    -1.0, // Aug (Monsoon)
    -1.3, // Sep
    -1.5, // Oct
    -1.6, // Nov (Post-Monsoon shallowest)
    -1.1, // Dec
  ];

  const anchorSeasonOffset = seasonalWaveByMonth[anchorMonth - 1];
  const aquiferFactor =
    station.aquiferType === 'Basalt'
      ? 1.25
      : station.aquiferType === 'Crystalline Hard Rock'
        ? 1.15
        : 0.95;

  let projectedEnd = anchorLevel;

  for (let step = 1; step <= request.horizonMonths; step++) {
    const totalMonthOffset = anchorMonth - 1 + step;
    const forecastYear = anchorYear + Math.floor(totalMonthOffset / 12);
    const forecastMonth = (totalMonthOffset % 12) + 1;
    const { isoDate, label } = formatYearMonth(forecastYear, forecastMonth);

    const seasonalDiff =
      (seasonalWaveByMonth[forecastMonth - 1] - anchorSeasonOffset) *
      aquiferFactor;
    const trendDrift =
      station.annualTrendMbglPerYear * cal.trendFactor * (step / 12);
    const harmonicMicro =
      Math.cos(step * 0.7 + stationHash * 0.05) * 0.14;

    const predicted = roundTo(
      Math.max(
        1.5,
        Math.min(
          station.wellDepthMeters - 2,
          anchorLevel + seasonalDiff + trendDrift + harmonicMicro
        )
      ),
      2
    );

    // Uncertainty widens gradually with forecast horizon
    const margin = roundTo(
      cal.uncertaintyBase * (1 + step * 0.065),
      2
    );
    const lower = roundTo(Math.max(0.8, predicted - margin), 2);
    const upper = roundTo(
      Math.min(station.wellDepthMeters, predicted + margin),
      2
    );

    projectedEnd = predicted;

    series.push({
      dateLabel: label,
      isoDate,
      phase: 'forecast',
      predictedMbgl: predicted,
      lowerBoundMbgl: lower,
      upperBoundMbgl: upper,
      bandRange: [lower, upper],
    });
  }

  // Deterministic station-specific metric tuning
  const stationMetricOffset = ((stationHash % 7) - 3) * 0.02;
  const horizonPenalty = (request.horizonMonths - 3) * 0.012;
  const mae = roundTo(Math.max(0.24, cal.baseMae + stationMetricOffset + horizonPenalty * 0.5), 2);
  const rmse = roundTo(Math.max(mae + 0.12, cal.baseRmse + stationMetricOffset + horizonPenalty), 2);
  const rSquared = roundTo(
    Math.min(0.97, Math.max(0.76, cal.baseR2 - horizonPenalty * 0.45)),
    3
  );
  const lastPoint = series[series.length - 1];
  const finalUncertainty =
    lastPoint && lastPoint.upperBoundMbgl !== undefined && lastPoint.predictedMbgl !== undefined
      ? roundTo(lastPoint.upperBoundMbgl - lastPoint.predictedMbgl, 2)
      : cal.uncertaintyBase;

  const projectedChange = roundTo(projectedEnd - anchorLevel, 2);
  const projectedStatus = classifyWaterLevel(projectedEnd);

  const directionText =
    projectedChange > 0.35
      ? `a net water-table decline (deeper by ${projectedChange.toFixed(2)} m)`
      : projectedChange < -0.35
        ? `a net water-table recovery (shallower by ${Math.abs(projectedChange).toFixed(2)} m)`
        : 'broadly stable seasonal groundwater equilibrium';

  const interpretation = `${model.shortName} projects ${directionText} at ${station.name} over the next ${request.horizonMonths} months, reaching approximately ${projectedEnd.toFixed(2)} m bgl (±${finalUncertainty.toFixed(2)} m 95% PI). Results reflect simulated demonstration parameters calibrated to ${station.aquiferType.toLowerCase()} aquifer seasonality.`;

  return {
    station,
    model,
    horizonMonths: request.horizonMonths,
    generatedAt: new Date().toISOString(),
    isDemonstration: true,
    metrics: {
      mae,
      rmse,
      rSquared,
      uncertaintyMarginMeters: finalUncertainty,
      projectedChangeMeters: projectedChange,
      projectedEndLevelMbgl: projectedEnd,
      projectedStatus,
    },
    series,
    validationPoints,
    interpretation,
  };
}
