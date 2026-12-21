import axios from 'axios';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

// Access token lives strictly in memory (never in localStorage/sessionStorage).
// Persistent sessions are maintained via the server's HttpOnly refresh cookie.
let accessToken = null;
let onUnauthorizedCallback = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
});

function normalizeError(error) {
  const serverMessage = error.response?.data?.message;
  const fieldErrors = error.response?.data?.errors || [];
  const status = error.response?.status || null;

  let message = serverMessage;
  if (!message) {
    if (error.code === 'ECONNABORTED') {
      message = 'Request timed out. Please check your connection and try again.';
    } else if (!error.response) {
      message =
        'Unable to reach the Taskora backend server. Please verify the server is running.';
    } else {
      message = 'Something went wrong while communicating with the server.';
    }
  }

  const normalized = new Error(message);
  normalized.status = status;
  normalized.fieldErrors = fieldErrors;
  return normalized;
}

// Attach Bearer access token to every outbound request when available
api.interceptors.request.use((config) => {
  if (accessToken && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

const AUTH_NO_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
];

/**
 * Automatically refreshes a short-lived access token once using the HttpOnly
 * refresh cookie when a protected request returns 401.
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';

    const shouldSkipRefresh =
      !originalRequest ||
      originalRequest._retry ||
      AUTH_NO_REFRESH_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && !shouldSkipRefresh) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(
              `${API_BASE_URL}/api/auth/refresh`,
              {},
              { withCredentials: true, timeout: 15000 }
            )
            .then((res) => {
              const newToken = res.data?.data?.accessToken || null;
              setAccessToken(newToken);
              return newToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const refreshedToken = await refreshPromise;
        if (refreshedToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${refreshedToken}`;
          return api(originalRequest);
        }
      } catch {
        setAccessToken(null);
        if (typeof onUnauthorizedCallback === 'function') {
          onUnauthorizedCallback();
        }
      }
    }

    return Promise.reject(normalizeError(error));
  }
);

export default api;
