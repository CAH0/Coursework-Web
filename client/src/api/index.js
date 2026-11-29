import api from './axios';

export const authApi = {
  register(payload) {
    return api.post('/auth/register', payload).then((response) => response.data);
  },
  login(payload) {
    return api.post('/auth/login', payload).then((response) => response.data);
  },
  me() {
    return api.get('/auth/me').then((response) => response.data);
  }
};

export const carsApi = {
  list() {
    return api.get('/cars').then((response) => response.data);
  },
  create(payload) {
    return api.post('/cars', payload).then((response) => response.data);
  }
};

export default api;
