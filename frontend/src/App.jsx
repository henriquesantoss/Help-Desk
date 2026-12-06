import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { useAuth } from './contexts/AuthContext.jsx';
import { AdminCategoriesPage } from './pages/AdminCategoriesPage.jsx';
import { AdminCompanyPage } from './pages/AdminCompanyPage.jsx';
import { AdminUsersPage } from './pages/AdminUsersPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DocumentationPage } from './pages/DocumentationPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { PlatformCompaniesPage } from './pages/PlatformCompaniesPage.jsx';
import { TicketDetailPage } from './pages/TicketDetailPage.jsx';
import { TicketsPage } from './pages/TicketsPage.jsx';

function DocumentationRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
        Carregando...
      </div>
    );
  }
  if (isAuthenticated) {
    return (
      <Layout>
        <DocumentationPage />
      </Layout>
    );
  }
  return <DocumentationPage />;
}

export default function App() {
  const { isAuthenticated, usuario } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/portal/:slug" element={<LoginPage />} />
      <Route path="/documentacao" element={<DocumentationRoute />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route
          path="/plataforma/empresas"
          element={
            <ProtectedRoute requireSuperAdmin>
              <PlatformCompaniesPage />
            </ProtectedRoute>
          }
        />

        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/chamados" element={<TicketsPage />} />
        <Route path="/chamados/:id" element={<TicketDetailPage />} />

        <Route
          path="/admin/usuarios"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categorias"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminCategoriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/empresa"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminCompanyPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route
        path="*"
        element={
          <Navigate
            to={
              isAuthenticated
                ? usuario?.is_super_admin
                  ? '/plataforma/empresas'
                  : '/dashboard'
                : '/login'
            }
            replace
          />
        }
      />
    </Routes>
  );
}
