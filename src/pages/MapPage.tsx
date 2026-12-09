import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Info,
  Layers,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CHART_AXIS_PROPS,
  CHART_COLORS,
  CHART_TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import {
  FieldWrapper,
  INPUT_CLASS,
  SELECT_CLASS,
} from '../components/common/FormControls';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDatasetMetadata } from '../hooks/useDatasetMetadata';
import { groundwaterService } from '../services/groundwaterService';
import {
  GroundwaterCondition,
  GroundwaterRecord,
  MonitoringStation,
} from '../types/groundwater';
import {
  formatDateDisplay,
  formatNumber,
  getConditionColor,
  getConditionDescription,
} from '../utils/formatters';

const INDIA_CENTER: [number, number] = [22.1, 79.2];
const INDIA_DEFAULT_ZOOM = 5;

const CONDITION_LEGEND: Array<{
  status: GroundwaterCondition;
  range: string;
  color: string;
}> = [
  { status: 'Safe', range: '< 8.0 m bgl', color: '#2E7D5B' },
  { status: 'Moderate', range: '8.0 – 14.9 m', color: '#1D7874' },
  { status: 'Semi-Critical', range: '15.0 – 21.9 m', color: '#B87314' },
  { status: 'Critical', range: '>= 22.0 m', color: '#B84032' },
];

function MapViewportSync({
  selectedStation,
  focusStation,
  filteredStations,
  hasActiveFilter,
}: {
  selectedStation: MonitoringStation | null;
  focusStation: boolean;
  filteredStations: MonitoringStation[];
  hasActiveFilter: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [map]);

  useEffect(() => {
    if (focusStation && selectedStation) {
      map.flyTo([selectedStation.latitude, selectedStation.longitude], 7, {
        duration: 0.6,
      });
    } else if (hasActiveFilter && filteredStations.length > 0) {
      const avgLat =
        filteredStations.reduce((s, st) => s + st.latitude, 0) /
        filteredStations.length;
      const avgLng =
        filteredStations.reduce((s, st) => s + st.longitude, 0) /
        filteredStations.length;
      const zoom = filteredStations.length === 1 ? 8 : 6;
      map.flyTo([avgLat, avgLng], zoom, { duration: 0.6 });
    } else {
      map.flyTo(INDIA_CENTER, INDIA_DEFAULT_ZOOM, { duration: 0.5 });
    }
  }, [map, selectedStation, focusStation, filteredStations, hasActiveFilter]);

  return null;
}

export function MapPage() {
  const { states } = useDatasetMetadata();
  const [stateId, setStateId] = useState<string>('ALL');
  const [districtId, setDistrictId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStation, setSelectedStation] =
    useState<MonitoringStation | null>(null);
  const [userFocusedStation, setUserFocusedStation] = useState<boolean>(false);
  const [stationHistory, setStationHistory] = useState<GroundwaterRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);

  const districts = useMemo(
    () => groundwaterService.getDistrictsByState(stateId),
    [stateId, states]
  );

  const {
    data: stations,
    loading,
    error,
    refetch,
  } = useAsyncData(
    () =>
      groundwaterService.getStations({
        stateId,
        districtId,
        status: statusFilter,
        query: searchQuery,
      }),
    [stateId, districtId, statusFilter, searchQuery]
  );

  useEffect(() => {
    if (!stations || stations.length === 0) {
      setSelectedStation(null);
      return;
    }
    if (
      !selectedStation ||
      !stations.some((st) => st.id === selectedStation.id)
    ) {
      setSelectedStation(stations[0]);
    }
  }, [stations, selectedStation]);

  useEffect(() => {
    if (!selectedStation) {
      setStationHistory([]);
      return;
    }
    let active = true;
    setHistoryLoading(true);
    groundwaterService
      .getStationHistory(selectedStation.id)
      .then((records) => {
        if (active) {
          setStationHistory(records);
          setHistoryLoading(false);
        }
      })
      .catch(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedStation]);

  const handleStateChange = (newState: string) => {
    setStateId(newState);
    setDistrictId('ALL');
    setUserFocusedStation(false);
  };

  const handleReset = () => {
    setStateId('ALL');
    setDistrictId('ALL');
    setStatusFilter('All');
    setSearchQuery('');
    setUserFocusedStation(false);
  };

  const hasActiveFilter =
    stateId !== 'ALL' ||
    districtId !== 'ALL' ||
    statusFilter !== 'All' ||
    searchQuery.trim() !== '';

  const conditionCounts = useMemo(() => {
    const counts: Record<GroundwaterCondition, number> = {
      Safe: 0,
      Moderate: 0,
      'Semi-Critical': 0,
      Critical: 0,
    };
    (stations ?? []).forEach((s) => {
      counts[s.status] += 1;
    });
    return counts;
  }, [stations]);

  const aquiferCounts = useMemo(() => {
    const map = new Map<string, number>();
    (stations ?? []).forEach((s) => {
      map.set(s.aquiferType, (map.get(s.aquiferType) ?? 0) + 1);
    });
    return Array.from(map.entries());
  }, [stations]);

  const stationSparklineData = useMemo(
    () =>
      stationHistory.slice(-16).map((r) => ({
        label: `${String(r.year).slice(2)} ${r.season.slice(0, 3)}`,
        date: r.observationDate,
        level: r.waterLevelMbgl,
      })),
    [stationHistory]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        theme="sage"
        artwork="watershed"
        icon={<MapPin className="h-5 w-5" />}
        badge={<Badge variant="sage">Spatial Atlas</Badge>}
        title="Interactive Groundwater Map"
        description="Explore regional monitoring wells, aquifer depths, and water condition clusters across India."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset Map View
          </Button>
        }
      />

      {/* Multi-Tone Disclosure & Live Condition Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-[#C8E1EB] bg-gradient-to-r from-[#EBF5FA] via-[#EDF8F3] to-[#FAF5EA] px-4 py-2.5 flex items-start gap-2.5 text-xs text-[#235263] card-soft-shadow">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#1A5C92]" />
          <p>
            <strong>Spatial Monitoring Dataset:</strong> Plotted markers use exact Latitude/Longitude coordinates from <code>groundwater_best_5states_3yrs.csv</code> across Assam, Chandigarh, Gujarat, Puducherry, and Telangana.
          </p>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#CFE2D4] bg-white/95 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 card-soft-shadow">
          {CONDITION_LEGEND.map((item) => (
            <div key={item.status} className="flex items-center gap-1.5 text-xs">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-[#465E6E]">{item.status}:</span>
              <strong className="font-mono text-[#152836] tabular-nums">
                {conditionCounts[item.status]}
              </strong>
            </div>
          ))}
        </div>
      </div>

      {/* Multi-Color Filter Dock */}
      <Card tone="sand-aqua" padding="sm" className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <FieldWrapper label="State" htmlFor="map-state">
            <select
              id="map-state"
              value={stateId}
              onChange={(e) => handleStateChange(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="ALL">All States ({states.length || 5})</option>
              {states.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="District" htmlFor="map-district">
            <select
              id="map-district"
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="ALL">All Districts</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="Condition Filter" htmlFor="map-status">
            <select
              id="map-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Conditions</option>
              {CONDITION_LEGEND.map((item) => (
                <option key={item.status} value={item.status}>
                  {item.status} ({item.range})
                </option>
              ))}
            </select>
          </FieldWrapper>

          <FieldWrapper label="Find Monitoring Station" htmlFor="map-search">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#6A808F] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="map-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Station name, code, or district..."
                className={`${INPUT_CLASS} pl-8`}
              />
            </div>
          </FieldWrapper>
        </div>

        {aquiferCounts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[#D6DEC9] text-xs">
            <span className="font-semibold text-[#755430] inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-[#1B8E99]" />
              Aquifer Formations in View:
            </span>
            {aquiferCounts.map(([aquifer, count], idx) => (
              <Badge
                key={aquifer}
                variant={(['sand', 'aqua', 'sage', 'sky'] as const)[idx % 4]}
              >
                <span>{aquifer}:</span>
                <strong className="tabular-nums">{count}</strong>
              </Badge>
            ))}
          </div>
        )}
      </Card>

      {error && <ErrorState message={error} onRetry={refetch} />}

      {/* Main Split Map + Station Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Map Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3">
          <Card tone="white" padding="none" className="overflow-hidden border-[#C7E0DC]">
            <div className="px-4 py-3 bg-gradient-to-r from-[#E6F4FA] via-[#E9F7F0] to-[#FAF3E4] border-b border-[#D0E4E1] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1A5C92] inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#17898D]" />
                Showing {stations?.length ?? 0} monitoring stations
              </span>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#465E6E]">
                {CONDITION_LEGEND.map((item) => (
                  <span
                    key={item.status}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-[#D4E4E1] px-2.5 py-0.5 shadow-2xs"
                    title={`${item.status}: ${item.range}`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-semibold text-[#152836]">
                      {item.status}
                    </span>
                    <span className="hidden sm:inline text-[#6A808F]">
                      ({item.range})
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {loading && !stations ? (
              <div className="p-6">
                <LoadingState label="Initializing spatial monitoring map..." />
              </div>
            ) : (
              <div className="h-[460px] sm:h-[530px] w-full relative">
                <MapContainer
                  preferCanvas={true}
                  center={INDIA_CENTER}
                  zoom={INDIA_DEFAULT_ZOOM}
                  minZoom={4}
                  maxZoom={14}
                  scrollWheelZoom={true}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                  />

                  <MapViewportSync
                    selectedStation={selectedStation}
                    focusStation={userFocusedStation}
                    filteredStations={stations ?? []}
                    hasActiveFilter={hasActiveFilter}
                  />

                  {(stations ?? []).map((station) => {
                    const isSelected = selectedStation?.id === station.id;
                    const color = getConditionColor(station.status);
                    return (
                      <CircleMarker
                        key={station.id}
                        center={[station.latitude, station.longitude]}
                        radius={isSelected ? 8 : 5}
                        pathOptions={{
                          color: isSelected ? '#152836' : '#FFFFFF',
                          weight: isSelected ? 2.5 : 1.5,
                          fillColor: color,
                          fillOpacity: 0.92,
                        }}
                        eventHandlers={{
                          click: () => {
                            setSelectedStation(station);
                            setUserFocusedStation(true);
                          },
                        }}
                      >
                        <Popup>
                          <div className="min-w-[195px] space-y-1">
                            <p className="font-semibold text-[#152836] text-[13px]">
                              {station.name}
                            </p>
                            <p className="text-[11px] text-[#6A808F]">
                              {station.districtName}, {station.stateName}
                            </p>
                            <div className="pt-1 border-t border-[#E1E7EC] flex items-center justify-between text-xs">
                              <span className="text-[#465E6E]">Latest Level:</span>
                              <strong className="font-mono text-[#1A5C92]">
                                {formatNumber(station.latestLevelMbgl)} m bgl
                              </strong>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#6A808F]">Observed:</span>
                              <span>{formatDateDisplay(station.latestDate)}</span>
                            </div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    );
                  })}
                </MapContainer>
              </div>
            )}
          </Card>
        </div>

        {/* Multi-Color Station Dossier Panel */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          {!selectedStation ? (
            <EmptyState
              title="No stations match active map filters"
              description="Reset the state, district, or condition filters to display monitoring points on the map."
              actionLabel="Reset Map Filters"
              onAction={handleReset}
            />
          ) : (
            <Card tone="ocean-mint" className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#D2E5E6]">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono font-medium text-[#17898D] block">
                    {selectedStation.code} · {selectedStation.agency ?? 'CGWB'}
                  </span>
                  <h2 className="text-base font-bold text-[#152836] mt-0.5">
                    {selectedStation.name}
                  </h2>
                  <p className="text-xs text-[#465E6E] mt-0.5">
                    {selectedStation.districtName} District, {selectedStation.stateName}
                  </p>
                </div>
                <Badge variant={selectedStation.status}>
                  {selectedStation.status}
                </Badge>
              </div>

              {/* Multi-Pastel Stat Highlights */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-gradient-to-br from-[#E4F3FC] to-white border border-[#C4DFF1] p-3">
                  <span className="text-[11px] font-medium text-[#1A5C92] block">
                    Latest Water Level
                  </span>
                  <span className="text-xl font-bold font-display text-[#134C7A] tabular-nums mt-0.5 block">
                    {formatNumber(selectedStation.latestLevelMbgl)}{' '}
                    <span className="text-xs font-normal text-[#465E6E]">
                      m bgl
                    </span>
                  </span>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-[#FAF3E4] to-white border border-[#E7DAC0] p-3">
                  <span className="text-[11px] font-medium text-[#705333] block">
                    Observation Date
                  </span>
                  <span className="text-sm font-semibold text-[#152836] mt-1 inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#A67D4B]" />
                    {formatDateDisplay(selectedStation.latestDate)}
                  </span>
                </div>
              </div>

              {/* Station Metadata (Mint + Lavender Tiles) */}
              <dl className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-[#EAF7F0] border border-[#C6E5D4] px-3 py-2">
                  <dt className="text-[#3C6E56] text-[11px]">Station Type</dt>
                  <dd className="font-semibold text-[#152836] mt-0.5">
                    {selectedStation.stationType}
                  </dd>
                </div>
                <div className="rounded-lg bg-[#EFEBFB] border border-[#D7CEF0] px-3 py-2">
                  <dt className="text-[#564495] text-[11px]">Aquifer System</dt>
                  <dd className="font-semibold text-[#152836] inline-flex items-center gap-1 mt-0.5">
                    <Layers className="h-3 w-3 text-[#6654A8]" />
                    {selectedStation.aquiferType}
                  </dd>
                </div>
                <div className="rounded-lg bg-white/90 border border-[#DCE6EE] px-3 py-2">
                  <dt className="text-[#6A808F] text-[11px]">Est. Scale Depth</dt>
                  <dd className="font-semibold text-[#152836] tabular-nums mt-0.5">
                    {selectedStation.wellDepthMeters} m
                  </dd>
                </div>
                <div className="rounded-lg bg-white/90 border border-[#DCE6EE] px-3 py-2">
                  <dt className="text-[#6A808F] text-[11px]">Coordinates (Lat/Lng)</dt>
                  <dd className="font-mono text-[11px] text-[#465E6E] tabular-nums mt-0.5">
                    {selectedStation.latitude.toFixed(4)},{' '}
                    {selectedStation.longitude.toFixed(4)}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-[#1E5649] bg-[#E8F6F1] border border-[#C5E4D8] rounded-xl px-3 py-2.5">
                {getConditionDescription(selectedStation.status)}
              </p>

              {/* Station Historical Trend Mini Chart */}
              <div className="rounded-xl bg-white/90 border border-[#D5E6EC] p-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-[#152836]">
                    Monthly Historical Trend (2023–2025)
                  </h3>
                  <span className="text-[11px] text-[#17898D] font-medium">
                    m bgl
                  </span>
                </div>
                {historyLoading ? (
                  <LoadingState compact label="Loading station hydrograph..." />
                ) : (
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={stationSparklineData}
                        margin={{ top: 6, right: 8, left: -12, bottom: 2 }}
                      >
                        <defs>
                          <linearGradient id="mapSparkFill" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="5%"
                              stopColor={getConditionColor(selectedStation.status)}
                              stopOpacity={0.28}
                            />
                            <stop
                              offset="95%"
                              stopColor={getConditionColor(selectedStation.status)}
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          stroke={CHART_COLORS.grid}
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          {...CHART_AXIS_PROPS}
                          interval={3}
                        />
                        <YAxis
                          {...CHART_AXIS_PROPS}
                          domain={['auto', 'auto']}
                        />
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          labelFormatter={(_l, payload) => {
                            const dt = payload?.[0]?.payload?.date;
                            return dt ? formatDateDisplay(String(dt)) : '';
                          }}
                          formatter={(val) => [
                            `${Number(val).toFixed(2)} m bgl`,
                            'Depth',
                          ]}
                        />
                        <Area
                          type="monotone"
                          dataKey="level"
                          stroke={getConditionColor(selectedStation.status)}
                          fill="url(#mapSparkFill)"
                          strokeWidth={2.2}
                          dot={{ r: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Station Quick Selector List */}
              {stations && stations.length > 1 && (
                <div className="pt-2 border-t border-[#D2E5E6]">
                  <p className="text-[11px] font-semibold text-[#465E6E] mb-1.5">
                    Quick Switch ({stations.length} stations in view):
                  </p>
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                    {stations.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedStation(st);
                          setUserFocusedStation(true);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          st.id === selectedStation.id
                            ? 'bg-gradient-to-r from-[#E2F2FC] to-[#E5F7EF] text-[#154B78] font-semibold border border-[#C6DFEE]'
                            : 'hover:bg-white text-[#465E6E]'
                        }`}
                      >
                        <span className="truncate">{st.name}</span>
                        <span className="font-mono tabular-nums text-[11px] shrink-0 ml-2">
                          {formatNumber(st.latestLevelMbgl, 1)} m
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <Link
                  to="/predictions"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9.5 px-3 rounded-xl bg-gradient-to-r from-[#175A8C] via-[#1B8E99] to-[#218663] text-white text-xs font-semibold shadow-[0_3px_10px_rgba(23,90,140,0.22)] ring-1 ring-inset ring-white/20 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(23,90,140,0.28)] transition-all duration-200"
                >
                  Run ML Forecast for Region
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
