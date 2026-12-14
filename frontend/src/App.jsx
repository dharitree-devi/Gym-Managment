import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute, { getDefaultRouteForRole } from './routes/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import SuperAdminGymsPage from './pages/SuperAdminGymsPage';
import SuperAdminOwnersPage from './pages/SuperAdminOwnersPage';
import SuperAdminRevenuePage from './pages/SuperAdminRevenuePage';
import GymAdminDashboard from './pages/GymAdminDashboard';
import TrainersPage from './pages/TrainersPage';
import RevenuePlans from './pages/RevenuePlans';
import AttendancePage from './pages/AttendancePage';
import SystemMonitor from './pages/SystemMonitor';
import SettingsView from './pages/SettingsView';
import AuditLogsView from './pages/AuditLogsView';
import TrainerDashboard from './pages/trainer/TrainerDashboard';
import TrainerMembers from './pages/trainer/TrainerMembers';
import TrainerDietPlans from './pages/trainer/TrainerDietPlans';
import TrainerWorkoutPlans from './pages/trainer/TrainerWorkoutPlans';
import TrainerProgress from './pages/trainer/TrainerProgress';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerMembership from './pages/customer/CustomerMembership';
import CustomerWorkouts from './pages/customer/CustomerWorkouts';
import CustomerDiets from './pages/customer/CustomerDiets';
import CustomerProgress from './pages/customer/CustomerProgress';
import CustomerAttendance from './pages/customer/CustomerAttendance';
import CustomerNotifications from './pages/customer/CustomerNotifications';
import { UnauthorizedPage, ForbiddenPage, NotFoundPage } from './pages/StatusPages';

function RootRedirect() {
  const { currentUser, isInitializing } = useAuth();
  if (isInitializing) return null;
  if (!currentUser) return <Navigate to="/login" replace />;
  return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="/forbidden" element={<ForbiddenPage />} />

            {/* Super Admin Routes */}
            <Route
              path="/super-admin"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<SuperAdminDashboard />} />
              <Route path="gyms" element={<SuperAdminGymsPage />} />
              <Route path="owners" element={<SuperAdminOwnersPage />} />
              <Route path="revenue" element={<SuperAdminRevenuePage />} />
              <Route path="system" element={<SystemMonitor />} />
              <Route path="logs" element={<AuditLogsView />} />
              <Route path="settings" element={<SettingsView />} />
            </Route>

            {/* Gym Admin Routes */}
            <Route
              path="/gym-admin"
              element={
                <ProtectedRoute allowedRoles={['GYM_ADMIN']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<GymAdminDashboard />} />
              <Route path="members" element={<GymAdminDashboard membersOnly />} />
              <Route path="trainers" element={<TrainersPage />} />
              <Route path="plans" element={<RevenuePlans />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="logs" element={<AuditLogsView />} />
              <Route path="settings" element={<SettingsView />} />
            </Route>

            {/* Trainer Routes */}
            <Route
              path="/trainer"
              element={
                <ProtectedRoute allowedRoles={['TRAINER']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<TrainerDashboard />} />
              <Route path="members" element={<TrainerMembers />} />
              <Route path="workouts" element={<TrainerWorkoutPlans />} />
              <Route path="diets" element={<TrainerDietPlans />} />
              <Route path="progress" element={<TrainerProgress />} />
            </Route>

            {/* Customer Routes */}
            <Route
              path="/customer"
              element={
                <ProtectedRoute allowedRoles={['CUSTOMER']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<CustomerDashboard />} />
              <Route path="workouts" element={<CustomerWorkouts />} />
              <Route path="diets" element={<CustomerDiets />} />
              <Route path="progress" element={<CustomerProgress />} />
              <Route path="attendance" element={<CustomerAttendance />} />
              <Route path="notifications" element={<CustomerNotifications />} />
              <Route path="membership" element={<CustomerMembership />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
