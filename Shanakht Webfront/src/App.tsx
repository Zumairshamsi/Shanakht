import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PublicLayout } from './components/PublicLayout';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LoginPage } from './pages/LoginPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { HistoryPage } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';

/** The workspace is only reachable after signing in; visitors are sent to login and returned afterwards */
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, authReady } = useAuth();
  const location = useLocation();
  if (!authReady) {
    return (
      <div className="min-h-[60svh] flex items-center justify-center text-[14px] text-fg-3">
        Restoring your session…
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export default function App() {
  return (
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Website Routes */}
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/how-it-works"
              element={
                <PublicLayout>
                  <HowItWorksPage />
                </PublicLayout>
              }
            />
            <Route
              path="/login"
              element={
                <PublicLayout>
                  <LoginPage />
                </PublicLayout>
              }
            />

            {/* Web App Workspace Routes */}
            <Route
              path="/app"
              element={
                <RequireAuth>
                  <AppShell>
                    <WorkspacePage />
                  </AppShell>
                </RequireAuth>
              }
            />
            <Route
              path="/app/:caseId"
              element={
                <RequireAuth>
                  <AppShell>
                    <WorkspacePage />
                  </AppShell>
                </RequireAuth>
              }
            />
            <Route
              path="/history"
              element={
                <RequireAuth>
                  <AppShell>
                    <HistoryPage />
                  </AppShell>
                </RequireAuth>
              }
            />
            <Route
              path="/profile"
              element={
                <RequireAuth>
                  <AppShell>
                    <ProfilePage />
                  </AppShell>
                </RequireAuth>
              }
            />

            {/* Legacy redirects */}
            <Route path="/analyze" element={<Navigate to="/app" replace />} />
            <Route path="/methodology" element={<Navigate to="/how-it-works" replace />} />
            <Route path="/samples" element={<Navigate to="/app" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
  );
}
