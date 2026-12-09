import {
  GroundwaterParameter,
  GroundwaterRecord,
  StatisticalSummary,
} from '../types/groundwater';
import { PARAMETER_METADATA } from './formatters';

export function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function calculateSummary(
  values: number[],
  unit: string,
  precision = 2
): StatisticalSummary {
  if (values.length === 0) {
    return {
      count: 0,
      min: 0,
      max: 0,
      mean: 0,
      median: 0,
      stdDev: 0,
      unit,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const count = sorted.length;
  const min = sorted[0];
  const max = sorted[count - 1];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / count;

  const mid = Math.floor(count / 2);
  const median =
    count % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  const variance =
    sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / count;
  const stdDev = Math.sqrt(variance);

  return {
    count,
    min: roundTo(min, precision),
    max: roundTo(max, precision),
    mean: roundTo(mean, precision),
    median: roundTo(median, precision),
    stdDev: roundTo(stdDev, precision),
    unit,
  };
}

export function calculateRecordParameterSummary(
  records: GroundwaterRecord[],
  parameter: GroundwaterParameter
): StatisticalSummary {
  const meta = PARAMETER_METADATA[parameter];
  const values = records.map((r) => Number(r[parameter] ?? r.waterLevelMbgl));
  return calculateSummary(values, meta.unit, meta.precision);
}
