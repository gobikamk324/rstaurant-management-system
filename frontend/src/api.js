import axios from 'axios';

const root = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:5001/api'
).replace(/\/+$/, '');

export const imageUrl = (path) =>
  path ? root.replace(/\/api$/, '') + path : '';

const api = axios.create({
  baseURL: root,
  withCredentials: true,
  headers: { Accept: 'application/json' }
});

export default api;
