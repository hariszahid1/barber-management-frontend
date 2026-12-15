import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import useBadgeCounts from './hooks/useBadgeCounts';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Barbers from './pages/Barbers';
import BarberDetail from './pages/BarberDetail';

const MyAppointments = lazy(() => import('./pages/MyAppointments'));
const Account = lazy(() => import('./pages/Account'));
const BarberOverview = lazy(() => import('./pages/barber/Overview'));
const BarberAppointments = lazy(() => import('./pages/barber/Appointments'));
const BarberServices = lazy(() => import('./pages/barber/Services'));
const BarberSchedule = lazy(() => import('./pages/barber/Schedule'));
const BarberProfile = lazy(() => import('./pages/barber/Profile'));
const AdminOverview = lazy(() => import('./pages/admin/Overview'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const AdminBarbers = lazy(() => import('./pages/admin/Barbers'));
const AdminAppointments = lazy(() => import('./pages/admin/Appointments'));
const AdminActivity = lazy(() => import('./pages/admin/Activity'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));

const Loading = () => (
  <div className="page-center">
    <span className="spinner" style={{ color: 'var(--brass)' }} />
  </div>
);

function BarberShell() {
  const { pendingRequests } = useBadgeCounts('barber');
  return (
    <DashboardLayout
      roleLabel="Barber"
      nav={[
        { section: 'Workspace' },
        { to: '/barber', label: 'Overview', icon: 'grid', end: true },
        { to: '/barber/appointments', label: 'Appointments', icon: 'calendar', count: pendingRequests },
        { to: '/barber/services', label: 'Services', icon: 'scissors' },
        { to: '/barber/schedule', label: 'Hours & time off', icon: 'clock' },
        { section: 'Shop' },
        { to: '/barber/profile', label: 'Profile & account', icon: 'store' },
      ]}
    />
  );
}

function AdminShell() {
  const { pendingBarbers } = useBadgeCounts('admin');
  return (
    <DashboardLayout
      roleLabel="Admin"
      nav={[
        { section: 'Platform' },
        { to: '/admin', label: 'Overview', icon: 'grid', end: true },
        { to: '/admin/appointments', label: 'Appointments', icon: 'calendar' },
        { to: '/admin/barbers', label: 'Barbers', icon: 'store', count: pendingBarbers },
        { to: '/admin/users', label: 'Users', icon: 'users' },
        { section: 'System' },
        { to: '/admin/activity', label: 'Activity', icon: 'activity' },
        { to: '/admin/settings', label: 'Settings', icon: 'settings' },
        { to: '/admin/account', label: 'My account', icon: 'user' },
      ]}
    />
  );
}

function NotFound() {
  return (
    <div className="container not-found">
      <div className="display">404</div>
      <h1 className="serif" style={{ fontSize: 36, marginTop: 8 }}>
        This chair is empty.
      </h1>
      <p className="muted" style={{ marginTop: 10 }}>
        The page you were looking for does not exist or has moved.
      </p>
      <Link to="/" className="btn" style={{ marginTop: 24 }}>
        Back to home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="barbers" element={<Barbers />} />
          <Route path="barbers/:id" element={<BarberDetail />} />
          <Route
            path="appointments"
            element={
              <ProtectedRoute roles={['customer']}>
                <MyAppointments />
              </ProtectedRoute>
            }
          />
          <Route path="my-appointments" element={<Navigate to="/appointments" replace />} />
          <Route
            path="account"
            element={
              <ProtectedRoute roles={['customer']}>
                <Account />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          path="barber"
          element={
            <ProtectedRoute roles={['barber']}>
              <BarberShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<BarberOverview />} />
          <Route path="appointments" element={<BarberAppointments />} />
          <Route path="services" element={<BarberServices />} />
          <Route path="schedule" element={<BarberSchedule />} />
          <Route path="profile" element={<BarberProfile />} />
        </Route>

        <Route
          path="admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="barbers" element={<AdminBarbers />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="account" element={<Account embedded />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
