import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const TOKEN_STORAGE_KEYS = {
  ACCESS: 'jovix_access_token',
  REFRESH: 'jovix_refresh_token',
  MODE: 'jovix_api_mode',
  USER: 'jovix_cached_user',
};

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

export function normalizeApiError(error) {
  if (!error.response) {
    return {
      status: 0,
      isNetworkError: true,
      message: 'Backend server unreachable. Check FastAPI server or use Demo Mode.',
    };
  }

  const { status, data } = error.response;
  let detail = 'Unexpected error occurred.';

  if (typeof data?.detail === 'string') {
    detail = data.detail;
  } else if (Array.isArray(data?.detail)) {
    detail = data.detail.map((d) => `${d.loc?.slice(-1)[0] || 'field'}: ${d.msg}`).join('; ');
  } else if (data?.message) {
    detail = data.message;
  }

  const friendlyByStatus = {
    401: detail || 'Your session has expired. Please sign in again.',
    403: detail || 'You do not have permission to perform this action.',
    404: detail || 'The requested resource was not found.',
    422: detail || 'Validation failed. Please review your input fields.',
    500: 'Internal server error. Please try again shortly.',
  };

  return {
    status,
    isNetworkError: false,
    message: friendlyByStatus[status] || detail,
    raw: data,
  };
}

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEYS.ACCESS);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    const isAuthRoute =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh');

    if (status === 401 && !originalRequest?._retry && !isAuthRoute) {
      const refreshToken = localStorage.getItem(TOKEN_STORAGE_KEYS.REFRESH);
      if (!refreshToken) {
        return Promise.reject(normalizeApiError(error));
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refresh_token: refreshToken,
        });
        const { access_token, refresh_token } = res.data;
        localStorage.setItem(TOKEN_STORAGE_KEYS.ACCESS, access_token);
        localStorage.setItem(TOKEN_STORAGE_KEYS.REFRESH, refresh_token);
        processQueue(null, access_token);
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.removeItem(TOKEN_STORAGE_KEYS.ACCESS);
        localStorage.removeItem(TOKEN_STORAGE_KEYS.REFRESH);
        window.dispatchEvent(new CustomEvent('jovix:session-expired'));
        return Promise.reject(normalizeApiError(refreshError));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export default apiClient;
