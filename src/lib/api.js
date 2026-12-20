const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(
  /\/+$/,
  ''
);

const ACCESS_KEY = 'bts_access_token';
const REFRESH_KEY = 'bts_refresh_token';
const AUTH_EVENT = 'bts-auth-change';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

function saveTokens({ access, refresh }) {
  if (access) localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function onAuthChange(callback) {
  const handler = () => callback();
  window.addEventListener(AUTH_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(AUTH_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

async function refreshAccessToken() {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });

  if (!res.ok) {
    clearTokens();
    return null;
  }

  const data = await res.json();
  if (data.access) {
    localStorage.setItem(ACCESS_KEY, data.access);
    return data.access;
  }
  return null;
}

/**
 * Performs a JSON request against the Django API, attaching JWT auth if present
 * and retrying once with a refreshed access token on 401 responses.
 */
export async function apiRequest(path, options = {}) {
  const { headers = {}, body, ...rest } = options;
  const token = getAccessToken();

  const buildHeaders = (bearer) => ({
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    ...headers,
  });

  let response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: buildHeaders(token),
    body: body !== undefined && typeof body !== 'string' ? JSON.stringify(body) : body,
  });

  if (response.status === 401 && token) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...rest,
        headers: buildHeaders(newToken),
        body:
          body !== undefined && typeof body !== 'string'
            ? JSON.stringify(body)
            : body,
      });
    }
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const message =
      response.status === 502 ||
      response.status === 503 ||
      response.status === 504
        ? 'We couldn’t reach the service right now. Please try again in a moment.'
        : data.error || data.detail || 'Something went wrong. Please try again.';
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function getCurrentUser() {
  if (!getAccessToken()) return null;
  try {
    const data = await apiRequest('/api/auth/me/');
    return data.user || null;
  } catch {
    clearTokens();
    return null;
  }
}

export async function loginWithPassword(email, password) {
  const data = await apiRequest('/api/auth/login/', {
    method: 'POST',
    body: { email, password },
  });
  saveTokens(data);
  return data.user;
}

export async function registerAccount({ fullName, email, password }) {
  const data = await apiRequest('/api/auth/register/', {
    method: 'POST',
    body: { full_name: fullName, email, password },
  });
  saveTokens(data);
  return data.user;
}

export function logout() {
  clearTokens();
}
