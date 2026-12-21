import api from './api';

/**
 * Registers a new user account.
 */
export async function registerUser(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data;
}

/**
 * Logs in an existing user, returning { accessToken, user } and setting HttpOnly refresh cookie.
 */
export async function loginUser(payload) {
  const response = await api.post('/auth/login', payload);
  return response.data;
}

/**
 * Silently refreshes the short-lived access token using the HttpOnly refresh cookie.
 */
export async function refreshSession() {
  const response = await api.post('/auth/refresh');
  return response.data;
}

/**
 * Fetches the authenticated user's safe profile and personal task count.
 */
export async function getCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

/**
 * Logs out the authenticated user and clears the HttpOnly refresh cookie.
 */
export async function logoutUser() {
  const response = await api.post('/auth/logout');
  return response.data;
}
