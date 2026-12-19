import axiosInstance from './axios';

export const authApi = {
  register: (data) => axiosInstance.post('/auth/register', data),
  login: (data) => axiosInstance.post('/auth/login', data),
  me: () => axiosInstance.get('/auth/me'),
};