import {
  DashboardFilters,
  DashboardOverviewData,
  DepthDistributionBucket,
  GroundwaterRecord,
  PrePostMonsoonItem,
  SeasonalVariationItem,
  StateComparisonItem,
  TrendPoint,
} from '../types/groundwater';
import { roundTo } from '../utils/statistics';
import { AVAILABLE_YEARS, SEASONS } from './mockLocations';
import { MOCK_RECORDS, MOCK_STATIONS } from './mockRecords';

export function buildDashboardOverview(
  filters: DashboardFilters
): DashboardOverviewData {
  const filteredRecords = MOCK_RECORDS.filter((rec) => {
    if (filters.stateId !== 'ALL' && rec.stateId !== filters.stateId) {
      return false;
    }
    if (filters.districtId !== 'ALL' && rec.districtId !== filters.districtId) {
      return false;
    }
    if (filters.year !== 'All' && rec.year !== filters.year) {
      return false;
    }
    if (filters.season !== 'All' && rec.season !== filters.season) {
      return false;
    }
    return true;
  });

  const matchingStations = MOCK_STATIONS.filter((st) => {
    if (filters.stateId !== 'ALL' && st.stateId !== filters.stateId) {
      return false;
    }
    if (filters.districtId !== 'ALL' && st.districtId !== filters.districtId) {
      return false;
    }
    return true;
  });

  const activeRecords: GroundwaterRecord[] = filteredRecords;

  const statesSet = new Set(activeRecords.map((r) => r.stateId));
  const districtsSet = new Set(activeRecords.map((r) => r.districtId));

  let avgLevel = 0;
  let shallowest: GroundwaterRecord | null = null;
  let deepest: GroundwaterRecord | null = null;
  let latestDate = '—';

  if (activeRecords.length > 0) {
    const sum = activeRecords.reduce((acc, r) => acc + r.waterLevelMbgl, 0);
    avgLevel = roundTo(sum / activeRecords.length, 2);
    shallowest = activeRecords.reduce((best, r) =>
      r.waterLevelMbgl < best.waterLevelMbgl ? r : best
    );
    deepest = activeRecords.reduce((worst, r) =>
      r.waterLevelMbgl > worst.waterLevelMbgl ? r : worst
    );
    latestDate = activeRecords[0].observationDate;
  }

  // 1. Trends over time (by year or season-period when single year selected)
  const trendsOverTime: TrendPoint[] =
    filters.year === 'All'
      ? AVAILABLE_YEARS.map((yr) => {
          const subset = activeRecords.filter((r) => r.year === yr);
          if (subset.length === 0) {
            return {
              period: String(yr),
              year: yr,
              avgLevelMbgl: 0,
              minLevelMbgl: 0,
              maxLevelMbgl: 0,
              recordCount: 0,
            };
          }
          const vals = subset.map((r) => r.waterLevelMbgl);
          return {
            period: String(yr),
            year: yr,
            avgLevelMbgl: roundTo(
              vals.reduce((a, b) => a + b, 0) / vals.length,
              2
            ),
            minLevelMbgl: roundTo(Math.min(...vals), 2),
            maxLevelMbgl: roundTo(Math.max(...vals), 2),
            recordCount: subset.length,
          };
        }).filter((p) => p.recordCount > 0)
      : SEASONS.map((season) => {
          const subset = activeRecords.filter((r) => r.season === season);
          if (subset.length === 0) {
            return {
              period: season,
              year: Number(filters.year),
              avgLevelMbgl: 0,
              minLevelMbgl: 0,
              maxLevelMbgl: 0,
              recordCount: 0,
            };
          }
          const vals = subset.map((r) => r.waterLevelMbgl);
          return {
            period: season,
            year: Number(filters.year),
            avgLevelMbgl: roundTo(
              vals.reduce((a, b) => a + b, 0) / vals.length,
              2
            ),
            minLevelMbgl: roundTo(Math.min(...vals), 2),
            maxLevelMbgl: roundTo(Math.max(...vals), 2),
            recordCount: subset.length,
          };
        }).filter((p) => p.recordCount > 0);

  // 2. State-wise comparison
  const stateGrouping = new Map<
    string,
    { stateName: string; levels: number[]; stations: Set<string>; criticalStations: Set<string> }
  >();
  for (const r of activeRecords) {
    const entry = stateGrouping.get(r.stateId) ?? {
      stateName: r.stateName,
      levels: [],
      stations: new Set<string>(),
      criticalStations: new Set<string>(),
    };
    entry.levels.push(r.waterLevelMbgl);
    entry.stations.add(r.stationId);
    if (r.status === 'Critical') {
      entry.criticalStations.add(r.stationId);
    }
    stateGrouping.set(r.stateId, entry);
  }

  const stateComparison: StateComparisonItem[] = Array.from(
    stateGrouping.entries()
  )
    .map(([stateId, item]) => ({
      stateId,
      stateName: item.stateName,
      avgLevelMbgl: roundTo(
        item.levels.reduce((a, b) => a + b, 0) / item.levels.length,
        2
      ),
      stationCount: item.stations.size,
      criticalCount: item.criticalStations.size,
    }))
    .sort((a, b) => b.avgLevelMbgl - a.avgLevelMbgl);

  // 3. Seasonal variation (ignoring season filter when user specifically inspects single season? Better: respect all filters except show available seasons)
  const seasonalBase = MOCK_RECORDS.filter((rec) => {
    if (filters.stateId !== 'ALL' && rec.stateId !== filters.stateId) {
      return false;
    }
    if (filters.districtId !== 'ALL' && rec.districtId !== filters.districtId) {
      return false;
    }
    if (filters.year !== 'All' && rec.year !== filters.year) {
      return false;
    }
    return true;
  });

  const seasonalVariation: SeasonalVariationItem[] = SEASONS.map((season) => {
    const subset = seasonalBase.filter((r) => r.season === season);
    if (subset.length === 0) {
      return {
        season,
        avgLevelMbgl: 0,
        minLevelMbgl: 0,
        maxLevelMbgl: 0,
        avgRainfallMm: 0,
      };
    }
    const vals = subset.map((r) => r.waterLevelMbgl);
    const rain = subset.map((r) => r.rainfallMm ?? 0);
    return {
      season,
      avgLevelMbgl: roundTo(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
      minLevelMbgl: roundTo(Math.min(...vals), 2),
      maxLevelMbgl: roundTo(Math.max(...vals), 2),
      avgRainfallMm: Math.round(rain.reduce((a, b) => a + b, 0) / rain.length),
    };
  });

  // 4. Pre-monsoon vs Post-monsoon comparison across states (or years if single state selected)
  const prePostComparison: PrePostMonsoonItem[] =
    filters.stateId === 'ALL'
      ? Array.from(stateGrouping.entries()).map(([, item]) => {
          const stRecords = seasonalBase.filter(
            (r) => r.stateName === item.stateName
          );
          const pre = stRecords.filter((r) => r.season === 'Pre-Monsoon');
          const post = stRecords.filter((r) => r.season === 'Post-Monsoon');
          const preAvg =
            pre.length > 0
              ? roundTo(
                  pre.reduce((a, b) => a + b.waterLevelMbgl, 0) / pre.length,
                  2
                )
              : 0;
          const postAvg =
            post.length > 0
              ? roundTo(
                  post.reduce((a, b) => a + b.waterLevelMbgl, 0) / post.length,
                  2
                )
              : 0;
          return {
            label: item.stateName,
            preMonsoonMbgl: preAvg,
            postMonsoonMbgl: postAvg,
            rechargeGainMeters: roundTo(preAvg - postAvg, 2),
          };
        })
      : AVAILABLE_YEARS.map((yr) => {
          const yrRecords = seasonalBase.filter((r) => r.year === yr);
          const pre = yrRecords.filter((r) => r.season === 'Pre-Monsoon');
          const post = yrRecords.filter((r) => r.season === 'Post-Monsoon');
          const preAvg =
            pre.length > 0
              ? roundTo(
                  pre.reduce((a, b) => a + b.waterLevelMbgl, 0) / pre.length,
                  2
                )
              : 0;
          const postAvg =
            post.length > 0
              ? roundTo(
                  post.reduce((a, b) => a + b.waterLevelMbgl, 0) / post.length,
                  2
                )
              : 0;
          return {
            label: String(yr),
            preMonsoonMbgl: preAvg,
            postMonsoonMbgl: postAvg,
            rechargeGainMeters: roundTo(preAvg - postAvg, 2),
          };
        }).filter((row) => row.preMonsoonMbgl > 0 || row.postMonsoonMbgl > 0);

  // 5. Depth distribution buckets
  const buckets: Array<{
    label: string;
    min: number;
    max: number;
    hint: DepthDistributionBucket['conditionHint'];
  }> = [
    { label: '0–5 m', min: 0, max: 5, hint: 'Safe' },
    { label: '5–8 m', min: 5, max: 8, hint: 'Safe' },
    { label: '8–12 m', min: 8, max: 12, hint: 'Moderate' },
    { label: '12–15 m', min: 12, max: 15, hint: 'Moderate' },
    { label: '15–22 m', min: 15, max: 22, hint: 'Semi-Critical' },
    { label: '> 22 m', min: 22, max: 999, hint: 'Critical' },
  ];

  const totalObs = activeRecords.length || 1;
  const depthDistribution: DepthDistributionBucket[] = buckets.map((b) => {
    const count = activeRecords.filter(
      (r) => r.waterLevelMbgl >= b.min && r.waterLevelMbgl < b.max
    ).length;
    return {
      rangeLabel: b.label,
      count,
      percentage: roundTo((count / totalObs) * 100, 1),
      conditionHint: b.hint,
    };
  });

  return {
    kpis: {
      totalStations: matchingStations.length,
      totalRecords: activeRecords.length,
      statesCovered: statesSet.size,
      districtsCovered: districtsSet.size,
      averageLevelMbgl: avgLevel,
      latestObservationDate: latestDate,
      shallowestLevelMbgl: shallowest ? shallowest.waterLevelMbgl : 0,
      shallowestLocation: shallowest
        ? `${shallowest.districtName}, ${shallowest.stateId}`
        : '—',
      deepestLevelMbgl: deepest ? deepest.waterLevelMbgl : 0,
      deepestLocation: deepest
        ? `${deepest.districtName}, ${deepest.stateId}`
        : '—',
      isMockData: true,
    },
    trendsOverTime,
    stateComparison,
    seasonalVariation,
    prePostComparison,
    depthDistribution,
  };
}
