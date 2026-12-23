import axios from 'axios';

const api = axios.create({
  baseURL: 'baseURL: 'https://ai-smart-complaint-backend-lr2u.onrender.com/api',',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

export default api;