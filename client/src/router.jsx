// ============================================================
// ByLian AI – React Router Configuration
// Lazy-loaded routes dengan Suspense skeleton
// ProtectedRoute, AdminGuard, error boundaries
// ============================================================

import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './store';
import PageSkeleton from './components/ui/PageSkeleton';

// ── Lazy imports semua halaman ───────────────────────────────
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AIChat = lazy(() => import('./pages/ai/AIChat'));
const AIContent = lazy(() => import('./pages/ai/AIContent'));
const AICode = lazy(() => import('./pages/ai/AICode'));
const AIDocument = lazy(() => import('./pages/ai/AIDocument'));
const AIImage = lazy(() => import('./pages/ai/AIImage'));
const PromptLibrary = lazy(() => import('./pages/PromptLibrary'));
const Billing = lazy(() => import('./pages/Billing'));
const TeamWorkspace = lazy(() => import('./pages/TeamWorkspace'));
const AdminPanel = lazy(() => import('./pages/admin/AdminPanel'));

// ── Layout dengan Sidebar ─────────────────────────────────────
const DashboardLayout = lazy(() => import('./components/layout/DashboardLayout'));

// ── Route Guards ──────────────────────────────────────────────
function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <PageSkeleton />;

  return isAuthenticated ? (
    <Suspense fallback={<PageSkeleton />}>
      <Outlet />
    </Suspense>
  ) : (
    <Navigate to="/login" replace state={{ from: window.location.pathname }} />
  );
}

function AdminGuard() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;

  return (
    <Suspense fallback={<PageSkeleton />}>
      <Outlet />
    </Suspense>
  );
}

function GuestRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

// ── Router Configuration ──────────────────────────────────────
export const router = createBrowserRouter([
  // Public routes
  {
    path: '/',
    element: (
      <Suspense fallback={<PageSkeleton />}>
        <Landing />
      </Suspense>
    ),
  },

  // Guest routes (redirect ke dashboard jika sudah login)
  {
    element: <GuestRoute />,
    children: [
      {
        path: '/login',
        element: (
          <Suspense fallback={<PageSkeleton />}>
            <Login />
          </Suspense>
        ),
      },
      {
        path: '/register',
        element: (
          <Suspense fallback={<PageSkeleton />}>
            <Register />
          </Suspense>
        ),
      },
      {
        path: '/forgot-password',
        element: (
          <Suspense fallback={<PageSkeleton />}>
            <ForgotPassword />
          </Suspense>
        ),
      },
      {
        path: '/reset-password',
        element: (
          <Suspense fallback={<PageSkeleton />}>
            <ResetPassword />
          </Suspense>
        ),
      },
    ],
  },

  // Protected routes – butuh login
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: (
          <Suspense fallback={<PageSkeleton />}>
            <DashboardLayout />
          </Suspense>
        ),
        children: [
          { path: '/dashboard', element: <Dashboard /> },
          { path: '/ai/chat', element: <AIChat /> },
          { path: '/ai/chat/:threadId', element: <AIChat /> },
          { path: '/ai/content', element: <AIContent /> },
          { path: '/ai/code', element: <AICode /> },
          { path: '/ai/document', element: <AIDocument /> },
          { path: '/ai/image', element: <AIImage /> },
          { path: '/prompts', element: <PromptLibrary /> },
          { path: '/billing', element: <Billing /> },
          { path: '/team', element: <TeamWorkspace /> },
        ],
      },
    ],
  },

  // Admin routes
  {
    element: <AdminGuard />,
    children: [
      {
        element: (
          <Suspense fallback={<PageSkeleton />}>
            <DashboardLayout isAdmin />
          </Suspense>
        ),
        children: [
          { path: '/admin', element: <AdminPanel /> },
          { path: '/admin/refunds', element: <AdminPanel tab="refunds" /> },
          { path: '/admin/users', element: <AdminPanel tab="users" /> },
        ],
      },
    ],
  },

  // 404 fallback
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

export default router;
