import axios from 'axios';

const api = axios.create({
  baseURL: 'https://ai-smart-complaint-backend-t5ms.onrender.com/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

export default api;