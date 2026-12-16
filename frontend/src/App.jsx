import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute, { getDefaultRouteForRole } from './routes/ProtectedRoute';
import AppLayout from './components/AppLayout';
import { LoadingState } from './components/ui';

const Login = lazy(() => import('./pages/Login'));
const SuperAdminDashboard = lazy(() => import('./pages/SuperAdminDashboard'));
const SuperAdminGymsPage = lazy(() => import('./pages/SuperAdminGymsPage'));
const SuperAdminOwnersPage = lazy(() => import('./pages/SuperAdminOwnersPage'));
const SuperAdminRevenuePage = lazy(() => import('./pages/SuperAdminRevenuePage'));
const GymAdminDashboard = lazy(() => import('./pages/GymAdminDashboard'));
const TrainersPage = lazy(() => import('./pages/TrainersPage'));
const RevenuePlans = lazy(() => import('./pages/RevenuePlans'));
const AttendancePage = lazy(() => import('./pages/AttendancePage'));
const SystemMonitor = lazy(() => import('./pages/SystemMonitor'));
const SettingsView = lazy(() => import('./pages/SettingsView'));
const AuditLogsView = lazy(() => import('./pages/AuditLogsView'));
const TrainerDashboard = lazy(() => import('./pages/trainer/TrainerDashboard'));
const TrainerMembers = lazy(() => import('./pages/trainer/TrainerMembers'));
const TrainerDietPlans = lazy(() => import('./pages/trainer/TrainerDietPlans'));
const TrainerWorkoutPlans = lazy(() => import('./pages/trainer/TrainerWorkoutPlans'));
const TrainerProgress = lazy(() => import('./pages/trainer/TrainerProgress'));
const CustomerDashboard = lazy(() => import('./pages/customer/CustomerDashboard'));
const CustomerMembership = lazy(() => import('./pages/customer/CustomerMembership'));
const CustomerWorkouts = lazy(() => import('./pages/customer/CustomerWorkouts'));
const CustomerDiets = lazy(() => import('./pages/customer/CustomerDiets'));
const CustomerProgress = lazy(() => import('./pages/customer/CustomerProgress'));
const CustomerAttendance = lazy(() => import('./pages/customer/CustomerAttendance'));
const CustomerNotifications = lazy(() => import('./pages/customer/CustomerNotifications'));
const UnauthorizedPage = lazy(() =>
  import('./pages/StatusPages').then((m) => ({ default: m.UnauthorizedPage }))
);
const ForbiddenPage = lazy(() =>
  import('./pages/StatusPages').then((m) => ({ default: m.ForbiddenPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/StatusPages').then((m) => ({ default: m.NotFoundPage }))
);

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
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <LoadingState message="Loading workspace..." />
              </div>
            }
          >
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
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
