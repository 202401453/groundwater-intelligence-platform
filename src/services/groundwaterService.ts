import { API_CONFIG, apiClient } from '../api/apiClient';
import { SEASONS } from '../data/mockLocations';
import {
  buildRealHistoricalAnalysis,
  getCachedDistrictsByState,
  loadDatasetMetadata,
  loadRecordsByScope,
  loadStationHistory,
  recordMatchesDateWindow,
} from '../data/realDataStore';
import {
  DistrictOption,
  ExplorerFilters,
  ExplorerSearchResponse,
  GroundwaterRecord,
  HistoricalAnalysisResponse,
  MonitoringStation,
  StateOption,
} from '../types/groundwater';
import { PARAMETER_METADATA } from '../utils/formatters';
import { calculateRecordParameterSummary } from '../utils/statistics';

export const groundwaterService = {
  async getLocations(): Promise<{
    states: StateOption[];
    years: number[];
    seasons: typeof SEASONS;
  }> {
    if (!API_CONFIG.useMockData) {
      const response = await apiClient.get<{
        states: StateOption[];
        years: number[];
        seasons: typeof SEASONS;
      }>('/locations');
      return response.data;
    }

    const meta = await loadDatasetMetadata();
    return {
      states: meta.states,
      years: meta.datasetInfo.years,
      seasons: SEASONS,
    };
  },

  getDistrictsByState(stateId: string): DistrictOption[] {
    return getCachedDistrictsByState(stateId);
  },

  async getStations(params?: {
    stateId?: string;
    districtId?: string;
    status?: string;
    query?: string;
  }): Promise<MonitoringStation[]> {
    if (!API_CONFIG.useMockData) {
      const response = await apiClient.get<MonitoringStation[]>('/stations', {
        params,
      });
      return response.data;
    }

    const meta = await loadDatasetMetadata();
    return meta.stations.filter((st) => {
      if (params?.stateId && params.stateId !== 'ALL' && st.stateId !== params.stateId) {
        return false;
      }
      if (
        params?.districtId &&
        params.districtId !== 'ALL' &&
        st.districtId !== params.districtId
      ) {
        return false;
      }
      if (params?.status && params.status !== 'All' && st.status !== params.status) {
        return false;
      }
      if (params?.query && params.query.trim()) {
        const q = params.query.toLowerCase();
        const matches =
          st.name.toLowerCase().includes(q) ||
          st.code.toLowerCase().includes(q) ||
          st.districtName.toLowerCase().includes(q) ||
          st.stateName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  },

  async getStationHistory(stationId: string): Promise<GroundwaterRecord[]> {
    if (!API_CONFIG.useMockData) {
      const response = await apiClient.get<GroundwaterRecord[]>(
        `/stations/${stationId}/history`
      );
      return response.data;
    }

    return loadStationHistory(stationId);
  },

  async searchRecords(filters: ExplorerFilters): Promise<ExplorerSearchResponse> {
    if (!API_CONFIG.useMockData) {
      const response = await apiClient.post<ExplorerSearchResponse>(
        '/groundwater/search',
        filters
      );
      return response.data;
    }

    const scopedRecords = await loadRecordsByScope(filters.stateId);
    const filtered = scopedRecords.filter((record) => {
      if (filters.stateId !== 'ALL' && record.stateId !== filters.stateId) {
        return false;
      }
      if (
        filters.districtId !== 'ALL' &&
        record.districtId !== filters.districtId
      ) {
        return false;
      }
      if (filters.stationId !== 'ALL' && record.stationId !== filters.stationId) {
        return false;
      }
      if (
        !recordMatchesDateWindow(record, filters.startDate, filters.endDate)
      ) {
        return false;
      }
      if (filters.season !== 'All' && record.season !== filters.season) {
        return false;
      }
      if (filters.status !== 'All' && record.status !== filters.status) {
        return false;
      }
      return true;
    });

    const summary = calculateRecordParameterSummary(
      filtered,
      filters.parameter
    );

    return {
      records: filtered,
      totalCount: filtered.length,
      summary,
      parameterMeta: PARAMETER_METADATA[filters.parameter],
      appliedFilters: filters,
      isMockData: false,
    };
  },

  async getHistoricalAnalysis(params: {
    selectedDistrictIds: string[];
    stateFilter: string;
    startYear: number;
    endYear: number;
  }): Promise<HistoricalAnalysisResponse> {
    if (!API_CONFIG.useMockData) {
      const response = await apiClient.get<HistoricalAnalysisResponse>(
        '/groundwater/historical',
        { params }
      );
      return response.data;
    }

    return buildRealHistoricalAnalysis(params);
  },
};
