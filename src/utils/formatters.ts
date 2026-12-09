import { GroundwaterCondition, GroundwaterParameter, ParameterMeta } from '../types/groundwater';

export const PARAMETER_METADATA: Record<GroundwaterParameter, ParameterMeta> = {
  waterLevelMbgl: {
    key: 'waterLevelMbgl',
    label: 'Mean Depth to Water Level (m bgl)',
    shortLabel: 'Mean Water Level',
    unit: 'm bgl',
    description:
      'Monthly average vertical distance from ground surface to the water table in meters below ground level (m bgl). Smaller values indicate shallower, more abundant water.',
    precision: 2,
  },
  minLevelMbgl: {
    key: 'minLevelMbgl',
    label: 'Shallowest Monthly Depth (m bgl)',
    shortLabel: 'Min Depth',
    unit: 'm bgl',
    description:
      'Minimum (shallowest) water-table depth recorded within the monitoring month across 6-hourly/quarterly readings.',
    precision: 2,
  },
  maxLevelMbgl: {
    key: 'maxLevelMbgl',
    label: 'Deepest Monthly Depth (m bgl)',
    shortLabel: 'Max Depth',
    unit: 'm bgl',
    description:
      'Maximum (deepest) water-table depth recorded within the monitoring month across 6-hourly/quarterly readings.',
    precision: 2,
  },
};

export function classifyWaterLevel(levelMbgl: number): GroundwaterCondition {
  if (levelMbgl < 8) return 'Safe';
  if (levelMbgl < 15) return 'Moderate';
  if (levelMbgl < 22) return 'Semi-Critical';
  return 'Critical';
}

export function getConditionDescription(condition: GroundwaterCondition): string {
  switch (condition) {
    case 'Safe':
      return 'Shallow water table (< 8.0 m bgl) with healthy seasonal recharge.';
    case 'Moderate':
      return 'Moderate depth (8.0 – 14.9 m bgl); requires seasonal monitoring.';
    case 'Semi-Critical':
      return 'Elevated depth (15.0 – 21.9 m bgl) indicating sustained abstraction stress.';
    case 'Critical':
      return 'Deep depletion (>= 22.0 m bgl); aquifer under severe withdrawal pressure.';
  }
}

export function getConditionColor(condition: GroundwaterCondition): string {
  switch (condition) {
    case 'Safe':
      return '#2E7D5B';
    case 'Moderate':
      return '#1D7874';
    case 'Semi-Critical':
      return '#B87314';
    case 'Critical':
      return '#B84032';
  }
}

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeDisplay(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatMetricValue(
  value: number,
  parameter: GroundwaterParameter
): string {
  const meta = PARAMETER_METADATA[parameter];
  return `${formatNumber(value, meta.precision)} ${meta.unit}`;
}
