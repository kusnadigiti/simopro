/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import AppLayout from './components/AppLayout';
import { checkSupabaseConfig } from './lib/supabase';
import MissingSupabaseConfig from './components/MissingSupabaseConfig';

// Actual Pages
import DashboardPage from './pages/app/DashboardPage';
import CategoryPage from './pages/app/CategoryPage';
import ProgramPage from './pages/app/ProgramPage';
import TargetPage from './pages/app/TargetPage';
import LaporanPage from './pages/app/LaporanPage';

export default function App() {
  const isConfigured = checkSupabaseConfig();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        
        {/* Protected App Routes */}
        <Route path="/app" element={
          isConfigured ? <AppLayout /> : <MissingSupabaseConfig />
        }>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="kategori" element={<CategoryPage />} />
          <Route path="program" element={<ProgramPage />} />
          <Route path="target" element={<TargetPage />} />
          <Route path="laporan" element={<LaporanPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
