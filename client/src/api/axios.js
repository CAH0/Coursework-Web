import axios from 'axios';
import { clearToken, getToken, notifyUnauthorized } from './token';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401 && getToken()) {
      clearToken();
      notifyUnauthorized();
    }

    return Promise.reject(error);
  }
);

export default api;
