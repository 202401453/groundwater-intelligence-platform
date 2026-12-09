export type SeasonType = 'Winter' | 'Pre-Monsoon' | 'Monsoon' | 'Post-Monsoon';

export type GroundwaterCondition =
  | 'Safe'
  | 'Moderate'
  | 'Semi-Critical'
  | 'Critical';

export type StationType = 'Piezometer' | 'Dug Well' | 'Tube Well';

export type AquiferType =
  | 'Alluvial'
  | 'Basalt'
  | 'Crystalline Hard Rock'
  | 'Sedimentary';

export type GroundwaterParameter = 'waterLevelMbgl' | 'minLevelMbgl' | 'maxLevelMbgl';

export interface ParameterMeta {
  key: GroundwaterParameter;
  label: string;
  shortLabel: string;
  unit: string;
  description: string;
  precision: number;
}

export interface DistrictOption {
  id: string;
  name: string;
  stateId: string;
  stateName: string;
  centerLat: number;
  centerLng: number;
  aquiferDominant: AquiferType;
}

export interface StateOption {
  id: string;
  name: string;
  code: string;
  region: 'North' | 'West' | 'Central' | 'South' | 'East';
  districts: DistrictOption[];
}

export interface MonitoringStation {
  id: string;
  code: string;
  name: string;
  stateId: string;
  stateName: string;
  districtId: string;
  districtName: string;
  latitude: number;
  longitude: number;
  /** Explicitly flags placeholder coordinates used for demonstration mode */
  isMockCoordinate: boolean;
  stationType: StationType;
  aquiferType: AquiferType;
  wellDepthMeters: number;
  latestLevelMbgl: number;
  latestDate: string;
  status: GroundwaterCondition;
  annualTrendMbglPerYear: number;
  agency?: string;
  measurementSource?: string;
  rlMsl?: number | null;
  rawObservationCount?: number;
}

export interface DatasetInfo {
  sourceFile: string;
  totalRawRows: number;
  totalMonthlyRecords: number;
  statesCount: number;
  districtsCount: number;
  stationsCount: number;
  startDate: string;
  endDate: string;
  years: number[];
}

export interface GroundwaterRecord {
  id: string;
  stationId: string;
  stationCode: string;
  stationName: string;
  stateId: string;
  stateName: string;
  districtId: string;
  districtName: string;
  observationDate: string;
  year: number;
  month: number;
  season: SeasonType;
  waterLevelMbgl: number;
  minLevelMbgl: number;
  maxLevelMbgl: number;
  readingCount: number;
  agency?: string;
  measurementSource?: string;
  ph?: number | null;
  tdsMgL?: number | null;
  rainfallMm?: number | null;
  status: GroundwaterCondition;
  aquiferType: AquiferType;
}

export interface ExplorerFilters {
  stateId: string;
  districtId: string;
  stationId: string;
  startDate: string;
  endDate: string;
  season: SeasonType | 'All';
  status: GroundwaterCondition | 'All';
  parameter: GroundwaterParameter;
}

export interface StatisticalSummary {
  count: number;
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  unit: string;
}

export interface ExplorerSearchResponse {
  records: GroundwaterRecord[];
  totalCount: number;
  summary: StatisticalSummary;
  parameterMeta: ParameterMeta;
  appliedFilters: ExplorerFilters;
  isMockData: boolean;
}

export interface DashboardFilters {
  stateId: string;
  districtId: string;
  year: number | 'All';
  season: SeasonType | 'All';
}

export interface DashboardSummaryKPIs {
  totalStations: number;
  totalRecords: number;
  statesCovered: number;
  districtsCovered: number;
  averageLevelMbgl: number;
  latestObservationDate: string;
  shallowestLevelMbgl: number;
  shallowestLocation: string;
  deepestLevelMbgl: number;
  deepestLocation: string;
  isMockData: boolean;
}

export interface TrendPoint {
  period: string;
  year: number;
  avgLevelMbgl: number;
  minLevelMbgl: number;
  maxLevelMbgl: number;
  recordCount: number;
}

export interface StateComparisonItem {
  stateId: string;
  stateName: string;
  avgLevelMbgl: number;
  stationCount: number;
  criticalCount: number;
}

export interface SeasonalVariationItem {
  season: SeasonType;
  avgLevelMbgl: number;
  minLevelMbgl: number;
  maxLevelMbgl: number;
  avgRainfallMm: number;
  recordCount?: number;
}

export interface PrePostMonsoonItem {
  label: string;
  preMonsoonMbgl: number;
  postMonsoonMbgl: number;
  rechargeGainMeters: number;
}

export interface DepthDistributionBucket {
  rangeLabel: string;
  count: number;
  percentage: number;
  conditionHint: GroundwaterCondition;
}

export interface DashboardOverviewData {
  kpis: DashboardSummaryKPIs;
  trendsOverTime: TrendPoint[];
  stateComparison: StateComparisonItem[];
  seasonalVariation: SeasonalVariationItem[];
  prePostComparison: PrePostMonsoonItem[];
  depthDistribution: DepthDistributionBucket[];
}

export interface MonthlyVariationPoint {
  monthIndex: number;
  monthName: string;
  avgLevelMbgl: number;
  minLevelMbgl?: number;
  maxLevelMbgl?: number;
  rainfallMm: number;
  recordCount?: number;
}

export interface DistrictComparisonRow {
  districtId: string;
  districtName: string;
  stateName: string;
  avgLevelMbgl: number;
  preMonsoonMbgl: number;
  postMonsoonMbgl: number;
  netRechargeMeters: number;
  fiveYearChangeMbgl: number;
  stationCount: number;
}

export interface HistoricalAnalysisResponse {
  yearlyTrends: TrendPoint[];
  monthlyVariation: MonthlyVariationPoint[];
  seasonalComparison: SeasonalVariationItem[];
  prePostYearly: PrePostMonsoonItem[];
  stateRankings: StateComparisonItem[];
  districtComparison: DistrictComparisonRow[];
  multiDistrictSeries: Array<Record<string, string | number>>;
  selectedDistrictNames: string[];
  isMockData: boolean;
}

export type MLModelId = 'linear_regression' | 'random_forest' | 'xgboost';

export interface MLModelMetadata {
  id: MLModelId;
  name: string;
  shortName: string;
  algorithmFamily: string;
  description: string;
  strengths: string;
  trainingWindow: string;
  featuresUsed: string[];
}

export interface PredictionRequest {
  stateId: string;
  districtId: string;
  stationId: string;
  horizonMonths: 3 | 6 | 12 | 24;
  modelId: MLModelId;
}

export interface PredictionSeriesPoint {
  dateLabel: string;
  isoDate: string;
  phase: 'historical' | 'forecast';
  actualMbgl?: number;
  predictedMbgl?: number;
  lowerBoundMbgl?: number;
  upperBoundMbgl?: number;
  bandRange?: [number, number];
}

export interface ValidationComparisonPoint {
  period: string;
  actualMbgl: number;
  predictedMbgl: number;
  residualMeters: number;
}

export interface PredictionMetrics {
  mae: number;
  rmse: number;
  rSquared: number;
  uncertaintyMarginMeters: number;
  projectedChangeMeters: number;
  projectedEndLevelMbgl: number;
  projectedStatus: GroundwaterCondition;
}

export interface PredictionResult {
  station: MonitoringStation;
  model: MLModelMetadata;
  horizonMonths: number;
  generatedAt: string;
  isDemonstration: boolean;
  metrics: PredictionMetrics;
  series: PredictionSeriesPoint[];
  validationPoints: ValidationComparisonPoint[];
  interpretation: string;
}

export type ReportTypeId =
  | 'historical_analysis'
  | 'location_wise'
  | 'seasonal_analysis'
  | 'ml_prediction';

export interface ReportRequest {
  stateId: string;
  districtId: string;
  stationId: string;
  startDate: string;
  endDate: string;
  reportType: ReportTypeId;
  modelId?: MLModelId;
}

export interface GeneratedReportData {
  reportId: string;
  title: string;
  subtitle: string;
  reportType: ReportTypeId;
  generatedAt: string;
  scopeLabel: string;
  filters: ReportRequest;
  summary: StatisticalSummary;
  stationCount: number;
  preMonsoonAvgMbgl: number | null;
  postMonsoonAvgMbgl: number | null;
  rechargeDeltaMeters: number | null;
  trendSeries: Array<{ label: string; value: number; secondary?: number }>;
  tableRows: GroundwaterRecord[];
  predictionResult?: PredictionResult;
  keyFindings: string[];
  isMockData: boolean;
}
