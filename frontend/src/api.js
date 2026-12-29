import axios from 'axios';

const root = (
  import.meta.env.VITE_API_URL ||
  'https://restaurant-management-system-zwvh.onrender.com'
).replace(/\/+$/, '');

export const imageUrl = (p) =>
  p ? root.replace(/\/api$/, '') + p : '';

export default axios.create({
  baseURL: root
});