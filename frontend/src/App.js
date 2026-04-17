import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './index.css';

import { AuthProvider, FarmProvider, useAuth } from './context/AppContext';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { CropsPage } from './pages/CropsPage';
import { FinancePage } from './pages/FinancePage';
import { WeatherPage, AdvisoryPage } from './pages/AdvisoryPage';
import {
  MarketplacePage, LabourPage, TasksPage,
  InventoryPage, LivestockPage, FarmSettingsPage
} from './pages/OtherPages';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="spinner" />
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <RegisterPage />} />

      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/crops" element={<ProtectedRoute><CropsPage /></ProtectedRoute>} />
      <Route path="/tasks" element={<ProtectedRoute><TasksPage /></ProtectedRoute>} />
      <Route path="/livestock" element={<ProtectedRoute><LivestockPage /></ProtectedRoute>} />
      <Route path="/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
      <Route path="/labour" element={<ProtectedRoute><LabourPage /></ProtectedRoute>} />
      <Route path="/finance" element={<ProtectedRoute><FinancePage /></ProtectedRoute>} />
      <Route path="/marketplace" element={<ProtectedRoute><MarketplacePage /></ProtectedRoute>} />
      <Route path="/weather" element={<ProtectedRoute><WeatherPage /></ProtectedRoute>} />
      <Route path="/advisory" element={<ProtectedRoute><AdvisoryPage /></ProtectedRoute>} />
      <Route path="/farm-settings" element={<ProtectedRoute><FarmSettingsPage /></ProtectedRoute>} />

      <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FarmProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                fontFamily: 'var(--font-body)',
                fontSize: '0.88rem',
                border: '1px solid var(--border)',
                borderRadius: '10px',
              },
              success: { iconTheme: { primary: '#3a7d32', secondary: '#fff' } },
            }}
          />
        </FarmProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
