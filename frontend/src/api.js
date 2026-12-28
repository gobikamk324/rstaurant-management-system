import axios from 'axios';const root=(import.meta.env.VITE_API_URL||'http://localhost:5001/api');export const imageUrl=p=>p?root.replace('/api','')+p:'';export default axios.create({baseURL:root});
