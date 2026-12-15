import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Barbers from './pages/Barbers';
import BarberDetail from './pages/BarberDetail';
import MyAppointments from './pages/MyAppointments';
import BarberDashboard from './pages/BarberDashboard';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="barbers" element={<Barbers />} />
        <Route path="barbers/:id" element={<BarberDetail />} />
        <Route
          path="my-appointments"
          element={
            <ProtectedRoute roles={['customer']}>
              <MyAppointments />
            </ProtectedRoute>
          }
        />
        <Route
          path="barber"
          element={
            <ProtectedRoute roles={['barber']}>
              <BarberDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
