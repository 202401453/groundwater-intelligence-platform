import {
  DistrictComparisonRow,
  HistoricalAnalysisResponse,
  MonthlyVariationPoint,
  PrePostMonsoonItem,
  SeasonalVariationItem,
  StateComparisonItem,
  TrendPoint,
} from '../types/groundwater';
import { roundTo } from '../utils/statistics';
import { ALL_DISTRICTS, AVAILABLE_YEARS, SEASONS } from './mockLocations';
import { MOCK_RECORDS } from './mockRecords';

const MONTH_NAMES = [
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

/**
 * Interpolates a smooth 12-month hydrograph from the 4 seasonal checkpoints
 * (Feb=Winter, May=Pre-Monsoon, Aug=Monsoon, Nov=Post-Monsoon) for clear
 * monthly groundwater exploration.
 */
function interpolateMonthlySeries(
  winterAvg: number,
  preAvg: number,
  monsoonAvg: number,
  postAvg: number,
  avgMonsoonRain: number
): MonthlyVariationPoint[] {
  const weights: Array<{
    monthIndex: number;
    level: number;
    rainFactor: number;
  }> = [
    { monthIndex: 1, level: winterAvg * 0.94 + postAvg * 0.06, rainFactor: 0.04 },
    { monthIndex: 2, level: winterAvg, rainFactor: 0.05 },
    { monthIndex: 3, level: winterAvg * 0.55 + preAvg * 0.45, rainFactor: 0.06 },
    { monthIndex: 4, level: winterAvg * 0.2 + preAvg * 0.8, rainFactor: 0.08 },
    { monthIndex: 5, level: preAvg, rainFactor: 0.12 },
    { monthIndex: 6, level: preAvg * 0.65 + monsoonAvg * 0.35, rainFactor: 0.42 },
    { monthIndex: 7, level: preAvg * 0.25 + monsoonAvg * 0.75, rainFactor: 0.92 },
    { monthIndex: 8, level: monsoonAvg, rainFactor: 1.0 },
    { monthIndex: 9, level: monsoonAvg * 0.55 + postAvg * 0.45, rainFactor: 0.68 },
    { monthIndex: 10, level: monsoonAvg * 0.2 + postAvg * 0.8, rainFactor: 0.28 },
    { monthIndex: 11, level: postAvg, rainFactor: 0.1 },
    { monthIndex: 12, level: postAvg * 0.65 + winterAvg * 0.35, rainFactor: 0.05 },
  ];

  return weights.map((w) => ({
    monthIndex: w.monthIndex,
    monthName: MONTH_NAMES[w.monthIndex - 1],
    avgLevelMbgl: roundTo(w.level, 2),
    rainfallMm: Math.round(avgMonsoonRain * w.rainFactor),
  }));
}

export function buildHistoricalAnalysis(params: {
  selectedDistrictIds: string[];
  stateFilter: string;
  startYear: number;
  endYear: number;
}): HistoricalAnalysisResponse {
  const { selectedDistrictIds, stateFilter, startYear, endYear } = params;

  const yearFiltered = MOCK_RECORDS.filter(
    (r) => r.year >= startYear && r.year <= endYear
  );

  const scopeFiltered =
    stateFilter === 'ALL'
      ? yearFiltered
      : yearFiltered.filter((r) => r.stateId === stateFilter);

  const years = AVAILABLE_YEARS.filter((y) => y >= startYear && y <= endYear);

  // 1. Year-wise groundwater level analysis
  const yearlyTrends: TrendPoint[] = years.map((yr) => {
    const subset = scopeFiltered.filter((r) => r.year === yr);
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
      avgLevelMbgl: roundTo(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
      minLevelMbgl: roundTo(Math.min(...vals), 2),
      maxLevelMbgl: roundTo(Math.max(...vals), 2),
      recordCount: subset.length,
    };
  });

  // 2. Seasonal comparison
  const seasonalComparison: SeasonalVariationItem[] = SEASONS.map((season) => {
    const subset = scopeFiltered.filter((r) => r.season === season);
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

  // 3. Monthly variation derived from seasonal baselines
  const findSeasonAvg = (s: SeasonalVariationItem['season']) =>
    seasonalComparison.find((item) => item.season === s)?.avgLevelMbgl ?? 12;
  const monsoonRain =
    seasonalComparison.find((item) => item.season === 'Monsoon')
      ?.avgRainfallMm ?? 420;

  const monthlyVariation = interpolateMonthlySeries(
    findSeasonAvg('Winter'),
    findSeasonAvg('Pre-Monsoon'),
    findSeasonAvg('Monsoon'),
    findSeasonAvg('Post-Monsoon'),
    monsoonRain
  );

  // 4. Pre-monsoon vs Post-monsoon yearly analysis
  const prePostYearly: PrePostMonsoonItem[] = years.map((yr) => {
    const pre = scopeFiltered.filter(
      (r) => r.year === yr && r.season === 'Pre-Monsoon'
    );
    const post = scopeFiltered.filter(
      (r) => r.year === yr && r.season === 'Post-Monsoon'
    );
    const preAvg =
      pre.length > 0
        ? roundTo(pre.reduce((a, b) => a + b.waterLevelMbgl, 0) / pre.length, 2)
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
  });

  // 5. State rankings (always across all states for chosen year window)
  const stateMap = new Map<
    string,
    { stateName: string; vals: number[]; stations: Set<string>; critical: Set<string> }
  >();
  for (const r of yearFiltered) {
    const entry = stateMap.get(r.stateId) ?? {
      stateName: r.stateName,
      vals: [],
      stations: new Set<string>(),
      critical: new Set<string>(),
    };
    entry.vals.push(r.waterLevelMbgl);
    entry.stations.add(r.stationId);
    if (r.status === 'Critical') entry.critical.add(r.stationId);
    stateMap.set(r.stateId, entry);
  }
  const stateRankings: StateComparisonItem[] = Array.from(stateMap.entries())
    .map(([stateId, item]) => ({
      stateId,
      stateName: item.stateName,
      avgLevelMbgl: roundTo(
        item.vals.reduce((a, b) => a + b, 0) / item.vals.length,
        2
      ),
      stationCount: item.stations.size,
      criticalCount: item.critical.size,
    }))
    .sort((a, b) => b.avgLevelMbgl - a.avgLevelMbgl);

  // 6. District comparison rows
  const districtComparison: DistrictComparisonRow[] = ALL_DISTRICTS.filter(
    (d) => stateFilter === 'ALL' || d.stateId === stateFilter
  )
    .map((d) => {
      const subset = yearFiltered.filter((r) => r.districtId === d.id);
      if (subset.length === 0) return null;
      const pre = subset.filter((r) => r.season === 'Pre-Monsoon');
      const post = subset.filter((r) => r.season === 'Post-Monsoon');
      const startYrSubset = subset.filter((r) => r.year === years[0]);
      const endYrSubset = subset.filter(
        (r) => r.year === years[years.length - 1]
      );

      const avg = roundTo(
        subset.reduce((a, b) => a + b.waterLevelMbgl, 0) / subset.length,
        2
      );
      const preAvg =
        pre.length > 0
          ? roundTo(
              pre.reduce((a, b) => a + b.waterLevelMbgl, 0) / pre.length,
              2
            )
          : avg;
      const postAvg =
        post.length > 0
          ? roundTo(
              post.reduce((a, b) => a + b.waterLevelMbgl, 0) / post.length,
              2
            )
          : avg;

      const startAvg =
        startYrSubset.length > 0
          ? startYrSubset.reduce((a, b) => a + b.waterLevelMbgl, 0) /
            startYrSubset.length
          : avg;
      const endAvg =
        endYrSubset.length > 0
          ? endYrSubset.reduce((a, b) => a + b.waterLevelMbgl, 0) /
            endYrSubset.length
          : avg;

      return {
        districtId: d.id,
        districtName: d.name,
        stateName: d.stateName,
        avgLevelMbgl: avg,
        preMonsoonMbgl: preAvg,
        postMonsoonMbgl: postAvg,
        netRechargeMeters: roundTo(preAvg - postAvg, 2),
        fiveYearChangeMbgl: roundTo(endAvg - startAvg, 2),
        stationCount: new Set(subset.map((r) => r.stationId)).size,
      };
    })
    .filter((row): row is DistrictComparisonRow => row !== null)
    .sort((a, b) => b.avgLevelMbgl - a.avgLevelMbgl);

  // 7. Multi-district comparative time series
  const activeDistrictObjects = ALL_DISTRICTS.filter((d) =>
    selectedDistrictIds.includes(d.id)
  );
  const selectedDistrictNames = activeDistrictObjects.map((d) => d.name);

  const multiDistrictSeries: Array<Record<string, string | number>> = [];
  for (const yr of years) {
    for (const season of ['Pre-Monsoon', 'Post-Monsoon'] as const) {
      const point: Record<string, string | number> = {
        period: `${yr} ${season === 'Pre-Monsoon' ? 'Pre' : 'Post'}`,
      };
      for (const dist of activeDistrictObjects) {
        const matches = yearFiltered.filter(
          (r) =>
            r.districtId === dist.id &&
            r.year === yr &&
            r.season === season
        );
        if (matches.length > 0) {
          point[dist.name] = roundTo(
            matches.reduce((a, b) => a + b.waterLevelMbgl, 0) / matches.length,
            2
          );
        }
      }
      multiDistrictSeries.push(point);
    }
  }

  return {
    yearlyTrends,
    monthlyVariation,
    seasonalComparison,
    prePostYearly,
    stateRankings,
    districtComparison,
    multiDistrictSeries,
    selectedDistrictNames,
    isMockData: true,
  };
}
