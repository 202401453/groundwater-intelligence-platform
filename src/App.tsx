import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from './components/common/States';
import { AppLayout } from './components/layout/AppLayout';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const DataExplorerPage = lazy(() =>
  import('./pages/DataExplorerPage').then((m) => ({
    default: m.DataExplorerPage,
  }))
);
const HistoricalAnalysisPage = lazy(() =>
  import('./pages/HistoricalAnalysisPage').then((m) => ({
    default: m.HistoricalAnalysisPage,
  }))
);
const MapPage = lazy(() =>
  import('./pages/MapPage').then((m) => ({ default: m.MapPage }))
);
const PredictionsPage = lazy(() =>
  import('./pages/PredictionsPage').then((m) => ({
    default: m.PredictionsPage,
  }))
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);

export function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Suspense fallback={<LoadingState label="Loading workspace module..." />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/explorer" element={<DataExplorerPage />} />
            <Route path="/historical" element={<HistoricalAnalysisPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/predictions" element={<PredictionsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppLayout>
    </BrowserRouter>
  );
}

export default App;
