import axiosInstance from './axios';

export const registrationsApi = {
  getMyRegistrations: () => axiosInstance.get('/registrations/me'),
  cancelRegistration: (eventId) =>
    axiosInstance.delete(`/events/${eventId}/register`),
};