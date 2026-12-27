import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SimulationProvider } from './context/SimulationContext';
import { DashboardLayout } from './layouts/DashboardLayout';

// Pages in exact requested order:
// 1. Overview (Dashboard)
// 2. Corridor Live View
// 3. Incidents & Emergency
// 4. Signal Control
// 5. Simulation Lab
// 6. Traffic Prediction
// 7. Weather & Surface
// 8. Analytics & Reports
// 9. Mails
// 10. Settings
import { Dashboard } from './pages/Dashboard';
import { CorridorLiveView } from './pages/CorridorLiveView';
import { IncidentsEmergency } from './pages/IncidentsEmergency';
import { SignalControl } from './pages/SignalControl';
import { SimulationLab } from './pages/SimulationLab';
import { TrafficPrediction } from './pages/TrafficPrediction';
import { Weather } from './pages/Weather';
import { AnalyticsReports } from './pages/AnalyticsReports';
import { Mails } from './pages/Mails';
import { Settings } from './pages/Settings';
import { DeviceManagement } from './pages/DeviceManagement';
import { Login } from './pages/Login';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#070b16] flex items-center justify-center text-cyan-400 font-mono text-sm">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-cyan-400 animate-ping" />
          <span>Synchronizing SafeBend Alagar Koil Corridor Telemetry...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SimulationProvider>
          <Routes>
            {/* Public Login Route */}
            <Route path="/login" element={<Login />} />

            {/* Protected Control Room Routes with Fixed Sidebar Layout */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              {/* Core 10 Navigation Routes in Exact Order */}
              <Route index element={<Dashboard />} />
              <Route path="corridor-live" element={<CorridorLiveView />} />
              <Route path="incidents" element={<IncidentsEmergency />} />
              <Route path="signal-control" element={<SignalControl />} />
              <Route path="simulation-lab" element={<SimulationLab />} />
              <Route path="traffic-prediction" element={<TrafficPrediction />} />
              <Route path="weather" element={<Weather />} />
              <Route path="analytics-reports" element={<AnalyticsReports />} />
              <Route path="mails" element={<Mails />} />
              <Route path="devices" element={<DeviceManagement />} />
              <Route path="settings" element={<Settings />} />

              {/* Backward compatibility redirects */}
              <Route path="model-performance" element={<Navigate to="/analytics-reports" replace />} />
              <Route path="sensors" element={<Navigate to="/corridor-live" replace />} />
              <Route path="mail" element={<Navigate to="/mails" replace />} />
              <Route path="environmental" element={<Navigate to="/weather" replace />} />
              <Route path="live-map" element={<Navigate to="/corridor-live" replace />} />
              <Route path="traffic-monitor" element={<Navigate to="/corridor-live" replace />} />
              <Route path="predictions" element={<Navigate to="/traffic-prediction" replace />} />
              <Route path="alerts" element={<Navigate to="/incidents" replace />} />
              <Route path="traffic-control" element={<Navigate to="/signal-control" replace />} />
              <Route path="analytics" element={<Navigate to="/analytics-reports" replace />} />
              <Route path="reports" element={<Navigate to="/analytics-reports" replace />} />
            </Route>

            {/* Fallback to Overview */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SimulationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
