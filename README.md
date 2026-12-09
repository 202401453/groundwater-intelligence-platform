# HydroStrata — Groundwater Intelligence & Analytics Platform (Frontend)

A modern, light-themed environmental data analytics frontend built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Recharts**, **React Leaflet**, **React Hook Form**, and **Axios**.

> **Demonstration Data Notice:** All groundwater measurements, station coordinates, and ML prediction outputs in this stage come from deterministic frontend mock modules (`src/data/`). Do not interpret demonstration records or coordinates as verified field survey measurements.

## Implemented Modules

1. **Overview Dashboard (`/`)** — Network KPIs, time-series groundwater trends, state comparisons, seasonal variation with rainfall context, pre- vs post-monsoon recharge comparison, and depth distribution buckets.
2. **Groundwater Data Explorer (`/explorer`)** — Cascading State/District/Station filters, date validation, seasonal & parameter filters (`m bgl`, `pH`, `TDS`), sortable paginated table, statistical summary, trend visualization, and CSV/Excel exports.
3. **Historical Analysis (`/historical`)** — Multi-district trend comparison (up to 5 districts + presets), year-wise envelopes, 12-month hydrograph profile, pre/post-monsoon recharge metrics, and sortable district benchmark table.
4. **Interactive Groundwater Map (`/map`)** — India React Leaflet map with condition-coded markers, legend, cascading filters, station search, and a synchronized station detail inspector with historical sparkline.
5. **ML Predictions (`/predictions`)** — Station & horizon selector (`3`, `6`, `12`, `24` months), Linear Regression / Random Forest / XGBoost model selection, deterministic forecast chart with 95% prediction interval band, validation comparison, and MAE/RMSE/R² metrics.
6. **Reports & Downloads (`/reports`)** — Report preview builder (Historical, Location-wise, Seasonal, ML Prediction) with embedded analytical charts and PDF (via jsPDF + autoTable), CSV, and Excel exports.

## FastAPI Backend Integration Guide

1. Copy `.env.example` to `.env`:
   - `VITE_API_BASE_URL=http://localhost:8000/api/v1`
   - `VITE_USE_MOCK_DATA=false`
2. Implement matching endpoints in FastAPI:
   - `GET /api/v1/dashboard/overview`
   - `GET /api/v1/locations`
   - `GET /api/v1/stations` & `GET /api/v1/stations/{station_id}/history`
   - `POST /api/v1/groundwater/search`
   - `GET /api/v1/groundwater/historical`
   - `POST /api/v1/predictions/forecast`
   - `POST /api/v1/reports/generate`
3. Service wrappers in `src/services/` already switch between mock data and `apiClient` (`src/api/apiClient.ts`) based on `VITE_USE_MOCK_DATA`.

## Development Commands

```bash
npm install
npm run dev
npm run typecheck
npm run build
```
