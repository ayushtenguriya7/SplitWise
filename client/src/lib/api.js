import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true, // Always send httpOnly JWT cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

// Extract a clean, human-readable error message from any API error
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.error?.message || error?.message || fallback;
}
