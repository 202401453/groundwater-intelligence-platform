import {
  DashboardFilters,
  DashboardOverviewData,
  DatasetInfo,
  DepthDistributionBucket,
  DistrictComparisonRow,
  DistrictOption,
  GroundwaterCondition,
  GroundwaterRecord,
  HistoricalAnalysisResponse,
  MonitoringStation,
  MonthlyVariationPoint,
  PrePostMonsoonItem,
  SeasonalVariationItem,
  SeasonType,
  StateComparisonItem,
  StateOption,
  TrendPoint,
} from '../types/groundwater';
import { classifyWaterLevel } from '../utils/formatters';
import { roundTo } from '../utils/statistics';
import { SEASONS } from './mockLocations';

interface MetadataPayload {
  datasetInfo: DatasetInfo;
  states: StateOption[];
  stations: MonitoringStation[];
}

/** [stationIdx, year, month, avgMbgl, minMbgl, maxMbgl, readingCount, obsDate] */
type CompactMonthlyRow = [number, number, number, number, number, number, number, string];

interface StateRecordsPayload {
  stateId: string;
  records: CompactMonthlyRow[];
}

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

let metadataPromise: Promise<MetadataPayload> | null = null;
let cachedMetadata: MetadataPayload | null = null;
const stateRecordsCache = new Map<string, Promise<GroundwaterRecord[]>>();

export function monthToSeason(month: number): SeasonType {
  if (month <= 2) return 'Winter';
  if (month <= 5) return 'Pre-Monsoon';
  if (month <= 9) return 'Monsoon';
  return 'Post-Monsoon';
}

export function recordMatchesDateWindow(
  record: GroundwaterRecord,
  startDate?: string,
  endDate?: string
): boolean {
  const mm = String(record.month).padStart(2, '0');
  const monthStart = `${record.year}-${mm}-01`;
  const lastDay = new Date(record.year, record.month, 0).getDate();
  const monthEnd = `${record.year}-${mm}-${String(lastDay).padStart(2, '0')}`;
  if (startDate && monthEnd < startDate) return false;
  if (endDate && monthStart > endDate) return false;
  return true;
}

export async function loadDatasetMetadata(): Promise<MetadataPayload> {
  if (cachedMetadata) return cachedMetadata;
  if (!metadataPromise) {
    metadataPromise = fetch('/data/metadata.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load groundwater metadata (${res.status})`);
        }
        return res.json() as Promise<MetadataPayload>;
      })
      .then((payload) => {
        cachedMetadata = payload;
        return payload;
      });
  }
  return metadataPromise;
}

export function getCachedMetadata(): MetadataPayload | null {
  return cachedMetadata;
}

export function getCachedDistrictsByState(stateId: string): DistrictOption[] {
  const states = cachedMetadata?.states ?? [];
  if (!stateId || stateId === 'ALL') {
    return states.flatMap((s) => s.districts);
  }
  return states.find((s) => s.id === stateId)?.districts ?? [];
}

export async function loadRecordsForState(
  stateId: string
): Promise<GroundwaterRecord[]> {
  const existing = stateRecordsCache.get(stateId);
  if (existing) return existing;

  const promise = (async () => {
    const meta = await loadDatasetMetadata();
    const res = await fetch(`/data/records_${encodeURIComponent(stateId)}.json`);
    if (!res.ok) {
      throw new Error(`Failed to load records for ${stateId} (${res.status})`);
    }
    const payload = (await res.json()) as StateRecordsPayload;
    const stations = meta.stations;

    return payload.records.map((row) => {
      const [
        stIdx,
        year,
        month,
        avgMbgl,
        minMbgl,
        maxMbgl,
        readingCount,
        obsDate,
      ] = row;
      const st = stations[stIdx];
      const mm = String(month).padStart(2, '0');
      return {
        id: `GW-${st.code}-${year}-${mm}`,
        stationId: st.id,
        stationCode: st.code,
        stationName: st.name,
        stateId: st.stateId,
        stateName: st.stateName,
        districtId: st.districtId,
        districtName: st.districtName,
        observationDate: obsDate,
        year,
        month,
        season: monthToSeason(month),
        waterLevelMbgl: avgMbgl,
        minLevelMbgl: minMbgl,
        maxLevelMbgl: maxMbgl,
        readingCount,
        agency: st.agency,
        measurementSource: st.measurementSource,
        status: classifyWaterLevel(avgMbgl),
        aquiferType: st.aquiferType,
      };
    });
  })();

  stateRecordsCache.set(stateId, promise);
  return promise;
}

export async function loadRecordsByScope(
  stateId: string
): Promise<GroundwaterRecord[]> {
  const meta = await loadDatasetMetadata();
  if (stateId && stateId !== 'ALL') {
    return loadRecordsForState(stateId);
  }
  const chunks = await Promise.all(
    meta.states.map((s) => loadRecordsForState(s.id))
  );
  return chunks.flat();
}

export async function loadStationHistory(
  stationId: string
): Promise<GroundwaterRecord[]> {
  const meta = await loadDatasetMetadata();
  const st = meta.stations.find((s) => s.id === stationId);
  if (!st) return [];
  const stateRows = await loadRecordsForState(st.stateId);
  return stateRows
    .filter((r) => r.stationId === stationId)
    .sort((a, b) => a.observationDate.localeCompare(b.observationDate));
}

export async function buildRealDashboardOverview(
  filters: DashboardFilters
): Promise<DashboardOverviewData> {
  const meta = await loadDatasetMetadata();
  const scopedStateRecords = await loadRecordsByScope(filters.stateId);

  const activeRecords = scopedStateRecords.filter((rec) => {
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

  const matchingStations = meta.stations.filter((st) => {
    if (filters.stateId !== 'ALL' && st.stateId !== filters.stateId) {
      return false;
    }
    if (filters.districtId !== 'ALL' && st.districtId !== filters.districtId) {
      return false;
    }
    return true;
  });

  const statesSet = new Set(matchingStations.map((s) => s.stateId));
  const districtsSet = new Set(matchingStations.map((s) => s.districtId));

  let avgLevel = 0;
  let shallowest: GroundwaterRecord | null = null;
  let deepest: GroundwaterRecord | null = null;
  let latestDate = '—';
  let totalRawObservations = 0;

  if (activeRecords.length > 0) {
    let sum = 0;
    for (const r of activeRecords) {
      sum += r.waterLevelMbgl;
      totalRawObservations += r.readingCount;
      if (!shallowest || r.minLevelMbgl < shallowest.minLevelMbgl) {
        shallowest = r;
      }
      if (!deepest || r.maxLevelMbgl > deepest.maxLevelMbgl) {
        deepest = r;
      }
      if (latestDate === '—' || r.observationDate > latestDate) {
        latestDate = r.observationDate;
      }
    }
    avgLevel = roundTo(sum / activeRecords.length, 2);
  }

  const years = meta.datasetInfo.years;
  const trendsOverTime: TrendPoint[] =
    filters.year === 'All'
      ? years
          .map((yr): TrendPoint | null => {
            const subset = activeRecords.filter((r) => r.year === yr);
            if (subset.length === 0) return null;
            let sum = 0;
            let mn = Infinity;
            let mx = -Infinity;
            for (const r of subset) {
              sum += r.waterLevelMbgl;
              if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
              if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
            }
            return {
              period: String(yr),
              year: yr,
              avgLevelMbgl: roundTo(sum / subset.length, 2),
              minLevelMbgl: roundTo(mn, 2),
              maxLevelMbgl: roundTo(mx, 2),
              recordCount: subset.length,
            };
          })
          .filter((p): p is TrendPoint => p !== null)
      : filters.season === 'All'
        ? SEASONS.map((season): TrendPoint | null => {
            const subset = activeRecords.filter((r) => r.season === season);
            if (subset.length === 0) return null;
            let sum = 0;
            let mn = Infinity;
            let mx = -Infinity;
            for (const r of subset) {
              sum += r.waterLevelMbgl;
              if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
              if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
            }
            return {
              period: season,
              year: Number(filters.year),
              avgLevelMbgl: roundTo(sum / subset.length, 2),
              minLevelMbgl: roundTo(mn, 2),
              maxLevelMbgl: roundTo(mx, 2),
              recordCount: subset.length,
            };
          }).filter((p): p is TrendPoint => p !== null)
        : Array.from(new Set(activeRecords.map((r) => r.month)))
            .sort((a, b) => a - b)
            .map((m): TrendPoint | null => {
              const subset = activeRecords.filter((r) => r.month === m);
              if (subset.length === 0) return null;
              let sum = 0;
              let mn = Infinity;
              let mx = -Infinity;
              for (const r of subset) {
                sum += r.waterLevelMbgl;
                if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
                if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
              }
              return {
                period: `${MONTH_NAMES[m - 1]} ${filters.year}`,
                year: Number(filters.year),
                avgLevelMbgl: roundTo(sum / subset.length, 2),
                minLevelMbgl: roundTo(mn, 2),
                maxLevelMbgl: roundTo(mx, 2),
                recordCount: subset.length,
              };
            })
            .filter((p): p is TrendPoint => p !== null);

  // State-wise comparison
  const stateGrouping = new Map<
    string,
    {
      stateName: string;
      sum: number;
      count: number;
      stations: Set<string>;
      criticalStations: Set<string>;
    }
  >();
  for (const r of activeRecords) {
    const entry = stateGrouping.get(r.stateId) ?? {
      stateName: r.stateName,
      sum: 0,
      count: 0,
      stations: new Set<string>(),
      criticalStations: new Set<string>(),
    };
    entry.sum += r.waterLevelMbgl;
    entry.count += 1;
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
      avgLevelMbgl: roundTo(item.sum / item.count, 2),
      stationCount: item.stations.size,
      criticalCount: item.criticalStations.size,
    }))
    .sort((a, b) => b.avgLevelMbgl - a.avgLevelMbgl);

  // Seasonal variation (ignoring season filter unless narrowed)
  const seasonalBase = scopedStateRecords.filter((rec) => {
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
        recordCount: 0,
      };
    }
    let sum = 0;
    let mn = Infinity;
    let mx = -Infinity;
    for (const r of subset) {
      sum += r.waterLevelMbgl;
      if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
      if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
    }
    return {
      season,
      avgLevelMbgl: roundTo(sum / subset.length, 2),
      minLevelMbgl: roundTo(mn, 2),
      maxLevelMbgl: roundTo(mx, 2),
      avgRainfallMm: 0,
      recordCount: subset.length,
    };
  });

  // Pre-monsoon vs post-monsoon comparison
  const prePostComparison: PrePostMonsoonItem[] =
    filters.stateId === 'ALL' && filters.districtId === 'ALL'
      ? meta.states
          .map((st) => {
            const pre = seasonalBase.filter(
              (r) => r.stateId === st.id && r.season === 'Pre-Monsoon'
            );
            const post = seasonalBase.filter(
              (r) => r.stateId === st.id && r.season === 'Post-Monsoon'
            );
            if (pre.length === 0 && post.length === 0) return null;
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
              label: st.name,
              preMonsoonMbgl: preAvg,
              postMonsoonMbgl: postAvg,
              rechargeGainMeters: roundTo(preAvg - postAvg, 2),
            };
          })
          .filter((item): item is PrePostMonsoonItem => item !== null)
      : years
          .filter((yr) => filters.year === 'All' || yr === filters.year)
          .map((yr) => {
            const pre = seasonalBase.filter(
              (r) => r.year === yr && r.season === 'Pre-Monsoon'
            );
            const post = seasonalBase.filter(
              (r) => r.year === yr && r.season === 'Post-Monsoon'
            );
            if (pre.length === 0 && post.length === 0) return null;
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
          })
          .filter((item): item is PrePostMonsoonItem => item !== null);

  // Depth distribution buckets
  const bucketDefs: Array<{
    rangeLabel: string;
    min: number;
    max: number;
    conditionHint: GroundwaterCondition;
  }> = [
    { rangeLabel: '< 5 m (Very Shallow)', min: -1, max: 5, conditionHint: 'Safe' },
    { rangeLabel: '5 – 10 m (Shallow)', min: 5, max: 10, conditionHint: 'Safe' },
    { rangeLabel: '10 – 15 m (Moderate)', min: 10, max: 15, conditionHint: 'Moderate' },
    { rangeLabel: '15 – 22 m (Semi-Critical)', min: 15, max: 22, conditionHint: 'Semi-Critical' },
    { rangeLabel: '>= 22 m (Critical)', min: 22, max: 999, conditionHint: 'Critical' },
  ];

  const totalCount = activeRecords.length;
  const depthDistribution: DepthDistributionBucket[] = bucketDefs.map((b) => {
    const count = activeRecords.filter(
      (r) => r.waterLevelMbgl >= b.min && r.waterLevelMbgl < b.max
    ).length;
    return {
      rangeLabel: b.rangeLabel,
      count,
      percentage: totalCount > 0 ? roundTo((count / totalCount) * 100, 1) : 0,
      conditionHint: b.conditionHint,
    };
  });

  return {
    kpis: {
      totalStations: matchingStations.length,
      totalRecords: totalRawObservations,
      statesCovered: statesSet.size,
      districtsCovered: districtsSet.size,
      averageLevelMbgl: avgLevel,
      latestObservationDate: latestDate,
      shallowestLevelMbgl: shallowest ? roundTo(shallowest.minLevelMbgl, 2) : 0,
      shallowestLocation: shallowest
        ? `${shallowest.districtName}, ${shallowest.stateId}`
        : '—',
      deepestLevelMbgl: deepest ? roundTo(deepest.maxLevelMbgl, 2) : 0,
      deepestLocation: deepest
        ? `${deepest.districtName}, ${deepest.stateId}`
        : '—',
      isMockData: false,
    },
    trendsOverTime,
    stateComparison,
    seasonalVariation,
    prePostComparison,
    depthDistribution,
  };
}

export async function buildRealHistoricalAnalysis(params: {
  selectedDistrictIds: string[];
  stateFilter: string;
  startYear: number;
  endYear: number;
}): Promise<HistoricalAnalysisResponse> {
  const { selectedDistrictIds, stateFilter, startYear, endYear } = params;
  const meta = await loadDatasetMetadata();
  const allRecords = await loadRecordsByScope('ALL');

  const yearFiltered = allRecords.filter(
    (r) => r.year >= startYear && r.year <= endYear
  );
  const scopeFiltered =
    stateFilter === 'ALL'
      ? yearFiltered
      : yearFiltered.filter((r) => r.stateId === stateFilter);

  const years = meta.datasetInfo.years.filter(
    (y) => y >= startYear && y <= endYear
  );

  // 1. Year-wise trends (expand to seasonal checkpoints when a single year is selected)
  const yearlyTrends: TrendPoint[] =
    years.length === 1
      ? SEASONS.map((season) => {
          const yr = years[0];
          const subset = scopeFiltered.filter(
            (r) => r.year === yr && r.season === season
          );
          if (subset.length === 0) {
            return {
              period: `${yr} ${season}`,
              year: yr,
              avgLevelMbgl: 0,
              minLevelMbgl: 0,
              maxLevelMbgl: 0,
              recordCount: 0,
            };
          }
          let sum = 0;
          let mn = Infinity;
          let mx = -Infinity;
          for (const r of subset) {
            sum += r.waterLevelMbgl;
            if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
            if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
          }
          return {
            period: `${yr} ${season}`,
            year: yr,
            avgLevelMbgl: roundTo(sum / subset.length, 2),
            minLevelMbgl: roundTo(mn, 2),
            maxLevelMbgl: roundTo(mx, 2),
            recordCount: subset.length,
          };
        })
      : years.map((yr) => {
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
          let sum = 0;
          let mn = Infinity;
          let mx = -Infinity;
          for (const r of subset) {
            sum += r.waterLevelMbgl;
            if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
            if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
          }
          return {
            period: String(yr),
            year: yr,
            avgLevelMbgl: roundTo(sum / subset.length, 2),
            minLevelMbgl: roundTo(mn, 2),
            maxLevelMbgl: roundTo(mx, 2),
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
        recordCount: 0,
      };
    }
    let sum = 0;
    let mn = Infinity;
    let mx = -Infinity;
    for (const r of subset) {
      sum += r.waterLevelMbgl;
      if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
      if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
    }
    return {
      season,
      avgLevelMbgl: roundTo(sum / subset.length, 2),
      minLevelMbgl: roundTo(mn, 2),
      maxLevelMbgl: roundTo(mx, 2),
      avgRainfallMm: 0,
      recordCount: subset.length,
    };
  });

  // 3. Direct 12-month Jan-Dec Monthly Variation computed from real monthly CSV records
  const monthlyVariation: MonthlyVariationPoint[] = MONTH_NAMES.map(
    (monthName, idx) => {
      const m = idx + 1;
      const subset = scopeFiltered.filter((r) => r.month === m);
      if (subset.length === 0) {
        return {
          monthIndex: m,
          monthName,
          avgLevelMbgl: 0,
          minLevelMbgl: 0,
          maxLevelMbgl: 0,
          rainfallMm: 0,
          recordCount: 0,
        };
      }
      let sum = 0;
      let mn = Infinity;
      let mx = -Infinity;
      for (const r of subset) {
        sum += r.waterLevelMbgl;
        if (r.minLevelMbgl < mn) mn = r.minLevelMbgl;
        if (r.maxLevelMbgl > mx) mx = r.maxLevelMbgl;
      }
      return {
        monthIndex: m,
        monthName,
        avgLevelMbgl: roundTo(sum / subset.length, 2),
        minLevelMbgl: roundTo(mn, 2),
        maxLevelMbgl: roundTo(mx, 2),
        rainfallMm: 0,
        recordCount: subset.length,
      };
    }
  );

  // 4. Pre-Monsoon vs Post-Monsoon yearly comparison
  const prePostYearly: PrePostMonsoonItem[] = years.map((yr) => {
    const pre = scopeFiltered.filter(
      (r) => r.year === yr && r.season === 'Pre-Monsoon'
    );
    const post = scopeFiltered.filter(
      (r) => r.year === yr && r.season === 'Post-Monsoon'
    );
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
  });

  // 5. State rankings
  const stateMap = new Map<
    string,
    {
      stateName: string;
      sum: number;
      count: number;
      stations: Set<string>;
      critical: Set<string>;
    }
  >();
  for (const r of yearFiltered) {
    const entry = stateMap.get(r.stateId) ?? {
      stateName: r.stateName,
      sum: 0,
      count: 0,
      stations: new Set<string>(),
      critical: new Set<string>(),
    };
    entry.sum += r.waterLevelMbgl;
    entry.count += 1;
    entry.stations.add(r.stationId);
    if (r.status === 'Critical') entry.critical.add(r.stationId);
    stateMap.set(r.stateId, entry);
  }
  const stateRankings: StateComparisonItem[] = Array.from(stateMap.entries())
    .map(([stateId, item]) => ({
      stateId,
      stateName: item.stateName,
      avgLevelMbgl: roundTo(item.sum / item.count, 2),
      stationCount: item.stations.size,
      criticalCount: item.critical.size,
    }))
    .sort((a, b) => b.avgLevelMbgl - a.avgLevelMbgl);

  // 6. District comparison rows
  const allDistricts = meta.states.flatMap((s) => s.districts);
  const byDistrict = new Map<string, GroundwaterRecord[]>();
  for (const r of yearFiltered) {
    if (stateFilter !== 'ALL' && r.stateId !== stateFilter) continue;
    const arr = byDistrict.get(r.districtId) ?? [];
    arr.push(r);
    byDistrict.set(r.districtId, arr);
  }

  const districtComparison: DistrictComparisonRow[] = allDistricts
    .filter((d) => stateFilter === 'ALL' || d.stateId === stateFilter)
    .map((d) => {
      const subset = byDistrict.get(d.id) ?? [];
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
  const activeDistrictObjects = allDistricts.filter((d) =>
    selectedDistrictIds.includes(d.id)
  );
  const selectedDistrictNames = activeDistrictObjects.map((d) => d.name);

  const multiDistrictSeries: Array<Record<string, string | number>> = [];
  const seriesSeasons =
    years.length === 1
      ? SEASONS
      : (['Pre-Monsoon', 'Post-Monsoon'] as const);
  for (const yr of years) {
    for (const season of seriesSeasons) {
      const shortSeason =
        season === 'Pre-Monsoon'
          ? 'Pre'
          : season === 'Post-Monsoon'
            ? 'Post'
            : season.slice(0, 3);
      const point: Record<string, string | number> = {
        period: `${yr} ${shortSeason}`,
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
    isMockData: false,
  };
}
