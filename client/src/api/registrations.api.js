import axiosInstance from './axios';

export const registrationsApi = {
  getMyRegistrations: () => axiosInstance.get('/registrations/me'),
  register: (eventId) => axiosInstance.post(`/events/${eventId}/register`),
  cancelRegistration: (eventId) =>
    axiosInstance.delete(`/events/${eventId}/register`),
};