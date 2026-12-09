import { API_CONFIG, apiClient, simulateApiDelay } from '../api/apiClient';
import {
  buildDeterministicPrediction,
  ML_MODELS,
} from '../data/mockPredictions';
import { loadDatasetMetadata, loadStationHistory } from '../data/realDataStore';
import {
  MLModelMetadata,
  PredictionRequest,
  PredictionResult,
} from '../types/groundwater';

async function buildStationContext(request: PredictionRequest) {
  const meta = await loadDatasetMetadata();
  const station = meta.stations.find((s) => s.id === request.stationId);
  if (!station) return { station: undefined, history: [], context: undefined };

  const recentRecords = await loadStationHistory(station.id);
  return {
    station,
    history: recentRecords,
    context: {
      stationCode: station.code,
      stationName: station.name,
      stateName: station.stateName,
      districtName: station.districtName,
      latitude: station.latitude,
      longitude: station.longitude,
      aquiferType: station.aquiferType,
      wellDepthMeters: station.wellDepthMeters,
      latestLevelMbgl: station.latestLevelMbgl,
      latestDate: station.latestDate,
      recentLevelsMbgl: recentRecords.slice(-4).map((r) => r.waterLevelMbgl),
    },
  };
}

export const predictionService = {
  getAvailableModels(): MLModelMetadata[] {
    return ML_MODELS;
  },

  async generatePrediction(
    request: PredictionRequest
  ): Promise<PredictionResult> {
    const { station, history, context } = await buildStationContext(request);

    if (API_CONFIG.useLiveMl) {
      const response = await apiClient.post<PredictionResult>(
        '/predictions/forecast',
        {
          ...request,
          stationContext: context,
        }
      );
      return response.data;
    }

    const result = buildDeterministicPrediction(request, station, history);
    return simulateApiDelay(result, 240);
  },
};
