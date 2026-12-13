import apiClient from './client';
import axios from 'axios';

/**
 * Documented Backend API Contracts (FastAPI /api/v1)
 * Aligned with:
 * - Saikh: backend/app/api/v1/endpoints/{auth,gyms,members,trainers}.py
 * - Ashish: backend/app/api/v1/endpoints/{memberships,payments,attendance,notifications}.py
 */
export const authApi = {
  login: (email, password) => apiClient.post('/auth/login', { email, password }),
  refresh: (refresh_token) => apiClient.post('/auth/refresh', { refresh_token }),
  logout: (refresh_token) => apiClient.post('/auth/logout', { refresh_token }),
  me: () => apiClient.get('/auth/me'),
};

export const gymsApi = {
  create: (payload) => apiClient.post('/gyms/', payload),
  createOwnerAdmin: (gymId, payload) => apiClient.post(`/gyms/${gymId}/admins`, payload),
  getMyGym: () => apiClient.get('/gyms/me'),
  updateMyGym: (payload) => apiClient.put('/gyms/me', payload),
  uploadMyLogo: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/gyms/me/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getMyLogo: () => apiClient.get('/gyms/me/logo'),
};

export const membersApi = {
  list: () => apiClient.get('/members/'),
  get: (memberId) => apiClient.get(`/members/${memberId}`),
  create: (payload) => apiClient.post('/members/', payload),
  update: (memberId, payload) => apiClient.put(`/members/${memberId}`, payload),
};

export const trainersApi = {
  list: () => apiClient.get('/trainers/'),
  get: (trainerId) => apiClient.get(`/trainers/${trainerId}`),
  create: (payload) => apiClient.post('/trainers/', payload),
  update: (trainerId, payload) => apiClient.put(`/trainers/${trainerId}`, payload),
};

export const membershipPlansApi = {
  list: (activeOnly = false) =>
    apiClient.get('/membership-plans/', { params: { active_only: activeOnly } }),
  get: (planId) => apiClient.get(`/membership-plans/${planId}`),
  create: (payload) => apiClient.post('/membership-plans/', payload),
  update: (planId, payload) => apiClient.put(`/membership-plans/${planId}`, payload),
};

export const membershipsApi = {
  list: () => apiClient.get('/memberships/'),
  get: (membershipId) => apiClient.get(`/memberships/${membershipId}`),
  create: (payload) => apiClient.post('/memberships/', payload),
  renew: (membershipId, payload) => apiClient.post(`/memberships/${membershipId}/renew`, payload),
  cancel: (membershipId) => apiClient.post(`/memberships/${membershipId}/cancel`),
};

export const trainerAssignmentsApi = {
  list: () => apiClient.get('/trainer-assignments/'),
  create: (payload) => apiClient.post('/trainer-assignments/', payload),
  deactivate: (assignmentId) => apiClient.post(`/trainer-assignments/${assignmentId}/deactivate`),
};

export const paymentsApi = {
  list: () => apiClient.get('/payments/'),
  get: (paymentId) => apiClient.get(`/payments/${paymentId}`),
  createManual: (payload) => apiClient.post('/payments/manual', payload),
  createOnlineCheckout: (payload) => apiClient.post('/payments/online/checkout', payload),
  refund: (paymentId, reason) => apiClient.post(`/payments/${paymentId}/refund`, { reason }),
};

export const attendanceApi = {
  list: () => apiClient.get('/attendance/'),
  generateQrToken: (memberId = null) =>
    apiClient.post('/attendance/qr-token', memberId ? { member_id: memberId } : {}),
  checkIn: (qrToken, notes = null) =>
    apiClient.post('/attendance/check-in', { qr_token: qrToken, notes }),
  checkOut: (attendanceId, notes = null) =>
    apiClient.post(`/attendance/${attendanceId}/check-out`, { notes }),
};

export const notificationsApi = {
  list: () => apiClient.get('/notifications/'),
  create: (payload) => apiClient.post('/notifications/', payload),
  markRead: (notificationId) => apiClient.post(`/notifications/${notificationId}/read`),
  markAllRead: () => apiClient.post('/notifications/read-all'),
};

export const emailLogsApi = {
  list: () => apiClient.get('/email-logs/'),
  send: (payload) => apiClient.post('/email-logs/send', payload),
};

export const workoutsApi = {
  list: (memberId = null) =>
    apiClient.get('/workouts/', memberId ? { params: { member_id: memberId } } : {}),
  get: (planId) => apiClient.get(`/workouts/${planId}`),
};

export const dietsApi = {
  list: (memberId = null) =>
    apiClient.get('/diets/', memberId ? { params: { member_id: memberId } } : {}),
  get: (planId) => apiClient.get(`/diets/${planId}`),
};

export const progressApi = {
  list: (memberId = null) =>
    apiClient.get('/progress/', memberId ? { params: { member_id: memberId } } : {}),
  create: (payload) => apiClient.post('/progress/', payload),
};

export const systemApi = {
  health: () => {
    const base = import.meta.env.VITE_API_BASE_URL
      ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/v1\/?$/, '')
      : '';
    return axios.get(`${base}/health`, { timeout: 5000 });
  },
};
