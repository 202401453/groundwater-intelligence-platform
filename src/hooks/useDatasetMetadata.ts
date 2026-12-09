import { useEffect, useState } from 'react';
import { getCachedMetadata, loadDatasetMetadata } from '../data/realDataStore';
import {
  DatasetInfo,
  MonitoringStation,
  StateOption,
} from '../types/groundwater';

interface DatasetMetadataState {
  states: StateOption[];
  stations: MonitoringStation[];
  years: number[];
  datasetInfo: DatasetInfo | null;
  loading: boolean;
  error: string | null;
}

export function useDatasetMetadata(): DatasetMetadataState {
  const initial = getCachedMetadata();
  const [state, setState] = useState<DatasetMetadataState>({
    states: initial?.states ?? [],
    stations: initial?.stations ?? [],
    years: initial?.datasetInfo.years ?? [2023, 2024, 2025],
    datasetInfo: initial?.datasetInfo ?? null,
    loading: !initial,
    error: null,
  });

  useEffect(() => {
    let active = true;
    if (getCachedMetadata()) return;

    loadDatasetMetadata()
      .then((meta) => {
        if (!active) return;
        setState({
          states: meta.states,
          stations: meta.stations,
          years: meta.datasetInfo.years,
          datasetInfo: meta.datasetInfo,
          loading: false,
          error: null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to load groundwater dataset metadata.',
        }));
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
