/**
 * Proposed integration boundary for the FastAPI developer.
 * The current app runs in demo mode using browser storage; it does NOT call
 * these endpoints yet. Coordinate the actual API schema and authentication
 * method with the backend developer before replacing the demo functions.
 */
const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export async function apiRequest(path, { method = 'GET', body, signal, headers = {} } = {}) {
  const multipart = body instanceof FormData;
  const response = await fetch(base.replace(/\/$/, '') + '/' + path.replace(/^\//, ''), {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body == null || multipart ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body == null ? undefined : multipart ? body : JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    const error = new Error(typeof detail.detail === 'string' ? detail.detail : 'API request failed.');
    error.status = response.status;
    error.details = detail;
    throw error;
  }
  if (response.status === 204) return null;
  const type = response.headers.get('content-type') || '';
  return type.includes('application/json') ? response.json() : response.blob();
}

export const hrmsApi = {
  currentUser: options => apiRequest('/auth/me', options),
  attendanceToday: options => apiRequest('/attendance/me/today', options),
  attendanceMonth: (month, options) => apiRequest('/attendance/me?month=' + encodeURIComponent(month), options),
  issueAttendanceCode: (payload, options) => apiRequest('/attendance/tokens', {...options, method: 'POST', body: payload}),
  scanAttendance: (payload, options) => apiRequest('/attendance/scan', {...options, method: 'POST', body: payload}),
  updateTask: (taskId, payload, options) => apiRequest('/tasks/' + encodeURIComponent(taskId) + '/progress', {...options, method: 'PATCH', body: payload}),
  employeeLeave: options => apiRequest('/leaves/me', options),
};
