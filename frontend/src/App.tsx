import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { TriageJobProvider } from './contexts/TriageJobContext';
import { HistoryPage } from './pages/HistoryPage';
import { HomeDashboardPage } from './pages/HomeDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NewTriagePage } from './pages/NewTriagePage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicSharePage } from './pages/PublicSharePage';
import { RegisterPage } from './pages/RegisterPage';
import { TriageDetailPage } from './pages/TriageDetailPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <TriageJobProvider>
            <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/share/:shareToken" element={<PublicSharePage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <HomeDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/new"
              element={
                <ProtectedRoute>
                  <NewTriagePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <HistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/triages/:id"
              element={
                <ProtectedRoute>
                  <TriageDetailPage />
                </ProtectedRoute>
              }
            />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </TriageJobProvider>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
