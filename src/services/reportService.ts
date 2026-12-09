import { API_CONFIG, apiClient } from '../api/apiClient';
import { buildDeterministicPrediction } from '../data/mockPredictions';
import {
  loadDatasetMetadata,
  loadRecordsByScope,
  loadStationHistory,
  recordMatchesDateWindow,
} from '../data/realDataStore';
import {
  GeneratedReportData,
  MonitoringStation,
  ReportRequest,
  ReportTypeId,
  StateOption,
} from '../types/groundwater';
import { calculateRecordParameterSummary, roundTo } from '../utils/statistics';
import { predictionService } from './predictionService';

export const REPORT_TYPES: Array<{
  id: ReportTypeId;
  label: string;
  description: string;
}> = [
  {
    id: 'historical_analysis',
    label: 'Groundwater Historical Analysis',
    description:
      'Multi-year depth trajectory, long-term trend slope, and aquifer variability summary.',
  },
  {
    id: 'location_wise',
    label: 'Location-wise Groundwater Report',
    description:
      'District and monitoring station status profile, depth extremes, and water quality indicators.',
  },
  {
    id: 'seasonal_analysis',
    label: 'Seasonal Analysis',
    description:
      'Pre-monsoon vs post-monsoon comparison evaluating monsoon recharge recovery.',
  },
  {
    id: 'ml_prediction',
    label: 'ML Prediction Report',
    description:
      'Forecast horizon trajectory, validation accuracy metrics (MAE, RMSE, R²), and uncertainty interval.',
  },
];

function buildScopeLabel(
  req: ReportRequest,
  states: StateOption[],
  stations: MonitoringStation[]
): string {
  if (req.stationId !== 'ALL') {
    const st = stations.find((s) => s.id === req.stationId);
    if (st) return `${st.name} (${st.districtName}, ${st.stateName})`;
  }
  if (req.districtId !== 'ALL') {
    const st = stations.find((s) => s.districtId === req.districtId);
    if (st) return `${st.districtName} District, ${st.stateName}`;
  }
  if (req.stateId !== 'ALL') {
    const state = states.find((s) => s.id === req.stateId);
    if (state) return `${state.name} State`;
  }
  return 'All Monitored States (5-State Dataset Overview)';
}

export const reportService = {
  async generateReportPreview(
    request: ReportRequest
  ): Promise<GeneratedReportData> {
    if (!API_CONFIG.useMockData) {
      const response = await apiClient.post<GeneratedReportData>(
        '/reports/generate',
        request
      );
      return response.data;
    }

    const meta = await loadDatasetMetadata();
    const scopedRecords = await loadRecordsByScope(request.stateId);
    const filtered = scopedRecords.filter((r) => {
      if (request.stateId !== 'ALL' && r.stateId !== request.stateId) {
        return false;
      }
      if (request.districtId !== 'ALL' && r.districtId !== request.districtId) {
        return false;
      }
      if (request.stationId !== 'ALL' && r.stationId !== request.stationId) {
        return false;
      }
      if (!recordMatchesDateWindow(r, request.startDate, request.endDate)) {
        return false;
      }
      return true;
    });

    const summary = calculateRecordParameterSummary(filtered, 'waterLevelMbgl');
    const stationCount = new Set(filtered.map((r) => r.stationId)).size;

    const preRows = filtered.filter((r) => r.season === 'Pre-Monsoon');
    const postRows = filtered.filter((r) => r.season === 'Post-Monsoon');
    const preAvg =
      preRows.length > 0
        ? roundTo(
            preRows.reduce((a, b) => a + b.waterLevelMbgl, 0) / preRows.length,
            2
          )
        : null;
    const postAvg =
      postRows.length > 0
        ? roundTo(
            postRows.reduce((a, b) => a + b.waterLevelMbgl, 0) / postRows.length,
            2
          )
        : null;
    const rechargeDelta =
      preAvg !== null && postAvg !== null ? roundTo(preAvg - postAvg, 2) : null;

    let trendSeries: GeneratedReportData['trendSeries'] = [];
    let predictionResult: GeneratedReportData['predictionResult'] | undefined;

    if (request.reportType === 'seasonal_analysis') {
      const seasons = ['Winter', 'Pre-Monsoon', 'Monsoon', 'Post-Monsoon'] as const;
      trendSeries = seasons.map((season) => {
        const subset = filtered.filter((r) => r.season === season);
        const avg =
          subset.length > 0
            ? roundTo(
                subset.reduce((a, b) => a + b.waterLevelMbgl, 0) / subset.length,
                2
              )
            : 0;
        const totalObs = subset.reduce((a, b) => a + b.readingCount, 0);
        return { label: season, value: avg, secondary: totalObs };
      });
    } else if (request.reportType === 'location_wise') {
      const byGroup = new Map<string, number[]>();
      const groupByStation =
        request.districtId !== 'ALL' || request.stationId !== 'ALL';
      filtered.forEach((r) => {
        const key = groupByStation ? r.stationName : r.districtName;
        const arr = byGroup.get(key) ?? [];
        arr.push(r.waterLevelMbgl);
        byGroup.set(key, arr);
      });
      trendSeries = Array.from(byGroup.entries())
        .map(([label, vals]) => ({
          label,
          value: roundTo(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 12);
    } else if (request.reportType === 'ml_prediction') {
      const targetStation =
        meta.stations.find((s) =>
          request.stationId !== 'ALL'
            ? s.id === request.stationId
            : request.districtId !== 'ALL'
              ? s.districtId === request.districtId
              : request.stateId !== 'ALL'
                ? s.stateId === request.stateId
                : true
        ) ?? meta.stations[0];

      const predReq = {
        stateId: targetStation.stateId,
        districtId: targetStation.districtId,
        stationId: targetStation.id,
        horizonMonths: 12 as const,
        modelId: request.modelId ?? ('xgboost' as const),
      };

      if (API_CONFIG.useLiveMl) {
        try {
          predictionResult = await predictionService.generatePrediction(predReq);
        } catch {
          const hist = await loadStationHistory(targetStation.id);
          predictionResult = buildDeterministicPrediction(
            predReq,
            targetStation,
            hist
          );
        }
      } else {
        const hist = await loadStationHistory(targetStation.id);
        predictionResult = buildDeterministicPrediction(
          predReq,
          targetStation,
          hist
        );
      }

      trendSeries = predictionResult.series.map((pt) => ({
        label: pt.dateLabel,
        value: pt.actualMbgl ?? pt.predictedMbgl ?? 0,
        secondary: pt.predictedMbgl,
      }));
    } else {
      const distinctYears = new Set(filtered.map((r) => r.year));
      if (distinctYears.size <= 1) {
        const byMonth = new Map<string, number[]>();
        filtered.forEach((r) => {
          const ym = `${r.year}-${String(r.month).padStart(2, '0')}`;
          const arr = byMonth.get(ym) ?? [];
          arr.push(r.waterLevelMbgl);
          byMonth.set(ym, arr);
        });
        trendSeries = Array.from(byMonth.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([label, vals]) => ({
            label,
            value: roundTo(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
          }));
      } else {
        trendSeries = meta.datasetInfo.years
          .map((yr) => {
            const subset = filtered.filter((r) => r.year === yr);
            if (subset.length === 0) return null;
            return {
              label: String(yr),
              value: roundTo(
                subset.reduce((a, b) => a + b.waterLevelMbgl, 0) / subset.length,
                2
              ),
            };
          })
          .filter(
            (item): item is { label: string; value: number } => item !== null
          );
      }
    }

    const reportMeta =
      REPORT_TYPES.find((t) => t.id === request.reportType) ?? REPORT_TYPES[0];
    const scopeLabel = buildScopeLabel(request, meta.states, meta.stations);

    const keyFindings: string[] = [];
    if (filtered.length === 0) {
      keyFindings.push(
        'No observation records matched the selected filter window. Widen the date range or relax location constraints.'
      );
    } else {
      keyFindings.push(
        `Mean depth to water level across ${filtered.length} observations (${stationCount} stations) is ${summary.mean.toFixed(2)} m bgl (median ${summary.median.toFixed(2)} m bgl).`
      );
      keyFindings.push(
        `Observed extremes span from ${summary.min.toFixed(2)} m bgl (shallowest) to ${summary.max.toFixed(2)} m bgl (deepest), with standard deviation ${summary.stdDev.toFixed(2)} m.`
      );
      if (rechargeDelta !== null && preAvg !== null && postAvg !== null) {
        keyFindings.push(
          `Seasonal comparison shows Pre-Monsoon average of ${preAvg.toFixed(2)} m bgl recovering to ${postAvg.toFixed(2)} m bgl Post-Monsoon (net recharge shift of ${rechargeDelta >= 0 ? '+' : ''}${rechargeDelta.toFixed(2)} m).`
        );
      }
      if (predictionResult) {
        keyFindings.push(predictionResult.interpretation);
      }
    }

    const typeCode = request.reportType.slice(0, 4).toUpperCase();
    const stateTag = request.stateId === 'ALL' ? 'IND' : request.stateId;
    const reportId = `RPT-${typeCode}-${stateTag}-${request.startDate.slice(0, 4)}${request.endDate.slice(0, 4)}`;

    return {
      reportId,
      title: reportMeta.label,
      subtitle: reportMeta.description,
      reportType: request.reportType,
      generatedAt: new Date().toISOString(),
      scopeLabel,
      filters: request,
      summary,
      stationCount,
      preMonsoonAvgMbgl: preAvg,
      postMonsoonAvgMbgl: postAvg,
      rechargeDeltaMeters: rechargeDelta,
      trendSeries,
      tableRows: filtered,
      predictionResult,
      keyFindings,
      isMockData:
        request.reportType === 'ml_prediction' && predictionResult
          ? predictionResult.isDemonstration
          : false,
    };
  },
};
