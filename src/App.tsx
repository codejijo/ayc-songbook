import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { AuthProvider } from '@/context/AuthContext';
import { AudioProvider } from '@/context/AudioContext';
import { ProtectedRoute } from '@/components/guards/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import { Toaster } from '@/components/ui/sonner';

import LoginPage from '@/pages/LoginPage';
import PendingPage from '@/pages/PendingPage';
import SongListPage from '@/pages/SongListPage';
import SongDetailPage from '@/pages/SongDetailPage';
import AdminDashboardPage from '@/pages/AdminDashboardPage';

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <AuthProvider>
        <AudioProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Route */}
              <Route path="/login" element={<LoginPage />} />

              {/* Pending Approval Route */}
              <Route element={<ProtectedRoute allowedRoles={['pending']} />}>
                <Route path="/pending" element={<PendingPage />} />
              </Route>

              {/* Approved Choir Members (Member, Editor, Admin) */}
              <Route element={<ProtectedRoute allowedRoles={['member', 'editor', 'admin']} />}>
                <Route element={<MainLayout />}>
                  <Route path="/" element={<SongListPage />} />
                  <Route path="/songs/:songId" element={<SongDetailPage />} />

                  {/* Admin-Only Route */}
                  <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                  </Route>
                </Route>
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-center" />
        </AudioProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}