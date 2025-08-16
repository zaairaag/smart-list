import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/providers/AuthProvider';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as SonnerToaster } from '@/components/ui/sonner';
import Login from '@/pages/Login';
import ClientApp from '@/pages/ClientApp';
import HomePage from '@/pages/HomePage';
import ListasPage from '@/pages/ListasPage';
import AnalyticsPage from '@/pages/AnalyticsPage';
import PerfilPage from '@/pages/PerfilPage';
import PlanosPage from '@/pages/PlanosPage';
import NotFound from '@/pages/NotFound';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import OfertasPage from '@/pages/admin/OfertasPage';
import SupermercadosPage from '@/pages/admin/SupermercadosPage';
import { ProdutosSimilaresPage } from '@/pages/admin/ProdutosSimilaresPage';
import AnalyticsAdminPage from '@/pages/admin/AnalyticsAdminPage';
import CategoriasPage from '@/pages/admin/CategoriasPage';
import UnidadesPage from '@/pages/admin/UnidadesPage';
import UsuariosPage from '@/pages/admin/UsuariosPage';
import { PlanosPage as AdminPlanosPage } from '@/pages/admin/PlanosPage';
import { TrialAdminPage } from '@/pages/admin/TrialAdminPage';
import { useAuth } from '@/providers/AuthProvider';
import { Suspense } from 'react';
import { ReconnectionIndicator } from '@/components/ReconnectionIndicator';
import { usePageVisibility } from '@/hooks/usePageVisibility';
import AdminPermissionsFixer from '@/components/debug/AdminPermissionsFixer';

// Componente para loading
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
);

// Componente para redirecionamento autenticado
function AuthenticatedRedirect() {
  const { user, isAuthenticated, isLoading, isAdmin } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Redirect based on user role usando isAdmin do contexto
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <Navigate to="/" replace />;
}

// Componente de proteção para rotas do cliente
function ProtectedClientRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user, isAdmin } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Redirect admins to admin panel usando isAdmin do contexto
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}

// Componente de proteção para admin
function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user, isAdmin } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  // Inicializar hook de visibilidade globalmente
  usePageVisibility();
  
  return (
    <AuthProvider>
      <ReconnectionIndicator />
      <div className="min-h-screen">
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            {/* Login Route */}
            <Route path="/login" element={<Login />} />
            
            {/* Auto-redirect route */}
            <Route path="/auth" element={<AuthenticatedRedirect />} />
            
            {/* Admin Routes with Sidebar Layout */}
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="ofertas" element={<OfertasPage />} />
              <Route path="supermercados" element={<SupermercadosPage />} />
              <Route path="usuarios" element={<UsuariosPage />} />
              <Route path="produtos-similares" element={<ProdutosSimilaresPage />} />
              <Route path="analytics" element={<AnalyticsAdminPage />} />
              <Route path="categorias" element={<CategoriasPage />} />
              <Route path="unidades" element={<UnidadesPage />} />
              <Route path="planos" element={<AdminPlanosPage />} />
              <Route path="trial" element={<TrialAdminPage />} />
            </Route>
            
            {/* Client Routes */}
            <Route 
              path="/" 
              element={
                <ProtectedClientRoute>
                  <ClientApp />
                </ProtectedClientRoute>
              }
            >
              <Route index element={<HomePage />} />
              <Route path="listas" element={<ListasPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="perfil" element={<PerfilPage />} />
              <Route path="planos" element={<PlanosPage />} />
            </Route>

            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        
        {/* Componente temporário para diagnóstico de admin */}
        <div className="fixed bottom-4 right-4 z-50">
          <details className="bg-white border rounded-lg shadow-lg">
            <summary className="p-2 cursor-pointer bg-red-500 text-white rounded-t-lg">
              🛠️ Debug Admin
            </summary>
            <div className="p-4 max-w-md max-h-96 overflow-auto">
              <AdminPermissionsFixer />
            </div>
          </details>
        </div>
        
        <Toaster />
        <SonnerToaster />
      </div>
    </AuthProvider>
  );
}
