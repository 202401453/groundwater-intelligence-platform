import { API_CONFIG, apiClient } from '../api/apiClient';
import { buildRealDashboardOverview } from '../data/realDataStore';
import { DashboardFilters, DashboardOverviewData } from '../types/groundwater';

export const dashboardService = {
  async getOverview(filters: DashboardFilters): Promise<DashboardOverviewData> {
    if (!API_CONFIG.useMockData) {
      const response = await apiClient.get<DashboardOverviewData>(
        '/dashboard/overview',
        { params: filters }
      );
      return response.data;
    }

    return buildRealDashboardOverview(filters);
  },
};
