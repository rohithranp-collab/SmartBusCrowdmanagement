import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import HomePage from './pages/public/HomePage.jsx';
import BusListPage from './pages/public/BusListPage.jsx';
import BusDetailPage from './pages/public/BusDetailPage.jsx';
import RoutesPage from './pages/public/RoutesPage.jsx';
import RouteDetailPage from './pages/public/RouteDetailPage.jsx';
import AboutPage from './pages/public/AboutPage.jsx';
import FeatureUnavailablePage from './pages/public/FeatureUnavailablePage.jsx';
import LoginPage from './pages/admin/LoginPage.jsx';
import SignupPage from './pages/admin/SignupPage.jsx';
import DashboardPage from './pages/admin/DashboardPage.jsx';
import BusManagementPage from './pages/admin/BusManagementPage.jsx';
import RouteManagementPage from './pages/admin/RouteManagementPage.jsx';
import AssignmentManagementPage from './pages/admin/AssignmentManagementPage.jsx';
import StopManagementPage from './pages/admin/StopManagementPage.jsx';
import SensorManagementPage from './pages/admin/SensorManagementPage.jsx';
import EventsPage from './pages/admin/EventsPage.jsx';
import AlertsPage from './pages/admin/AlertsPage.jsx';
import AnalyticsPage from './pages/admin/AnalyticsPage.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/buses" element={<BusListPage />} />
          <Route path="/buses/:busId" element={<BusDetailPage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/routes/:routeId" element={<RouteDetailPage />} />
          <Route path="/live-map" element={<FeatureUnavailablePage title="Live Bus Map" requirement="An authorized real-time vehicle location feed and bus identifier mapping are required before live positions can be shown." />} />
          <Route path="/predictions" element={<FeatureUnavailablePage title="Crowd Predictions" requirement="Validated historical occupancy records and verified bus capacities are required before predictions can be assessed." />} />
          <Route path="/about" element={<AboutPage />} />
        </Route>

        {/* Admin Login */}
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin/signup" element={<SignupPage />} />

        {/* Protected Admin Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<DashboardPage />} />
            <Route path="/admin/buses" element={<BusManagementPage />} />
            <Route path="/admin/routes" element={<RouteManagementPage />} />
            <Route path="/admin/assignments" element={<AssignmentManagementPage />} />
            <Route path="/admin/stops" element={<StopManagementPage />} />
            <Route path="/admin/sensors" element={<SensorManagementPage />} />
            <Route path="/admin/events" element={<EventsPage />} />
            <Route path="/admin/alerts" element={<AlertsPage />} />
            <Route path="/admin/analytics" element={<AnalyticsPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
