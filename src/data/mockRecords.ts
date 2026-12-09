import {
  GroundwaterRecord,
  MonitoringStation,
  SeasonType,
} from '../types/groundwater';
import { classifyWaterLevel } from '../utils/formatters';
import { roundTo } from '../utils/statistics';
import { AVAILABLE_YEARS } from './mockLocations';
import { buildStationsWithLatest, STATION_SEEDS } from './mockStations';

interface SeasonCycleSpec {
  season: SeasonType;
  month: number;
  day: string;
  seasonalOffsetFactor: number;
  rainfallBaseMm: number;
}

const SEASON_CYCLES: SeasonCycleSpec[] = [
  {
    season: 'Winter',
    month: 2,
    day: '02-15',
    seasonalOffsetFactor: 0.35,
    rainfallBaseMm: 28,
  },
  {
    season: 'Pre-Monsoon',
    month: 5,
    day: '05-15',
    seasonalOffsetFactor: 2.15,
    rainfallBaseMm: 42,
  },
  {
    season: 'Monsoon',
    month: 8,
    day: '08-15',
    seasonalOffsetFactor: -0.95,
    rainfallBaseMm: 465,
  },
  {
    season: 'Post-Monsoon',
    month: 11,
    day: '11-15',
    seasonalOffsetFactor: -1.65,
    rainfallBaseMm: 115,
  },
];

const REGIONAL_RAINFALL_MULTIPLIER: Record<string, number> = {
  RJ: 0.52,
  PB: 0.85,
  MH: 1.18,
  GJ: 0.88,
  KA: 1.08,
  UP: 1.02,
  TN: 1.12,
  MP: 1.14,
};

function getAquiferSwingMultiplier(aquifer: string): number {
  switch (aquifer) {
    case 'Basalt':
      return 1.35;
    case 'Crystalline Hard Rock':
      return 1.25;
    case 'Sedimentary':
      return 0.85;
    default:
      return 1.0;
  }
}

function generateDeterministicRecords(): GroundwaterRecord[] {
  const records: GroundwaterRecord[] = [];

  STATION_SEEDS.forEach((station, stationIndex) => {
    const swingMultiplier = getAquiferSwingMultiplier(station.aquiferType);
    const rainMultiplier = REGIONAL_RAINFALL_MULTIPLIER[station.stateId] ?? 1.0;

    AVAILABLE_YEARS.forEach((year) => {
      const yearDelta = year - 2021;
      // Mild inter-annual climate oscillation (2020/2022 wetter, 2019/2023 drier)
      const climateWave =
        Math.sin((year - 2018) * 1.25 + stationIndex * 0.45) * 0.62;

      SEASON_CYCLES.forEach((cycle, seasonIdx) => {
        const seasonalShift = cycle.seasonalOffsetFactor * swingMultiplier;
        const localJitter =
          Math.cos(year * 0.9 + stationIndex * 1.3 + seasonIdx * 0.8) * 0.34;

        const rawLevel =
          station.baseLevelMbgl +
          station.annualTrendMbglPerYear * yearDelta +
          seasonalShift +
          climateWave +
          localJitter;

        const waterLevelMbgl = roundTo(
          Math.max(1.4, Math.min(station.wellDepthMeters - 3, rawLevel)),
          2
        );

        const baseTds =
          station.stateId === 'RJ' || station.stateId === 'GJ'
            ? 740
            : station.stateId === 'PB' || station.stateId === 'UP'
              ? 490
              : 430;
        const tdsVariation =
          (waterLevelMbgl - 12) * 14 +
          (cycle.season === 'Pre-Monsoon' ? 68 : -36) +
          Math.sin(stationIndex + year + seasonIdx) * 38;
        const tdsMgL = Math.round(Math.max(190, Math.min(1680, baseTds + tdsVariation)));

        const basePh =
          station.aquiferType === 'Basalt'
            ? 7.45
            : station.aquiferType === 'Sedimentary'
              ? 7.72
              : 7.32;
        const ph = roundTo(
          Math.max(
            6.6,
            Math.min(
              8.55,
              basePh + Math.sin(stationIndex * 0.7 + seasonIdx + year * 0.3) * 0.28
            )
          ),
          2
        );

        const rainWave =
          1 + Math.sin((year - 2018) * 1.1 + stationIndex * 0.3) * 0.18;
        const rainfallMm = Math.round(
          Math.max(5, cycle.rainfallBaseMm * rainMultiplier * rainWave)
        );

        records.push({
          id: `OBS-${station.id}-${year}-${cycle.season.slice(0, 3).toUpperCase()}`,
          stationId: station.id,
          stationCode: station.code,
          stationName: station.name,
          stateId: station.stateId,
          stateName: station.stateName,
          districtId: station.districtId,
          districtName: station.districtName,
          observationDate: `${year}-${cycle.day}`,
          year,
          month: cycle.month,
          season: cycle.season,
          waterLevelMbgl,
          minLevelMbgl: waterLevelMbgl,
          maxLevelMbgl: waterLevelMbgl,
          readingCount: 1,
          ph,
          tdsMgL,
          rainfallMm,
          status: classifyWaterLevel(waterLevelMbgl),
          aquiferType: station.aquiferType,
        });
      });
    });
  });

  return records.sort((a, b) =>
    b.observationDate.localeCompare(a.observationDate)
  );
}

export const MOCK_RECORDS: GroundwaterRecord[] = generateDeterministicRecords();

const latestMap = new Map<string, { level: number; date: string }>();
for (const record of MOCK_RECORDS) {
  const current = latestMap.get(record.stationId);
  if (!current || record.observationDate > current.date) {
    latestMap.set(record.stationId, {
      level: record.waterLevelMbgl,
      date: record.observationDate,
    });
  }
}

export const MOCK_STATIONS: MonitoringStation[] =
  buildStationsWithLatest(latestMap);
